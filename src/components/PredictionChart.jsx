import Plot from 'react-plotly.js'

function PredictionChart({ prices }) {
    const labels = prices.map((_, index) => {
        return `Vivienda ${index + 1}`
    })

    const formattedPrices = prices.map(price =>
        price.toLocaleString('es-ES', {
            style: 'currency',
            currency: 'EUR'
        })
    )

    return (
        <section className="prediction-chart">
            <h2>Comparativa de alquileres</h2>

            <Plot
                data={[
                    {
                        x: labels,
                        y: prices,
                        type: 'bar',
                        marker: {
                            color: '#047857'
                        },
                        text: formattedPrices,
                        textposition: 'auto',
                        hovertemplate: '%{x}<br>%{text}<extra></extra>'
                    }
                ]}
                layout={{
                    autosize: true,
                    height: 350,
                    margin: {
                        t: 20,
                        b: 50,
                        l: 70,
                        r: 15
                    },
                    xaxis: {
                        title: { text: 'Viviendas' }
                    },
                    yaxis: {
                        title: { text: 'Alquiler mensual (€)' },
                        rangemode: 'tozero'
                    },
                    paper_bgcolor: 'transparent',
                    plot_bgcolor: 'transparent'
                }}
                config={{
                    responsive: true,
                    displayModeBar: false
                }}
                useResizeHandler
                style={{ width: '100%' }}
            />
        </section>
    )
}

export default PredictionChart