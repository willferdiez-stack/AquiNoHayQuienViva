import { useState, useEffect } from 'react'
import { getLocations } from '../services/housingApi'

function HousingForm({ onPredict, onAdd, loading }) {
    const [inputs, setInputs] = useState({
        surface: '',
        bedrooms: '',
        restrooms: '',
        location_name: ''
    })

    const [locations, setLocations] = useState([])
    const [loadingLocations, setLoadingLocations] = useState(true)
    const [locationError, setLocationError] = useState(null)

    const surface = Number(inputs.surface)
    const bedrooms = Number(inputs.bedrooms)
    const restrooms = Math.max(1, Number(inputs.restrooms))

    const validSurface =
        Number.isFinite(surface) &&
        surface >= 15 &&
        surface <= 10000

    // Reservamos un 20 % del espacio para otras zonas.
    const commonArea = surface * 0.20
    const availableArea = Math.max(0, surface - commonArea)

    // Cada habitación necesita 9 m² según nuestra regla.
    const maxBedrooms = Math.max(
        0,
        Math.min(
            50,
            Math.floor((availableArea - restrooms * 3) / 9)
        )
    )

    // Cada baño necesita 3 m² según nuestra regla.
    const maxRestrooms = Math.max(
        0,
        Math.min(
            50,
            Math.ceil(surface / 40),
            Math.floor((availableArea - bedrooms * 9) / 3)
        )
    )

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
            restrooms: Number(inputs.restrooms),
            location_name: inputs.location_name
        }

        if (e.nativeEvent.submitter?.value === 'add') {
            onAdd(housing)

            setInputs(previous => ({
                ...previous,
                surface: '',
                bedrooms: '',
                restrooms: ''
            }))
        } else {
            onPredict(housing)
        }
    }

    useEffect(() => {
        const controller = new AbortController()

        getLocations(controller.signal)
            .then(data => {
                setLocations(data)
            })
            .catch(error => {
                if (error.name !== 'AbortError') {
                    setLocationError(error.message)
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadingLocations(false)
                }
            })

        return () => controller.abort()
    }, [])

    return (
        <form className="housing-form" onSubmit={handleSubmit}>

            <div className="field field-wide">
                <label htmlFor="location_name">Provincia</label>

                <select
                    id="location_name"
                    name="location_name"
                    value={inputs.location_name}
                    onChange={handleChange}
                    disabled={loadingLocations || locations.length === 0}
                    required
                >
                    <option value="">
                        {loadingLocations
                            ? 'Cargando provincias...'
                            : 'Selecciona una provincia'}
                    </option>

                    {locations.map(location => (
                        <option key={location} value={location}>
                            {location}
                        </option>
                    ))}
                </select>

                {locationError && (
                    <small role="alert">{locationError}</small>
                )}
            </div>

            <div className="field field-wide">
                <label htmlFor="surface">Superficie (m²)</label>
                <input
                    id="surface"
                    name="surface"
                    type="number"
                    min="15"
                    max="10000"
                    step="any"
                    placeholder="Ej. 80"
                    value={inputs.surface}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="field">
                <label htmlFor="bedrooms">Habitaciones</label>
                <input
                    id="bedrooms"
                    name="bedrooms"
                    type="number"
                    min="0"
                    max={maxBedrooms}
                    step="1"
                    value={inputs.bedrooms}
                    onChange={handleChange}
                    disabled={!validSurface}
                    required
                />

                {validSurface && (
                    <small>Máximo: {maxBedrooms}</small>
                )}
            </div>

            <div className="field">
                <label htmlFor="restrooms">Baños</label>
                <input
                    id="restrooms"
                    name="restrooms"
                    type="number"
                    min="1"
                    max={maxRestrooms}
                    step="1"
                    value={inputs.restrooms}
                    onChange={handleChange}
                    disabled={!validSurface}
                    required
                />

                {validSurface && (
                    <small>Máximo: {maxRestrooms}</small>
                )}
            </div>

            <div className="form-actions">
                <button
                    type="submit"
                    value="predict"
                    disabled={loading || loadingLocations || !inputs.location_name}
                >
                    Calcular alquiler
                </button>

                <button
                    type="submit"
                    value="add"
                    className="secondary-button"
                    disabled={loading || loadingLocations || !inputs.location_name}
                >
                    Añadir a la comparativa
                </button>
            </div>

        </form>
    )
}

export default HousingForm