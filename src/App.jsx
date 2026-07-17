import { BrowserRouter, Routes, Route } from 'react-router-dom'
import RotaProtegida from './components/RotaProtegida'
import Login     from './pages/Login'
import Dashboard from './pages/Dashboard'
import Jogos     from './pages/Jogos'
import Aposta    from './pages/Aposta'
import Ranking   from './pages/Ranking'
import Admin     from './pages/Admin'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<RotaProtegida><Dashboard /></RotaProtegida>} />
        <Route path="/jogos"     element={<RotaProtegida><Jogos /></RotaProtegida>} />
        <Route path="/apostar/:jogoId" element={<RotaProtegida><Aposta /></RotaProtegida>} />
        <Route path="/ranking"   element={<RotaProtegida><Ranking /></RotaProtegida>} />
        <Route path="/admin"     element={<RotaProtegida><Admin /></RotaProtegida>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App