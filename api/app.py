import math
import pickle
from pathlib import Path

import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

MODEL_PATH = Path(__file__).parent / "models" / "model.pkl"
COLUMNS = ["surface", "bedrooms", "restrooms"]


def load_model():
    """Devuelve el modelo, o None si todavía no se ha entrenado."""
    if not MODEL_PATH.exists():
        return None
    with open(MODEL_PATH, "rb") as file:
        return pickle.load(file)


def read_inputs(data):
    """Valida los datos y los convierte en un DataFrame."""
    if not isinstance(data, dict):
        raise ValueError("Hay que enviar un JSON con surface, bedrooms y restrooms")

    clean = {}
    for name in COLUMNS:
        if name not in data:
            raise ValueError(f"Falta el campo {name}")
        # Acepta un valor suelto (80) o una lista ([80, 120])
        values = data[name] if isinstance(data[name], list) else [data[name]]
        try:
            numbers = [float(value) for value in values]
        except (TypeError, ValueError):
            raise ValueError(f"{name} debe contener solo números")
        if not numbers:
            raise ValueError(f"{name} está vacío")
        if not all(math.isfinite(n) and n >= 0 for n in numbers):
            raise ValueError(f"{name} no puede ser negativo ni infinito")
        if name == "surface" and 0 in numbers:
            raise ValueError("surface debe ser mayor que 0")
        clean[name] = numbers

    if len({len(numbers) for numbers in clean.values()}) != 1:
        raise ValueError("Las tres listas deben tener la misma longitud")
    return pd.DataFrame(clean, columns=COLUMNS)


@app.route("/")
def home():
    return jsonify({
        "message": "Welcome to the housing API!",
        "model_loaded": MODEL_PATH.exists(),
    })


@app.route("/predict", methods=["POST"])
def predict():
    try:
        inputs = read_inputs(request.get_json(silent=True))
    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    model = load_model()
    if model is None:
        # PREDICCIÓN FALSA: solo para que Full Stack pueda ir conectando
        prediction = inputs["surface"] * 10
    else:
        prediction = model.predict(inputs)

    return jsonify({
        "prediction": [round(float(price), 2) for price in prediction],
        "fake": model is None,
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, use_reloader=True)
