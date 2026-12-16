const API_URL = 'http://localhost:5001'

export async function predictPrice(inputs) {
    const response = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(inputs)
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.error || 'Error al obtener la predicción')
    }

    return data
}

export async function getLocations(signal) {
    const response = await fetch(`${API_URL}/locations`, {
        signal
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.error || 'Error al obtener las provincias')
    }

    if (!Array.isArray(data.locations) || data.locations.length === 0) {
        throw new Error('No hay provincias disponibles en el modelo')
    }

    return data.locations
}