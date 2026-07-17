import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import logo from '../assets/logo.png'

const C = {
  bg:       '#F7F3EC',
  card:     '#FFFFFF',
  verde:    '#2A5C40',
  ouro:     '#C49A2A',
  texto:    '#1C2B20',
  suave:    '#7A8C7E',
  borda:    '#E5E0D8',
  erro:     '#dc2626',
}

export default function Login() {
  const navigate = useNavigate()
  const [modo,    setModo]    = useState('login')
  const [nome,    setNome]    = useState('')
  const [email,   setEmail]   = useState('')
  const [senha,   setSenha]   = useState('')
  const [erro,    setErro]    = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    setErro('')
    setLoading(true)

    try {
      if (modo === 'cadastro') {
        if (!nome.trim()) { setErro('Digite seu nome!'); setLoading(false); return }
        if (senha.length < 6) { setErro('Senha precisa ter pelo menos 6 caracteres!'); setLoading(false); return }

        const { user } = await createUserWithEmailAndPassword(auth, email, senha)
        await updateProfile(user, { displayName: nome.trim() })
        await setDoc(doc(db, 'usuarios', user.uid), {
          nome:     nome.trim(),
          email:    email.trim(),
          pontos:   0,
          isAdmin:  false,
          criadoEm: new Date().toISOString(),
        })
        navigate('/dashboard')

      } else {
        await signInWithEmailAndPassword(auth, email, senha)
        navigate('/dashboard')
      }

    } catch (e) {
      const erros = {
        'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
        'auth/invalid-email':        'E-mail inválido.',
        'auth/user-not-found':       'Usuário não encontrado.',
        'auth/wrong-password':       'Senha incorreta.',
        'auth/invalid-credential':   'E-mail ou senha incorretos.',
        'auth/weak-password':        'Senha muito fraca (mín. 6 caracteres).',
        'auth/too-many-requests':    'Muitas tentativas. Aguarde um momento.',
      }
      setErro(erros[e.code] || 'Ocorreu um erro. Tente novamente.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ backgroundColor: C.bg }}>

      {/* ── Logo e título ── */}
      <div className="text-center mb-8">
        <img
          src={logo}
          width={80}
          height={80}
          style={{ borderRadius: 20, objectFit: 'cover' }}
          className="mx-auto mb-4"
          alt="Bolão Le Konde"
        />
        <h1 className="text-3xl font-extrabold"
          style={{ fontFamily: 'Syne, sans-serif', color: C.verde }}>
          Bolão Le Konde 2026
        </h1>
        <p className="text-sm mt-1" style={{ color: C.suave }}>
          Entre e faça suas apostas
        </p>
      </div>

      {/* ── Card ── */}
      <div className="w-full max-w-sm rounded-3xl p-6 shadow-sm"
        style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>

        {/* Abas */}
        <div className="flex rounded-xl p-1 mb-6" style={{ backgroundColor: C.bg }}>
          {['login', 'cadastro'].map(m => (
            <button key={m} onClick={() => { setModo(m); setErro('') }}
              className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
              style={{
                backgroundColor: modo === m ? C.card  : 'transparent',
                color:           modo === m ? C.verde : C.suave,
                boxShadow:       modo === m ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              }}>
              {m === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>

        {/* Campo nome — só no cadastro */}
        {modo === 'cadastro' && (
          <Campo label="SEU NOME" type="text" placeholder="João Silva"
            value={nome} onChange={e => setNome(e.target.value)} />
        )}

        <Campo label="EMAIL" type="email" placeholder="joao@email.com"
          value={email} onChange={e => setEmail(e.target.value)} />

        <Campo label="SENHA" type="password" placeholder="••••••••"
          value={senha} onChange={e => setSenha(e.target.value)} />

        {/* Erro */}
        {erro && (
          <p className="text-xs text-center mb-4 px-2 py-2 rounded-xl"
            style={{ color: C.erro, backgroundColor: '#fef2f2' }}>
            {erro}
          </p>
        )}

        {/* Botão */}
        <button onClick={handleSubmit} disabled={loading}
          className="w-full py-3.5 rounded-xl font-bold text-sm transition-all active:scale-95"
          style={{
            backgroundColor: loading ? C.suave : C.verde,
            color: C.bg,
            fontFamily: 'Syne, sans-serif',
            letterSpacing: '0.05em',
          }}>
          {loading ? 'Aguarde...' : modo === 'login' ? 'ENTRAR' : 'CRIAR CONTA'}
        </button>

      </div>

      {/* Rodapé */}
      <p className="text-xs mt-8" style={{ color: C.suave }}>
        Bolão Le Konde 2026 · Entre amigos
      </p>

    </div>
  )
}

// ─── Campo de input ──────────────────────────────────────────────────────────
function Campo({ label, type, placeholder, value, onChange }) {
  const [focus, setFocus] = useState(false)
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold mb-1.5" style={{ color: C.suave }}>
        {label}
      </label>
      <input type={type} placeholder={placeholder} value={value} onChange={onChange}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
        style={{
          border: `1.5px solid ${focus ? C.verde : C.borda}`,
          backgroundColor: C.bg,
          color: C.texto,
        }}
      />
    </div>
  )
}