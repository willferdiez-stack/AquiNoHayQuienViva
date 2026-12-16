import { useState } from 'react'

function HousingForm({ onPredict, onAdd, loading }) {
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

        const housing = {
            surface: Number(inputs.surface),
            bedrooms: Number(inputs.bedrooms),
            restrooms: Number(inputs.restrooms)
        }

        if (e.nativeEvent.submitter?.value === 'add') {
            onAdd(housing)

            setInputs({
                surface: '',
                bedrooms: '',
                restrooms: ''
            })
        } else {
            onPredict(housing)
        }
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

            <button
                type="submit"
                value="predict"
                disabled={loading}
            >
                Calcular alquiler
            </button>

            <button
                type="submit"
                value="add"
                className="secondary-button"
                disabled={loading}
            >
                Añadir a la comparativa
            </button>
        </form>
    )
}

export default HousingForm