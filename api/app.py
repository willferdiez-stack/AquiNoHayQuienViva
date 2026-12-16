import logging
import math
import os
import pickle
import threading
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("housing-api")

app = Flask(__name__)
app.json.ensure_ascii = False  # que los mensajes con tildes salgan legibles
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024  # 1 MB por petición es más que suficiente

# Por defecto acepta cualquier origen; se puede limitar con CORS_ORIGINS="http://localhost:5173"
CORS(app, origins=os.environ.get("CORS_ORIGINS", "*").split(","))

MODEL_PATH = Path(__file__).parent / "models" / "model.pkl"
COLUMNS = ["surface", "bedrooms", "restrooms"]
MAX_ROWS = 1000

# Reglas de validación de cada campo: (mínimo, máximo, ¿tiene que ser entero?)
RULES = {
    "surface": {"min": 1, "max": 10_000, "integer": False},
    "bedrooms": {"min": 0, "max": 50, "integer": True},
    "restrooms": {"min": 0, "max": 50, "integer": True},
}


# ---------------------------------------------------------------------------
# Modelo
# ---------------------------------------------------------------------------

class ModelStore:
    """Guarda el modelo en memoria y solo lo vuelve a leer si el .pkl cambia.

    Así no se abre el archivo en cada petición, pero si el equipo de datos
    sustituye model.pkl la API usa el nuevo sin tener que reiniciarla.
    """

    def __init__(self, path):
        self.path = path
        self.model = None
        self.mtime = None
        self.error = None
        self.lock = threading.Lock()

    def get(self):
        """Devuelve el modelo, o None si todavía no se ha entrenado."""
        try:
            mtime = self.path.stat().st_mtime
        except FileNotFoundError:
            self.model, self.mtime, self.error = None, None, None
            return None

        if mtime != self.mtime:
            with self.lock:
                if mtime != self.mtime:
                    self._load(mtime)
        return self.model

    def _load(self, mtime):
        try:
            with open(self.path, "rb") as file:
                self.model = pickle.load(file)
            self.error = None
            log.info("Modelo cargado: %s", type(self.model).__name__)
        except Exception as error:  # pkl corrupto, versión de sklearn incompatible...
            self.model = None
            self.error = f"{type(error).__name__}: {error}"
            log.exception("No se ha podido cargar el modelo")
        self.mtime = mtime

    def needs_location(self):
        """¿El modelo actual usa la provincia?"""
        return "location_name" in getattr(self.get(), "feature_names_in_", [])

    def locations(self):
        """Provincias que conoce el modelo, en orden alfabético."""
        if not self.needs_location():
            return []
        encoder = self.get().named_steps["prep"].named_transformers_["prov"]
        # Sin quitar las tildes, Ávila saldría la última
        return sorted(
            (str(name) for name in encoder.categories_[0]),
            key=lambda name: unicodedata.normalize("NFD", name).encode("ascii", "ignore"),
        )

    def info(self):
        model = self.get()
        return {
            "model_file": self.path.exists(),
            "model_loaded": model is not None,
            "model_type": type(model).__name__ if model is not None else None,
            "model_error": self.error,
        }


models = ModelStore(MODEL_PATH)


# ---------------------------------------------------------------------------
# Validación
# ---------------------------------------------------------------------------

def read_inputs(data):
    """Valida los datos y los convierte en un DataFrame."""
    if not isinstance(data, dict):
        raise ValueError("Hay que enviar un JSON con surface, bedrooms, restrooms y location_name")

    clean = {}
    for name in COLUMNS:
        if name not in data:
            raise ValueError(f"Falta el campo {name}")
        # Acepta un valor suelto (80) o una lista ([80, 120])
        values = data[name] if isinstance(data[name], list) else [data[name]]
        if not values:
            raise ValueError(f"{name} está vacío")
        if len(values) > MAX_ROWS:
            raise ValueError(f"Como máximo se pueden predecir {MAX_ROWS} viviendas por petición")
        clean[name] = [to_number(name, value) for value in values]

    if models.needs_location():
        clean["location_name"] = read_locations(data)

    if len({len(numbers) for numbers in clean.values()}) != 1:
        raise ValueError("Todas las listas deben tener la misma longitud")
    return pd.DataFrame(clean)


def read_locations(data):
    """Comprueba que las provincias existen en el modelo."""
    if "location_name" not in data:
        raise ValueError("Falta el campo location_name")
    values = data["location_name"]
    values = values if isinstance(values, list) else [values]
    valid = set(models.locations())
    for value in values:
        if not isinstance(value, str) or value not in valid:
            raise ValueError(f"Provincia no válida: {value}. La lista está en /locations")
    return values


def to_number(name, value):
    """Convierte un valor a número y comprueba que cumple las reglas del campo."""
    rule = RULES[name]
    # bool es subclase de int en Python: sin esto, True contaría como 1
    if isinstance(value, bool):
        raise ValueError(f"{name} debe contener solo números")
    try:
        number = float(value)  # también acepta "80", que es lo que mandan los formularios
    except (TypeError, ValueError):
        raise ValueError(f"{name} debe contener solo números")

    if not math.isfinite(number):
        raise ValueError(f"{name} no puede ser infinito")
    if rule["integer"] and not number.is_integer():
        raise ValueError(f"{name} debe ser un número entero")
    if not rule["min"] <= number <= rule["max"]:
        raise ValueError(f"{name} debe estar entre {rule['min']} y {rule['max']}")
    return number


# ---------------------------------------------------------------------------
# Rutas
# ---------------------------------------------------------------------------

@app.route("/")
def home():
    return jsonify({"message": "Welcome to the housing API!", **models.info()})


@app.route("/model/info")
def model_info():
    """Qué espera la API, para que el frontend no tenga que adivinarlo."""
    return jsonify({
        **models.info(),
        "fields": RULES,
        "max_rows": MAX_ROWS,
    })


@app.route("/locations")
def locations():
    """Lista de provincias para el desplegable del formulario."""
    return jsonify({"locations": models.locations()})


@app.route("/predict", methods=["POST"])
def predict():
    try:
        inputs = read_inputs(request.get_json(silent=True))
    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    model = models.get()
    if model is None and models.error:
        # Hay un .pkl pero no se puede usar: mejor avisar que inventarse el precio
        return jsonify({"error": "El modelo no está disponible ahora mismo"}), 503

    if model is None:
        # PREDICCIÓN FALSA: solo para que Full Stack pueda ir conectando
        prediction = inputs["surface"] * 10
    else:
        try:
            # surf_bed (metros por habitación) la calcula la API, no el formulario.
            # Un estudio con 0 habitaciones cuenta como 1, igual que en los datos.
            bedrooms = inputs["bedrooms"].clip(lower=1)
            features = inputs.assign(bedrooms=bedrooms, surf_bed=inputs["surface"] / bedrooms)
            prediction = model.predict(features[list(model.feature_names_in_)])
        except Exception:
            log.exception("Error al predecir con %s", inputs.to_dict("list"))
            return jsonify({"error": "El modelo no ha podido hacer la predicción"}), 500

    prediction = np.asarray(prediction, dtype=float).ravel()
    return jsonify({
        "prediction": [round(float(price), 2) for price in prediction],
        "fake": model is None,
    })


# ---------------------------------------------------------------------------
# Errores: siempre JSON, nunca la página HTML de Flask
# ---------------------------------------------------------------------------

@app.errorhandler(HTTPException)
def http_error(error):
    return jsonify({"error": error.description}), error.code


@app.errorhandler(Exception)
def unexpected_error(error):
    log.exception("Error inesperado")
    return jsonify({"error": "Error interno del servidor"}), 500


if __name__ == "__main__":
    models.get()  # carga el modelo al arrancar para ver enseguida si hay problemas
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=os.environ.get("FLASK_DEBUG") == "1",
        use_reloader=True,
    )
