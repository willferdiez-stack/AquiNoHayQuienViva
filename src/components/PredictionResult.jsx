function PredictionResult({ prediction, fake }) {
    const price = new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR'
    }).format(prediction)

    return (
        <section>
            <h2>Alquiler estimado</h2>

            <p>{price} / mes</p>

            {fake && (
                <small>Resultado simulado. Modelo predictivo pendiente.</small>
            )}
        </section>
    )
}

export default PredictionResult