function HousingList({
    homes,
    prices,
    onRemove,
    onCompare,
    loading
}) {
    if (homes.length === 0) return null

    return (
        <section className="housing-list">
            <h2>Comparador de viviendas</h2>

            <h3>Vivienda {index + 1}</h3>

            <p>Provincia: {home.location_name}</p>
            <p>Superficie: {home.surface} m²</p>
            <p>Habitaciones: {home.bedrooms}</p>
            <p>Baños: {home.restrooms}</p>

            {homes.map((home, index) => (
                <article className="housing-item" key={home.id}>
                    <h3>Vivienda {index + 1}</h3>

                    <p>Superficie: {home.surface} m²</p>
                    <p>Habitaciones: {home.bedrooms}</p>
                    <p>Baños: {home.restrooms}</p>

                    {prices && (
                        <strong>
                            {prices[index].toLocaleString('es-ES', {
                                style: 'currency',
                                currency: 'EUR'
                            })} / mes
                        </strong>
                    )}

                    <button
                        onClick={() => onRemove(home.id)}
                        disabled={loading}
                        className="delete-button"
                    >
                        Eliminar
                    </button>
                </article>
            ))}

            <button
                onClick={onCompare}
                disabled={homes.length < 2 || loading}
            >
                Comparar viviendas
            </button>
        </section>
    )
}

export default HousingList