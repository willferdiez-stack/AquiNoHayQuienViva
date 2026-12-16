import { useState } from 'react'
import HousingForm from './components/HousingForm'
import HousingList from './components/HousingList'
import PredictionResult from './components/PredictionResult'
import { predictPrice } from './services/housingApi'
import PredictionChart from './components/PredictionChart'
import Header from './components/Header'
import './App.css'

function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [homes, setHomes] = useState([])
  const [prices, setPrices] = useState(null)

  const handlePredict = async (inputs) => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const data = await predictPrice(inputs)
      setResult(data)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = (housing) => {
    setHomes(previous => [
      ...previous,
      {
        ...housing,
        id: crypto.randomUUID()
      }
    ])

    setPrices(null)
  }

  const handleRemove = (id) => {
    setHomes(previous =>
      previous.filter(home => home.id !== id)
    )

    setPrices(null)
  }

  const handleCompare = async () => {
    setLoading(true)
    setError(null)
    setPrices(null)

    const inputs = {
      surface: homes.map(home => home.surface),
      bedrooms: homes.map(home => home.bedrooms),
      restrooms: homes.map(home => home.restrooms),
      location_name: homes.map(home => home.location_name)
    }

    try {
      const data = await predictPrice(inputs)
      setPrices(data.prediction)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Header />

      <main className="page-shell">
        <div className="page-intro">
          <h1>¿Cuánto cuesta alquilar una vivienda?</h1>
          <p>
            Estima el precio de alquiler y compara distintas viviendas.
          </p>
        </div>

        <div className="dashboard">

          <section className="search-panel" id="calculadora">
            <h2>Datos de la vivienda</h2>

            <HousingForm
              onPredict={handlePredict}
              onAdd={handleAdd}
              loading={loading}
            />
          </section>

          <section className="results-panel" id="comparador">
            <h2>Resultados</h2>

            {loading && <p>Calculando alquiler...</p>}

            {error && <p role="alert">{error}</p>}

            {!result && homes.length === 0 && !loading && !error && (
              <div className="empty-state">
                <h3>Todavía no hay resultados</h3>
                <p>
                  Introduce los datos de una vivienda para consultar
                  su alquiler estimado o añadirla a la comparativa.
                </p>
              </div>
            )}

            {result && (
              <PredictionResult
                prediction={result.prediction[0]}
                fake={result.fake}
              />
            )}

            <HousingList
              homes={homes}
              prices={prices}
              onRemove={handleRemove}
              onCompare={handleCompare}
              loading={loading}
            />
          </section>
        </div>

        {prices && prices.length > 0 && (
          <PredictionChart prices={prices} />
        )}
      </main>
    </>
  )
}

export default App