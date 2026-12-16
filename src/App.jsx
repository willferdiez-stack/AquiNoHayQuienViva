import { useState } from 'react'
import HousingForm from './components/HousingForm'
import HousingList from './components/HousingList'
import PredictionResult from './components/PredictionResult'
import { predictPrice } from './services/housingApi'
import PredictionChart from './components/PredictionChart'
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
      restrooms: homes.map(home => home.restrooms)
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
    <main>
      <h1>Aquí No Hay Quien Viva</h1>
      <p>Calculadora del precio de alquiler</p>

      <HousingForm
        onPredict={handlePredict}
        onAdd={handleAdd}
        loading={loading}
      />

      {loading && <p>Calculando alquiler...</p>}

      {error && <p role="alert">{error}</p>}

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

      {prices && prices.length > 0 && (
        <PredictionChart prices={prices} />
      )}
    </main>
  )
}

export default App;