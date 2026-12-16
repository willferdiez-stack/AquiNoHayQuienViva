import { useState } from 'react'

function HousingForm({ onPredict, loading }) {
    const [inputs, setInputs] = useState({
        surface: '',
        bedrooms: '',
        restrooms: ''
    })

    const handleChange = (e) => {
        setInputs({
            ...inputs,
            [e.target.name]: e.target.value
        })
    }

    const handleSubmit = (e) => {
        e.preventDefault()

        onPredict({
            surface: Number(inputs.surface),
            bedrooms: Number(inputs.bedrooms),
            restrooms: Number(inputs.restrooms)
        })
    }

    return (
        <form onSubmit={handleSubmit}>
            <label htmlFor="surface">Superficie (m²)</label>
            <input
                id="surface"
                name="surface"
                type="number"
                min="1"
                value={inputs.surface}
                onChange={handleChange}
                required
            />

            <label htmlFor="bedrooms">Habitaciones</label>
            <input
                id="bedrooms"
                name="bedrooms"
                type="number"
                min="0"
                value={inputs.bedrooms}
                onChange={handleChange}
                required
            />

            <label htmlFor="restrooms">Baños</label>
            <input
                id="restrooms"
                name="restrooms"
                type="number"
                min="0"
                value={inputs.restrooms}
                onChange={handleChange}
                required
            />

            <button type="submit" disabled={loading}>
                {loading ? 'Calculando...' : 'Calcular alquiler'}
            </button>
        </form>
    )
}

export default HousingForm