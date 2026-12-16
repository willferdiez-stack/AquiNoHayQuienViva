import { useState } from 'react'
import HousingForm from './components/HousingForm'
import PredictionResult from './components/PredictionResult'
import { predictPrice } from './services/housingApi'
import './App.css'

function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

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

  return (
    <main>
      <h1>Aquí No Hay Quien Viva</h1>
      <p>Calculadora del precio de alquiler</p>

      <HousingForm
        onPredict={handlePredict}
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
    </main>
  )
}

export default App;