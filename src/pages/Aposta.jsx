import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, MapPin } from 'lucide-react'
import { doc, getDoc, setDoc, collection } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from '../firebase'
import { jogos, codigoPais, pontuacao as pontuacaoPadrao, horaBRT } from '../data/jogos'

const C = {
  bg:         '#F7F3EC',
  card:       '#FFFFFF',
  verde:      '#2A5C40',
  verdeEsc:   '#1E4430',
  verdeSuave: '#EDF3EF',
  ouro:       '#C49A2A',
  texto:      '#1C2B20',
  suave:      '#7A8C7E',
  borda:      '#E5E0D8',
  erro:       '#dc2626',
}

export default function Aposta() {
  const { jogoId } = useParams()
  const navigate   = useNavigate()
  const jogo = jogos.find(j => j.jogoId === jogoId)

  const [userId,        setUserId]        = useState(null)
  const [golsCasa,      setGolsCasa]      = useState('')
  const [golsVisitante, setGolsVisitante] = useState('')
  const [apostado,      setApostado]      = useState(false) // já tem aposta salva
  const [enviado,       setEnviado]       = useState(false) // acabou de salvar
  const [loading,       setLoading]       = useState(true)
  const [salvando,      setSalvando]      = useState(false)
  const [pontuacao,     setPontuacao]     = useState(pontuacaoPadrao)

  // Pega o usuário logado e verifica se já apostou
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      if (!user) { navigate('/'); return }
      setUserId(user.uid)

      if (jogo) {
        const snap = await getDoc(doc(db, 'apostas', `${user.uid}_${jogoId}`))
        if (snap.exists()) {
          const data = snap.data()
          setGolsCasa(String(data.golsCasa))
          setGolsVisitante(String(data.golsVisitante))
          setApostado(true)
        }
      }

      const snapPts = await getDoc(doc(db, 'config', 'pontuacao'))
      if (snapPts.exists()) setPontuacao(prev => ({ ...prev, ...snapPts.data() }))

      setLoading(false)
    })
    return () => unsub()
  }, [jogoId])

  if (!jogo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4"
        style={{ backgroundColor: C.bg }}>
        <p className="font-medium" style={{ color: C.suave }}>Jogo não encontrado</p>
        <button onClick={() => navigate('/dashboard')} className="text-sm font-semibold"
          style={{ color: C.verde }}>← Voltar</button>
      </div>
    )
  }

  // Verifica se apostas estão abertas (5 min antes do jogo)
  const horaJogo = horaBRT(jogo.data, jogo.horario)
  const apostasAbertas = (horaJogo - new Date()) > 5 * 60 * 1000

  const codC = codigoPais(jogo.timeCasa)
  const codV = codigoPais(jogo.timeVisitante)

  async function handleApostar() {
    if (golsCasa === '' || golsVisitante === '') {
      alert('Preencha o placar dos dois times!')
      return
    }
    if (!apostasAbertas) {
      alert('Apostas encerradas para este jogo!')
      return
    }

    setSalvando(true)
    try {
      // Salva aposta no Firestore
      // ID único: userId_jogoId (garante 1 aposta por usuário por jogo)
      await setDoc(doc(db, 'apostas', `${userId}_${jogoId}`), {
        userId,
        jogoId,
        golsCasa:      parseInt(golsCasa),
        golsVisitante: parseInt(golsVisitante),
        criadoEm:      new Date().toISOString(),
        pontos:        null,
      })
      setEnviado(true)
      setTimeout(() => navigate('/dashboard'), 1500)
    } catch (e) {
      alert('Erro ao salvar aposta. Tente novamente.')
    }
    setSalvando(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: C.bg }}>
        <p style={{ color: C.suave, fontFamily: 'Syne, sans-serif' }}>Carregando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-8" style={{ backgroundColor: C.bg }}>

      {/* Header */}
      <header style={{ backgroundColor: C.verde }}>
        <div className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => navigate(-1)}>
            <ArrowLeft size={20} color={C.bg} />
          </button>
          <div className="flex-1">
            <span style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontWeight: 700, letterSpacing: '0.1em', fontSize: 13 }}>
              {apostado ? 'APOSTA REALIZADA' : 'FAZER APOSTA'}
            </span>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full"
            style={{ backgroundColor: `${C.bg}20`, color: C.bg, fontWeight: 600 }}>
            {jogo.fase === 'Grupos' ? `Grupo ${jogo.grupo}` : jogo.fase}
          </span>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-3">

        {/* Card do jogo */}
        <div className="rounded-2xl p-5" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>

          <div className="flex justify-between text-xs mb-5" style={{ color: C.suave }}>
            <span className="flex items-center gap-1"><MapPin size={11} />{jogo.cidade}</span>
            <span className="flex items-center gap-1"><Clock size={11} />{formatarData(jogo.data)} · {jogo.horario}</span>
          </div>

          {/* Times */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex-1 flex flex-col items-center gap-2">
              {codC
                ? <img src={`https://flagcdn.com/80x60/${codC}.png`} width={56} height={42} className="rounded-md" alt="" />
                : <div className="w-14 h-10 rounded-md" style={{ backgroundColor: C.borda }} />}
              <span className="font-bold text-sm text-center" style={{ color: C.texto }}>{jogo.timeCasa}</span>
            </div>
            <div className="flex flex-col items-center px-3">
              <span className="text-xs font-bold mb-1" style={{ color: C.suave }}>VS</span>
              <span className="text-xs" style={{ color: C.suave }}>{jogo.horario}</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2">
              {codV
                ? <img src={`https://flagcdn.com/80x60/${codV}.png`} width={56} height={42} className="rounded-md" alt="" />
                : <div className="w-14 h-10 rounded-md" style={{ backgroundColor: C.borda }} />}
              <span className="font-bold text-sm text-center" style={{ color: C.texto }}>{jogo.timeVisitante}</span>
            </div>
          </div>

          {/* Status apostas */}
          {!apostasAbertas && !apostado && (
            <div className="rounded-xl py-3 text-center text-sm font-semibold mb-4"
              style={{ backgroundColor: '#fef2f2', color: C.erro }}>
              Apostas encerradas para este jogo
            </div>
          )}

          {/* Inputs */}
          <p className="text-center text-xs font-semibold mb-3" style={{ color: C.suave }}>
            {apostado ? 'SEU PALPITE' : 'QUAL SERÁ O PLACAR?'}
          </p>

          <div className="flex items-center justify-center gap-4 mb-5">
            <input type="number" min="0" max="20"
              value={golsCasa} onChange={e => setGolsCasa(e.target.value)}
              disabled={!apostasAbertas}
              placeholder="0"
              className="w-20 h-20 text-4xl font-black text-center rounded-2xl outline-none"
              style={{
                border: `2px solid ${golsCasa !== '' ? C.verde : C.borda}`,
                backgroundColor: !apostasAbertas ? C.verdeSuave : C.bg,
                color: C.texto, fontFamily: 'Syne, sans-serif',
              }}
            />
            <span className="text-3xl font-black" style={{ color: C.borda }}>×</span>
            <input type="number" min="0" max="20"
              value={golsVisitante} onChange={e => setGolsVisitante(e.target.value)}
              disabled={!apostasAbertas}
              placeholder="0"
              className="w-20 h-20 text-4xl font-black text-center rounded-2xl outline-none"
              style={{
                border: `2px solid ${golsVisitante !== '' ? C.verde : C.borda}`,
                backgroundColor: !apostasAbertas ? C.verdeSuave : C.bg,
                color: C.texto, fontFamily: 'Syne, sans-serif',
              }}
            />
          </div>

          {/* Botão */}
          {enviado ? (
            <div className="w-full py-4 rounded-xl font-bold text-sm text-center"
              style={{ backgroundColor: C.verdeSuave, color: C.verde }}>
              {apostado ? 'Aposta atualizada! Redirecionando...' : 'Aposta salva! Redirecionando...'}
            </div>
          ) : apostasAbertas ? (
            <button onClick={handleApostar} disabled={salvando}
              className="w-full py-4 rounded-xl font-bold text-sm transition-all active:scale-95"
              style={{
                backgroundColor: salvando ? C.suave : C.verde,
                color: C.bg, fontFamily: 'Syne, sans-serif', letterSpacing: '0.05em',
              }}>
              {salvando ? 'SALVANDO...' : apostado ? 'ATUALIZAR APOSTA' : 'CONFIRMAR APOSTA'}
            </button>
          ) : (
            <div className="w-full py-3 rounded-xl text-sm text-center font-semibold"
              style={{ backgroundColor: '#fef2f2', color: C.erro }}>
              Prazo de apostas encerrado
            </div>
          )}

        </div>

        {/* Pontuação */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
          <p className="text-xs font-bold tracking-widest mb-3" style={{ color: C.suave }}>
            SISTEMA DE PONTUAÇÃO
          </p>
          <div className="space-y-2.5">
            {[
              { label: 'Placar exato',              pts: pontuacao.placarExato,      sfx: 'pts'     },
              { label: 'Diferença de gols certa',   pts: pontuacao.diferencaGols,    sfx: 'pts'     },
              { label: 'Resultado correto (V/E/D)', pts: pontuacao.resultado,        sfx: 'pt'      },
              { label: 'Artilheiro (por gol)',       pts: pontuacao.artilheiroPorGol, sfx: 'pts/gol' },
            ].map(({ label, pts, sfx }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-sm" style={{ color: C.suave }}>{label}</span>
                <span className="font-black text-sm" style={{ color: C.verde, fontFamily: 'Syne, sans-serif' }}>
                  {pts} {sfx}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-center mt-3" style={{ color: C.borda }}>
            Apostas fecham 5 min antes do jogo
          </p>
        </div>

      </div>
    </div>
  )
}

function formatarData(data) {
  const meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez']
  const [, mes, dia] = data.split('-')
  return `${parseInt(dia)} ${meses[parseInt(mes) - 1]}`
}