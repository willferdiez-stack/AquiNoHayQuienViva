# Aquí no hay quien viva

Aplicación web para estimar el precio de alquiler de una vivienda y comparar varias opciones. El frontend está desarrollado con React y Vite, y las predicciones se realizan desde una API de Flask que utiliza un modelo de scikit-learn.

## Funcionalidades

- Estimación del alquiler a partir de provincia, superficie, habitaciones y baños.
- Comparación de varias viviendas en una misma solicitud.
- Gráfico con las predicciones de las viviendas comparadas.
- Validación de datos en la interfaz y en la API.
- Carga dinámica de las provincias admitidas por el modelo.
- Recarga automática del archivo `model.pkl` si se sustituye sin reiniciar la API.

## Tecnologías

- **Frontend:** React 19, Vite, Plotly
- **API:** Python, Flask, Flask-CORS
- **Ciencia de datos:** pandas, NumPy, scikit-learn
- **Entorno:** Docker Compose y Jupyter Data Science Notebook

## Requisitos

Para usar Docker Compose:

- Docker
- Docker Compose

Para ejecutar los servicios sin Docker:

- Node.js y npm
- Python 3.10 o compatible
- pip

## Inicio rápido con Docker

Desde la raíz del proyecto:

```bash
docker compose up --build
```

Servicios disponibles:

- Frontend de Vite: `http://localhost:5173`
- API: `http://localhost:5001`
- Jupyter Lab: `http://localhost:8888`

> El `docker-compose.yml` actual incluye el notebook y la API. Para iniciar el frontend, ejecuta `npm run dev` en otra terminal.

## Ejecutar el proyecto localmente

### 1. API de Flask

```bash
cd api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

La API estará disponible en `http://localhost:5000`.

Para ejecutar la API con Docker por separado:

```bash
docker compose up --build api
```

La API publicada por Docker estará disponible en `http://localhost:5001`.

### 2. Frontend

En otra terminal, desde la raíz del proyecto:

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

El frontend está configurado para consultar la API en `http://localhost:5001`, que es el puerto publicado por Docker Compose.

## Notebook de Jupyter

El entorno de notebooks se puede iniciar con Docker:

```bash
docker compose up notebook
```

Accede a Jupyter Lab desde `http://localhost:8888`. Los archivos de `notebooks/` se montan en el contenedor.

## API REST

### `GET /`

Devuelve un mensaje de bienvenida y el estado del modelo.

### `GET /model/info`

Devuelve el estado del modelo, sus campos válidos y el máximo de viviendas admitido por petición.

### `GET /locations`

Devuelve las provincias conocidas por el modelo.

Ejemplo de respuesta:

```json
{
  "locations": ["Madrid", "Barcelona"]
}
```

### `POST /predict`

Calcula una o varias predicciones.

Ejemplo de una vivienda:

```json
{
  "surface": 80,
  "bedrooms": 3,
  "restrooms": 1,
  "location_name": "Madrid"
}
```

Ejemplo de varias viviendas:

```json
{
  "surface": [80, 120],
  "bedrooms": [3, 4],
  "restrooms": [1, 2],
  "location_name": ["Madrid", "Barcelona"]
}
```

Ejemplo de respuesta:

```json
{
  "prediction": [1250.75],
  "fake": false
}
```

Todas las listas deben tener la misma longitud y se admite un máximo de 1000 viviendas por petición.

## Modelo

La API carga el modelo desde `api/models/model.pkl`.

- Si el archivo existe y puede cargarse, se utiliza para realizar las predicciones.
- Si el archivo no existe, la API devuelve temporalmente una predicción demostrativa basada en `surface * 10`.
- Si el archivo existe pero no puede cargarse, la API responde con un error 503.
- Cuando se reemplaza el archivo, la API detecta el cambio y carga la nueva versión sin reiniciar el proceso.

Para entrenar o modificar el modelo, usa los notebooks incluidos en `notebooks/` y guarda el resultado como `api/models/model.pkl`.

## Scripts del frontend

```bash
npm run dev      # Servidor de desarrollo
npm run build    # Build de producción
npm run preview  # Previsualización del build
npm run lint     # Comprobación con ESLint
```

## Estructura del proyecto

```text
api/
  app.py                 # API Flask y validación de datos
  requirements.txt       # Dependencias de Python
  Dockerfile
  models/
    model.pkl            # Modelo entrenado

src/
  components/            # Formulario, listado, resultados y gráfico
  services/
    housingApi.js        # Comunicación con la API
  App.jsx
  App.css

notebooks/               # Exploración y entrenamiento
public/                  # Recursos estáticos

docker-compose.yml       # API y Jupyter
package.json
vite.config.js
```
