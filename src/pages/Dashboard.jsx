import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Home, LayoutGrid, Trophy, Settings, Menu, X, Clock, MapPin, ChevronRight, LogOut } from 'lucide-react'
import { signOut, onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, setDoc, collection, getDocs, query, where, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { jogos, codigoPais, horaBRT } from '../data/jogos'
import logo from '../assets/logo.png'

const C = {
  bg:         '#F7F3EC',
  card:       '#FFFFFF',
  verde:      '#2A5C40',
  verdeEsc:   '#1E4430',
  verdeSuave: '#EDF3EF',
  ouro:       '#C49A2A',
  ouroBg:     '#FDF6E3',
  texto:      '#1C2B20',
  suave:      '#7A8C7E',
  borda:      '#E5E0D8',
  erro:       '#dc2626',
}

const PREMIOS = [
  { id: 'melhorGoleiro', label: 'Melhor Goleiro',    placeholder: 'Ex: Alisson'  },
  { id: 'melhorJogador', label: 'Melhor Jogador',     placeholder: 'Ex: Vini Jr'  },
  { id: 'revelacao',     label: 'Revelação da Copa',  placeholder: 'Ex: Yamal'    },
]

const navLinks = [
  { icon: Home,       label: 'Início',  path: '/dashboard' },
  { icon: LayoutGrid, label: 'Jogos',   path: '/jogos'     },
  { icon: Trophy,     label: 'Ranking', path: '/ranking'   },
  { icon: Settings,   label: 'Admin',   path: '/admin'     },
]

function labelPontos(pontos, pts) {
  if (!pontos || pontos <= 0) return 'Não pontuou'
  if (pontos >= (pts?.placarExato   ?? 5)) return 'Placar exato!'
  if (pontos >= (pts?.diferencaGols ?? 2)) return 'Diferença certa'
  if (pontos >= (pts?.resultado     ?? 1)) return 'Resultado certo'
  return 'Pontuou!'
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [menu,         setMenu]         = useState(false)
  const [userId,       setUserId]       = useState(null)
  const [usuario,      setUsuario]      = useState({ nome: '', pontos: 0 })
  const [ranking,      setRanking]      = useState([])
  const [posicao,      setPosicao]      = useState('-')
  const [apostasMap,   setApostasMap]   = useState({})
  const [resultadosMap,setResultadosMap]= useState({})
  const [pts,          setPts]          = useState({ placarExato: 5, diferencaGols: 2, resultado: 1 })

  // Artilheiro
  const [artPick,     setArtPick]     = useState(null)
  const [artConfig,   setArtConfig]   = useState({ aberto: true })
  const [artInput,    setArtInput]    = useState('')
  const [salvArt,     setSalvArt]     = useState(false)
  const [artSalvo,    setArtSalvo]    = useState(false)

  // Prêmios
  const [premiosPicks,   setPremiosPicks]   = useState({})
  const [premiosConfig,  setPremiosConfig]  = useState({
    melhorGoleiro: { aberto: true, pontos: 20 },
    melhorJogador: { aberto: true, pontos: 20 },
    revelacao:     { aberto: true, pontos: 20 },
  })
  const [premiosInput,   setPremiosInput]   = useState({ melhorGoleiro: '', melhorJogador: '', revelacao: '' })
  const [salvPremio,     setSalvPremio]     = useState({})
  const [premioSalvo,    setPremioSalvo]    = useState({})

  useEffect(() => {
    let unsubUsers    = () => {}
    let unsubApostas  = () => {}
    let unsubResultados = () => {}

    const unsubAuth = onAuthStateChanged(auth, async user => {
      if (!user) return
      setUserId(user.uid)

      // Dados estáticos do usuário (artilheiro, prêmios, configs)
      const [snapArt, snapArtConfig, snapPremios, snapPremiosConfig, snapPts] = await Promise.all([
        getDoc(doc(db, 'artilheiro_picks', user.uid)),
        getDoc(doc(db, 'config', 'artilheiro')),
        getDoc(doc(db, 'premios_picks', user.uid)),
        getDoc(doc(db, 'config', 'premios')),
        getDoc(doc(db, 'config', 'pontuacao')),
      ])

      if (snapArt.exists()) {
        setArtPick(snapArt.data())
        setArtInput(snapArt.data().nomeJogador || '')
      }
      if (snapArtConfig.exists()) setArtConfig(snapArtConfig.data())
      if (snapPremios.exists()) {
        const d = snapPremios.data()
        setPremiosPicks(d)
        setPremiosInput({
          melhorGoleiro: d.melhorGoleiro || '',
          melhorJogador: d.melhorJogador || '',
          revelacao:     d.revelacao     || '',
        })
      }
      if (snapPremiosConfig.exists()) setPremiosConfig(prev => ({ ...prev, ...snapPremiosConfig.data() }))
      if (snapPts.exists()) setPts(prev => ({ ...prev, ...snapPts.data() }))

      // Listener em tempo real: dados do usuário logado + ranking top 3
      unsubUsers = onSnapshot(collection(db, 'usuarios'), snap => {
        const todos = snap.docs.map(d => ({ uid: d.id, ...d.data() }))
        const ordenados = [...todos].sort((a, b) => (b.pontos || 0) - (a.pontos || 0))

        const eu = ordenados.find(u => u.uid === user.uid)
        if (eu) setUsuario(eu)

        // Calcula posição ANTES de cortar o top 3
        const pos = ordenados.findIndex(u => u.uid === user.uid) + 1
        setPosicao(pos > 0 ? pos : '-')

        setRanking(ordenados.slice(0, 3))
      })

      // Listener em tempo real: apostas do usuário (pontos atualizam quando admin salva resultado)
      unsubApostas = onSnapshot(
        query(collection(db, 'apostas'), where('userId', '==', user.uid)),
        snap => {
          const aMap = {}
          snap.docs.forEach(d => {
            const a = d.data()
            aMap[a.jogoId] = { golsCasa: a.golsCasa, golsVisitante: a.golsVisitante, pontos: a.pontos }
          })
          setApostasMap(aMap)
        }
      )

      // Listener em tempo real: resultados (novos jogos aparecem automaticamente)
      unsubResultados = onSnapshot(collection(db, 'resultados'), snap => {
        const rMap = {}
        snap.docs.forEach(d => { rMap[d.id] = d.data() })
        setResultadosMap(rMap)
      })
    })

    return () => {
      unsubAuth()
      unsubUsers()
      unsubApostas()
      unsubResultados()
    }
  }, [])

  async function handleLogout() {
    await signOut(auth)
    navigate('/')
  }

  async function salvarArtilheiro() {
    const uid = auth.currentUser?.uid
    if (!artInput.trim() || !uid) return
    setSalvArt(true)
    await setDoc(doc(db, 'artilheiro_picks', uid), {
      userId:      uid,
      nomeJogador: artInput.trim(),
      totalGols:   artPick?.totalGols   || 0,
      totalPontos: artPick?.totalPontos || 0,
      criadoEm:    artPick?.criadoEm    || new Date().toISOString(),
    })
    setArtPick(prev => ({ ...(prev || {}), nomeJogador: artInput.trim() }))
    setSalvArt(false)
    setArtSalvo(true)
    setTimeout(() => setArtSalvo(false), 2000)
  }

  async function salvarPremio(campo) {
    const uid = auth.currentUser?.uid
    if (!premiosInput[campo].trim() || !uid) return
    setSalvPremio(prev => ({ ...prev, [campo]: true }))
    const novos = { ...premiosPicks, [campo]: premiosInput[campo].trim(), userId: uid }
    await setDoc(doc(db, 'premios_picks', uid), novos)
    setPremiosPicks(novos)
    setSalvPremio(prev => ({ ...prev, [campo]: false }))
    setPremioSalvo(prev => ({ ...prev, [campo]: true }))
    setTimeout(() => setPremioSalvo(prev => ({ ...prev, [campo]: false })), 2000)
  }


  // Próximos jogos: sem resultado no Firestore
  const proximosJogos = jogos
    .filter(j => !resultadosMap[j.jogoId] && j.timeCasa !== 'A definir')
    .slice(0, 3)

  return (
    <div className="min-h-screen pb-24" style={{ backgroundColor: C.bg }}>

      {menu && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={() => setMenu(false)} />
      )}

      {/* ── Sidebar ── */}
      <aside className="fixed top-0 left-0 h-full w-72 z-50 flex flex-col shadow-2xl transition-transform duration-300"
        style={{ backgroundColor: C.card, borderRight: `1px solid ${C.borda}`,
          transform: menu ? 'translateX(0)' : 'translateX(-100%)' }}>

        <div className="px-6 pt-8 pb-6" style={{ borderBottom: `1px solid ${C.borda}` }}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <img src={logo} width={40} height={40} style={{ borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} alt="Le Konde" />
              <div>
                <h1 style={{ fontFamily: 'Syne, sans-serif', color: C.verde, fontSize: 16, fontWeight: 800, lineHeight: 1.2 }}>
                  BOLÃO<br />LE KONDE 2026
                </h1>
                <div className="mt-1 h-0.5 w-8 rounded" style={{ backgroundColor: C.ouro }} />
              </div>
            </div>
            <button onClick={() => setMenu(false)} className="mt-1">
              <X size={18} style={{ color: C.suave }} />
            </button>
          </div>

          <div className="flex items-center gap-3 mt-5">
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm"
              style={{ backgroundColor: C.verde, color: C.bg }}>
              {usuario.nome ? usuario.nome.charAt(0).toUpperCase() : '?'}
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: C.texto }}>{usuario.nome || 'Carregando...'}</p>
              <p className="text-xs" style={{ color: C.suave }}>
                {posicao !== '-' ? `${posicao}º lugar · ` : ''}{usuario.pontos || 0} pts
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1">
          {navLinks.map(({ icon: Icon, label, path }) => {
            const ativo = path === '/dashboard'
            return (
              <button key={path} onClick={() => { navigate(path); setMenu(false) }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium"
                style={{ backgroundColor: ativo ? C.verdeSuave : 'transparent', color: ativo ? C.verde : C.suave }}>
                <Icon size={17} />{label}
              </button>
            )
          })}
        </nav>

        <div className="px-6 pb-8">
          <button onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold"
            style={{ backgroundColor: C.bg, color: C.suave, border: `1px solid ${C.borda}` }}>
            <LogOut size={15} /> Sair da conta
          </button>
        </div>
      </aside>

      {/* ── Header ── */}
      <header style={{ backgroundColor: C.verde }}>
        <div className="flex items-center justify-between px-4 py-4">
          <button onClick={() => setMenu(true)}><Menu size={22} color={C.bg} /></button>
          <div className="flex items-center gap-2">
            <img src={logo} width={28} height={28} style={{ borderRadius: 7, objectFit: 'cover' }} alt="Le Konde" />
            <span style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontWeight: 700, letterSpacing: '0.08em', fontSize: 13 }}>
              BOLÃO LE KONDE 2026
            </span>
          </div>
          <div className="w-6" />
        </div>

        <div className="px-4 pb-5">
          <div className="rounded-2xl p-5" style={{ backgroundColor: C.verdeEsc }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs mb-0.5" style={{ color: `${C.bg}99` }}>
                  Olá, {usuario.nome ? usuario.nome.split(' ')[0] : '...'}
                </p>
                <h2 style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontSize: 22, fontWeight: 700 }}>
                  {posicao !== '-' ? `${posicao}º lugar` : '—'}
                </h2>
                <p className="text-xs mt-1" style={{ color: `${C.bg}80` }}>no ranking geral</p>
              </div>
              <div className="text-right">
                <p style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontSize: 42, fontWeight: 800, lineHeight: 1 }}>
                  {usuario.pontos || 0}
                </p>
                <p className="text-xs mt-1" style={{ color: `${C.bg}80` }}>pontos</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="px-4 pt-5">

        {/* ── Próximos Jogos ── */}
        <div className="flex items-center justify-between mb-4">
          <h3 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontSize: 15, fontWeight: 700 }}>
            Próximos Jogos
          </h3>
          <button onClick={() => navigate('/jogos')}
            className="flex items-center gap-1 text-xs font-semibold" style={{ color: C.ouro }}>
            Ver todos <ChevronRight size={13} />
          </button>
        </div>

        {proximosJogos.map(jogo => (
          <CardJogo key={jogo.jogoId} jogo={jogo}
            aposta={apostasMap[jogo.jogoId]}
            resultado={resultadosMap[jogo.jogoId]}
            navigate={navigate}
            pts={pts} />
        ))}

        {/* ── Ranking ── */}
        <div className="flex items-center justify-between mb-4 mt-7">
          <h3 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontSize: 15, fontWeight: 700 }}>Ranking</h3>
          <button onClick={() => navigate('/ranking')}
            className="flex items-center gap-1 text-xs font-semibold" style={{ color: C.ouro }}>
            Ver completo <ChevronRight size={13} />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
          {ranking.length === 0 ? (
            <p className="text-center py-6 text-sm" style={{ color: C.suave }}>Nenhum participante ainda</p>
          ) : ranking.map((p, i) => (
            <div key={p.uid} className="flex items-center px-4 py-3.5"
              style={{ borderBottom: i < ranking.length - 1 ? `1px solid ${C.borda}` : 'none',
                backgroundColor: p.uid === userId ? C.verdeSuave : 'transparent' }}>
              <span className="w-8 text-sm font-bold" style={{ fontFamily: 'Syne, sans-serif',
                color: i === 0 ? C.ouro : i === 1 ? '#9ca3af' : '#b45309' }}>{i + 1}º</span>
              <span className="flex-1 text-sm font-medium" style={{ color: p.uid === userId ? C.verde : C.texto }}>
                {p.nome}
                {p.uid === userId && <span className="text-xs ml-1" style={{ color: C.suave }}>(você)</span>}
              </span>
              <span className="font-bold text-sm" style={{ color: C.verde }}>{p.pontos || 0}</span>
              <span className="text-xs ml-1" style={{ color: C.suave }}>pts</span>
            </div>
          ))}
        </div>

        {/* ── Artilheiro ── */}
        <div className="flex items-center justify-between mb-4 mt-7">
          <h3 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontSize: 15, fontWeight: 700 }}>Artilheiro</h3>
          {!artConfig.aberto && (
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{ backgroundColor: '#fef2f2', color: C.erro }}>Encerrado</span>
          )}
        </div>

        <div className="rounded-2xl p-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
          {artConfig.aberto ? (
            <div>
              <p className="text-xs mb-1" style={{ color: C.suave }}>
                {artPick?.nomeJogador
                  ? `Seu palpite atual: `
                  : 'Quem será o artilheiro da Copa?'}
                {artPick?.nomeJogador && (
                  <span className="font-bold" style={{ color: C.verde }}>{artPick.nomeJogador}</span>
                )}
              </p>
              {artPick?.nomeJogador && (
                <p className="text-xs mb-3" style={{ color: C.suave }}>
                  Altere abaixo até o prazo de fechamento
                </p>
              )}
              <div className="flex gap-2">
                <input type="text"
                  placeholder={artPick?.nomeJogador ? 'Novo nome...' : 'Nome do jogador'}
                  value={artInput} onChange={e => setArtInput(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ border: `1.5px solid ${C.borda}`, backgroundColor: C.bg, color: C.texto }}
                />
                <button onClick={salvarArtilheiro} disabled={salvArt}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold transition-all"
                  style={{ backgroundColor: artSalvo ? C.verdeSuave : C.verde,
                    color: artSalvo ? C.verde : C.bg }}>
                  {artSalvo ? '✓' : salvArt ? '...' : artPick?.nomeJogador ? 'Alterar' : 'Salvar'}
                </button>
              </div>
              <p className="text-xs mt-2" style={{ color: C.suave }}>2 pts por gol marcado pelo seu jogador</p>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold mb-0.5" style={{ color: C.suave }}>SEU PALPITE</p>
                <p className="font-bold" style={{ color: C.texto }}>{artPick?.nomeJogador || '—'}</p>
                <p className="text-xs mt-1" style={{ color: C.suave }}>
                  {artPick?.totalGols || 0} gols · {artPick?.totalPontos || 0} pts ganhos
                </p>
              </div>
              <div className="text-right">
                <p style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontSize: 28, fontWeight: 800 }}>
                  {artPick?.totalGols || 0}
                </p>
                <p className="text-xs" style={{ color: C.suave }}>gols</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Palpites Especiais ── */}
        <div className="flex items-center justify-between mb-4 mt-7">
          <h3 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontSize: 15, fontWeight: 700 }}>
            Palpites Especiais
          </h3>
          <span className="text-xs" style={{ color: C.suave }}>
            {Math.min(...PREMIOS.map(p => premiosConfig[p.id]?.pontos ?? 20))} pts cada
          </span>
        </div>

        <div className="space-y-3 mb-6">
          {PREMIOS.map(({ id, label, placeholder }) => {
            const config = premiosConfig[id] || { aberto: true, pontos: 20 }
            const pick   = premiosPicks[id]
            return (
              <div key={id} className="rounded-2xl p-4"
                style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-bold" style={{ color: C.texto }}>{label}</p>
                  {!config.aberto && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{ backgroundColor: '#fef2f2', color: C.erro }}>Encerrado</span>
                  )}
                </div>

                {config.aberto ? (
                  <div>
                    {pick && (
                      <p className="text-xs mb-2" style={{ color: C.suave }}>
                        Seu palpite atual:{' '}
                        <span className="font-bold" style={{ color: C.verde }}>{pick}</span>
                        {' '}— altere abaixo até o prazo
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input type="text"
                        placeholder={pick ? 'Novo nome...' : placeholder}
                        value={premiosInput[id] || ''}
                        onChange={e => setPremiosInput(prev => ({ ...prev, [id]: e.target.value }))}
                        className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none"
                        style={{ border: `1.5px solid ${C.borda}`, backgroundColor: C.bg, color: C.texto }}
                      />
                      <button onClick={() => salvarPremio(id)} disabled={salvPremio[id]}
                        className="px-4 py-2.5 rounded-xl text-sm font-bold transition-all"
                        style={{ backgroundColor: premioSalvo[id] ? C.verdeSuave : C.verde,
                          color: premioSalvo[id] ? C.verde : C.bg }}>
                        {premioSalvo[id] ? '✓' : salvPremio[id] ? '...' : pick ? 'Alterar' : 'Salvar'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-semibold" style={{ color: pick ? C.texto : C.suave }}>
                    {pick || 'Você não fez este palpite'}
                  </p>
                )}
              </div>
            )
          })}
        </div>

      </main>

      {/* ── Bottom nav ── */}
      <nav className="fixed bottom-0 left-0 right-0 flex z-10"
        style={{ backgroundColor: C.card, borderTop: `1px solid ${C.borda}` }}>
        {navLinks.map(({ icon: Icon, label, path }) => {
          const ativo = path === '/dashboard'
          return (
            <button key={path} onClick={() => navigate(path)}
              className="flex-1 py-3 flex flex-col items-center gap-1"
              style={{ color: ativo ? C.verde : C.suave }}>
              <Icon size={20} />
              <span className="text-xs" style={{ fontWeight: ativo ? 600 : 400 }}>{label}</span>
            </button>
          )
        })}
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

  return (
    <div className="rounded-2xl p-4 mb-3" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>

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

      {/* Times e resultado */}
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
          <span className="text-xs font-bold px-2" style={{ color: C.suave }}>VS</span>
        )}

        <div className="flex items-center gap-2 flex-1 justify-end">
          <span className="font-semibold text-sm text-right" style={{ color: C.texto }}>{jogo.timeVisitante}</span>
          {codV && <img src={`https://flagcdn.com/40x30/${codV}.png`} width={28} height={21} className="rounded" alt="" />}
        </div>
      </div>

      {/* Footer: antes do jogo */}
      {!resultado && (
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
              <div>
                <p className="text-xs" style={{ color: C.suave }}>
                  Sua aposta: {aposta.golsCasa} × {aposta.golsVisitante}
                </p>
              </div>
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