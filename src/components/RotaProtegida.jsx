import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase'

export default function RotaProtegida({ children }) {
  const navigate = useNavigate()
  const [verificando, setVerificando] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (!user) navigate('/')
      setVerificando(false)
    })
    return () => unsub()
  }, [])

  if (verificando) {
    return (
      <div className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: '#F7F3EC' }}>
        <p style={{ color: '#7A8C7E', fontFamily: 'Syne, sans-serif' }}>
          Carregando...
        </p>
      </div>
    )
  }

  return children
}