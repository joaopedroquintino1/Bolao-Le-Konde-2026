import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, MapPin, Clock, Home, LayoutGrid, Trophy, Settings } from 'lucide-react'
import { collection, getDocs, query, where, getDoc, doc } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from '../firebase'
import { jogos, codigoPais, horaBRT } from '../data/jogos'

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
}

const filtros = [
  { id: 'Todos',     label: 'Todos'     },
  { id: 'A',         label: 'Grupo A'   },
  { id: 'B',         label: 'Grupo B'   },
  { id: 'C',         label: 'Grupo C'   },
  { id: 'D',         label: 'Grupo D'   },
  { id: 'E',         label: 'Grupo E'   },
  { id: 'F',         label: 'Grupo F'   },
  { id: 'G',         label: 'Grupo G'   },
  { id: 'H',         label: 'Grupo H'   },
  { id: 'I',         label: 'Grupo I'   },
  { id: 'J',         label: 'Grupo J'   },
  { id: 'K',         label: 'Grupo K'   },
  { id: 'L',         label: 'Grupo L'   },
  { id: 'Rod. 32',   label: 'Rod. 32'   },
  { id: 'Oitavas',   label: 'Oitavas'   },
  { id: 'Quartas',   label: 'Quartas'   },
  { id: 'Semifinal', label: 'Semifinal' },
  { id: 'Final',     label: 'Final 🏆'  },
]

function labelPontos(pontos, pts) {
  if (!pontos || pontos <= 0) return 'Não pontuou'
  if (pontos >= (pts?.placarExato   ?? 5)) return 'Placar exato!'
  if (pontos >= (pts?.diferencaGols ?? 2)) return 'Diferença certa'
  if (pontos >= (pts?.resultado     ?? 1)) return 'Resultado certo'
  return 'Pontuou!'
}

export default function Jogos() {
  const navigate = useNavigate()
  const [filtro,       setFiltro]       = useState('Todos')
  const [apostasMap,   setApostasMap]   = useState({})
  const [resultadosMap,setResultadosMap]= useState({})
  const [pts,          setPts]          = useState({ placarExato: 5, diferencaGols: 2, resultado: 1 })
  const [loading,      setLoading]      = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      if (!user) { navigate('/'); return }

      // Apostas do usuário
      const apostasSnap = await getDocs(
        query(collection(db, 'apostas'), where('userId', '==', user.uid))
      )
      const aMap = {}
      apostasSnap.docs.forEach(d => {
        const a = d.data()
        aMap[a.jogoId] = { golsCasa: a.golsCasa, golsVisitante: a.golsVisitante, pontos: a.pontos }
      })
      setApostasMap(aMap)

      // Resultados
      const resSnap = await getDocs(collection(db, 'resultados'))
      const rMap = {}
      resSnap.docs.forEach(d => { rMap[d.id] = d.data() })
      setResultadosMap(rMap)

      // Pontuação configurada pelo admin
      const snapPts = await getDoc(doc(db, 'config', 'pontuacao'))
      if (snapPts.exists()) setPts(prev => ({ ...prev, ...snapPts.data() }))

      setLoading(false)
    })
    return () => unsub()
  }, [])

  const jogosFiltrados = filtro === 'Todos'
    ? jogos
    : jogos.filter(j => j.grupo === filtro || j.fase === filtro)

  // Contadores para o header
  const totalApostados = jogosFiltrados.filter(j => apostasMap[j.jogoId]).length
  const totalEncerrados = jogosFiltrados.filter(j => resultadosMap[j.jogoId]).length

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
        <p style={{ color: C.suave, fontFamily: 'Syne, sans-serif' }}>Carregando jogos...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-24" style={{ backgroundColor: C.bg }}>

      {/* Header */}
      <header style={{ backgroundColor: C.verde }}>
        <div className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={20} color={C.bg} />
          </button>
          <div className="flex-1">
            <span style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontWeight: 700, letterSpacing: '0.1em', fontSize: 13 }}>
              TODOS OS JOGOS
            </span>
          </div>
          <div className="flex gap-2">
            <span className="text-xs px-2 py-1 rounded-full font-semibold"
              style={{ backgroundColor: `${C.ouro}30`, color: C.ouro }}>
              {totalApostados} apostas
            </span>
            <span className="text-xs px-2 py-1 rounded-full font-semibold"
              style={{ backgroundColor: `${C.bg}20`, color: C.bg }}>
              {jogosFiltrados.length} jogos
            </span>
          </div>
        </div>

        {/* Filtros */}
        <div className="px-4 pb-4 overflow-x-auto">
          <div className="flex gap-2 w-max">
            {filtros.map(f => (
              <button key={f.id} onClick={() => setFiltro(f.id)}
                className="px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all"
                style={{
                  backgroundColor: filtro === f.id ? C.ouro    : `${C.bg}20`,
                  color:           filtro === f.id ? C.verdeEsc : `${C.bg}cc`,
                }}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Lista */}
      <div className="px-4 pt-4 space-y-3">
        {jogosFiltrados.map(jogo => (
          <CardJogo
            key={jogo.jogoId}
            jogo={jogo}
            aposta={apostasMap[jogo.jogoId]}
            resultado={resultadosMap[jogo.jogoId]}
            navigate={navigate}
            pts={pts}
          />
        ))}
      </div>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 flex z-10"
        style={{ backgroundColor: C.card, borderTop: `1px solid ${C.borda}` }}>
        {[
          { icon: Home,       label: 'Início',  path: '/dashboard'           },
          { icon: LayoutGrid, label: 'Jogos',   path: '/jogos',   ativo: true },
          { icon: Trophy,     label: 'Ranking', path: '/ranking'             },
          { icon: Settings,   label: 'Admin',   path: '/admin'               },
        ].map(({ icon: Icon, label, path, ativo }) => (
          <button key={path} onClick={() => navigate(path)}
            className="flex-1 py-3 flex flex-col items-center gap-1"
            style={{ color: ativo ? C.verde : C.suave }}>
            <Icon size={20} />
            <span className="text-xs" style={{ fontWeight: ativo ? 600 : 400 }}>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

// ─── Card de Jogo ─────────────────────────────────────────────────────────────
function CardJogo({ jogo, aposta, resultado, navigate, pts }) {
  const codC = codigoPais(jogo.timeCasa)
  const codV = codigoPais(jogo.timeVisitante)
  const horaJogo = horaBRT(jogo.data, jogo.horario)
  const apostasAbertas = (horaJogo - new Date()) > 5 * 60 * 1000
  const jogoFuturo = jogo.timeCasa !== 'A definir'

  return (
    <div className="rounded-2xl p-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>

      {/* Grupo e cidade */}
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{ backgroundColor: C.verdeSuave, color: C.verde }}>
          {jogo.fase === 'Grupos' ? `Grupo ${jogo.grupo} · R${jogo.rodada}` : jogo.fase}
        </span>
        <span className="flex items-center gap-1 text-xs" style={{ color: C.suave }}>
          <MapPin size={11} />{jogo.cidade}
        </span>
      </div>

      {/* Times */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center gap-2 flex-1">
          {codC && <img src={`https://flagcdn.com/40x30/${codC}.png`} width={28} height={21} className="rounded" alt="" />}
          <span className="font-semibold text-sm" style={{ color: C.texto }}>{jogo.timeCasa}</span>
        </div>

        {resultado ? (
          <div className="px-3 py-1 rounded-lg text-sm font-black"
            style={{ backgroundColor: C.verde, color: C.bg }}>
            {resultado.golsCasa} × {resultado.golsVisitante}
          </div>
        ) : (
          <div className="text-center px-2">
            <span className="text-xs font-bold" style={{ color: C.suave }}>VS</span>
            <p className="text-xs mt-0.5" style={{ color: C.suave }}>{jogo.horario}</p>
          </div>
        )}

        <div className="flex items-center gap-2 flex-1 justify-end">
          <span className="font-semibold text-sm text-right" style={{ color: C.texto }}>{jogo.timeVisitante}</span>
          {codV && <img src={`https://flagcdn.com/40x30/${codV}.png`} width={28} height={21} className="rounded" alt="" />}
        </div>
      </div>

      {/* Data */}
      <div className="text-xs mb-3" style={{ color: C.suave }}>
        📅 {formatarData(jogo.data)} · ⏰ {jogo.horario}
      </div>

      {/* Footer: antes do jogo */}
      {!resultado && jogoFuturo && (
        <div className="flex items-center justify-between pt-3" style={{ borderTop: `1px solid ${C.borda}` }}>
          <div>
            {aposta ? (
              <div>
                <p className="text-xs font-semibold" style={{ color: C.ouro }}>
                  Sua aposta: {aposta.golsCasa} × {aposta.golsVisitante}
                </p>
                {apostasAbertas && (
                  <p className="text-xs" style={{ color: C.suave }}>Pode alterar até 5 min antes</p>
                )}
                {!apostasAbertas && (
                  <p className="text-xs" style={{ color: C.suave }}>Apostas encerradas</p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Clock size={13} style={{ color: C.ouro }} />
                <Countdown data={jogo.data} horario={jogo.horario} />
              </div>
            )}
          </div>

          {apostasAbertas ? (
            <button onClick={() => navigate(`/apostar/${jogo.jogoId}`)}
              className="px-4 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all"
              style={{
                backgroundColor: aposta ? C.ouro : C.verde,
                color: aposta ? C.verdeEsc : C.bg,
              }}>
              {aposta ? '✓ Apostado' : 'Apostar'}
            </button>
          ) : !aposta ? (
            <span className="text-xs font-semibold px-3 py-1.5 rounded-xl"
              style={{ backgroundColor: C.borda, color: C.suave }}>
              Encerrado
            </span>
          ) : null}
        </div>
      )}

      {/* Footer: após o jogo */}
      {resultado && (
        <div className="pt-3" style={{ borderTop: `1px solid ${C.borda}` }}>
          {aposta ? (
            <div className="flex items-center justify-between">
              <p className="text-xs" style={{ color: C.suave }}>
                Sua aposta: <span className="font-semibold" style={{ color: C.texto }}>
                  {aposta.golsCasa} × {aposta.golsVisitante}
                </span>
              </p>
              <div className="text-right">
                {aposta.pontos !== null && aposta.pontos !== undefined ? (
                  <div>
                    <p className="text-sm font-black"
                      style={{ color: aposta.pontos > 0 ? C.verde : C.suave }}>
                      {aposta.pontos > 0 ? `+${aposta.pontos} pts` : '0 pts'}
                    </p>
                    {aposta.pontos > 0 && (
                      <p className="text-xs" style={{ color: C.verde }}>
                        {labelPontos(aposta.pontos, pts)}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: C.suave }}>Processando...</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-center" style={{ color: C.suave }}>
              Você não apostou neste jogo
            </p>
          )}
        </div>
      )}

      {/* Jogo ainda a definir */}
      {!jogoFuturo && !resultado && (
        <div className="pt-3 text-center" style={{ borderTop: `1px solid ${C.borda}` }}>
          <p className="text-xs" style={{ color: C.suave }}>Classificados a definir</p>
        </div>
      )}
    </div>
  )
}

// ─── Countdown ────────────────────────────────────────────────────────────────
function Countdown({ data, horario }) {
  const [tempo, setTempo] = useState('--')
  useEffect(() => {
    function calc() {
      const diff = horaBRT(data, horario) - new Date()
      if (diff <= 0) { setTempo('Em andamento'); return }
      const d = Math.floor(diff / 86400000)
      const h = Math.floor((diff % 86400000) / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setTempo(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`)
    }
    calc()
    const id = setInterval(calc, 1000)
    return () => clearInterval(id)
  }, [data, horario])
  return <span className="text-xs font-semibold" style={{ color: C.ouro }}>{tempo}</span>
}

function formatarData(data) {
  const meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez']
  const [, mes, dia] = data.split('-')
  return `${parseInt(dia)} ${meses[parseInt(mes) - 1]}`
}