import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Home, LayoutGrid, Trophy, Settings, ChevronDown, ChevronUp } from 'lucide-react'
import { collection, getDocs, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from '../firebase'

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

// Cores para avatares
const CORES = ['#2A5C40','#C49A2A','#1E4430','#7A8C7E','#b45309','#9ca3af','#6b7280']
function corAvatar(nome) { return CORES[(nome?.charCodeAt(0) || 0) % CORES.length] }

export default function Ranking() {
  const navigate    = useNavigate()
  const [aba,          setAba]          = useState('ranking')
  const [userId,       setUserId]       = useState(null)
  const [ranking,      setRanking]      = useState([])
  const [artList,      setArtList]      = useState([])
  const [artConfig,    setArtConfig]    = useState({ aberto: true })
  const [premiosData,  setPremiosData]  = useState({})
  const [premiosConfig,setPremiosConfig]= useState({
    melhorGoleiro: { aberto: true, pontos: 20 },
    melhorJogador: { aberto: true, pontos: 20 },
    revelacao:     { aberto: true, pontos: 20 },
  })
  const [expandido,    setExpandido]    = useState(null)
  const [artPicksMap,  setArtPicksMap]  = useState({}) // uid → { nomeJogador, totalPontos }
  const [snapshotPos,  setSnapshotPos]  = useState({}) // uid → posição antes da última atualização
  const [loading,      setLoading]      = useState(true)
  const [pts,          setPts]          = useState({
    placarExato: 5, diferencaGols: 2, resultado: 1, artilheiroPorGol: 2
  })

  useEffect(() => {
    let unsubUsers   = () => {}
    let unsubArt     = () => {}
    let unsubSnap    = () => {}

    const unsubAuth = onAuthStateChanged(auth, async user => {
      if (!user) { navigate('/'); return }
      setUserId(user.uid)

      // Configs estáticas (pontuação, prêmios, artilheiro)
      const [ptsSnap, premiosSnap, artConfigSnap, snapRank] = await Promise.all([
        getDoc(doc(db, 'config', 'pontuacao')),
        getDoc(doc(db, 'config', 'premios')),
        getDoc(doc(db, 'config', 'artilheiro')),
        getDoc(doc(db, 'config', 'rankingSnapshot')),
      ])
      if (ptsSnap.exists())       setPts(prev => ({ ...prev, ...ptsSnap.data() }))
      if (premiosSnap.exists())   setPremiosConfig(prev => ({ ...prev, ...premiosSnap.data() }))
      if (artConfigSnap.exists()) setArtConfig(artConfigSnap.data())
      if (snapRank.exists())      setSnapshotPos(snapRank.data().posicoes || {})

      // Listener em tempo real: ranking (atualiza quando admin credita pontos)
      unsubUsers = onSnapshot(collection(db, 'usuarios'), snap => {
        const nomeMap = {}
        snap.docs.forEach(d => { nomeMap[d.id] = d.data().nome })

        const usuarios = snap.docs
          .map(d => ({ uid: d.id, ...d.data() }))
          .sort((a, b) => (b.pontos || 0) - (a.pontos || 0))
        setRanking(usuarios)

        // Reagrupa artilheiro com nomes atualizados (nomeMap pode mudar)
        setArtList(prev => prev.map(a => ({ ...a })))
        // Guarda nomeMap para o listener de artilheiro usar
        window.__nomeMap = nomeMap
      })

      // Listener em tempo real: snapshot de posições (para setas ↑/↓)
      unsubSnap = onSnapshot(doc(db, 'config', 'rankingSnapshot'), d => {
        if (d.exists()) setSnapshotPos(d.data().posicoes || {})
      })

      // Listener em tempo real: artilheiro (atualiza quando admin registra gols)
      unsubArt = onSnapshot(collection(db, 'artilheiro_picks'), snap => {
        const nomeMap = window.__nomeMap || {}
        const grouped = {}
        const picksMap = {}

        snap.docs.forEach(d => {
          const p = d.data()
          const nome = p.nomeJogador?.trim()
          if (!nome) return

          // Mapa uid → pick individual (para legenda no ranking)
          picksMap[d.id] = {
            nomeJogador: nome,
            totalPontos: p.totalPontos || 0,
            totalGols:   p.totalGols   || 0,
          }

          // Agrupamento para aba de artilheiro
          const key = nome.toLowerCase()
          if (!grouped[key]) {
            grouped[key] = { nome, apostadores: 0, totalGols: p.totalGols || 0, users: [] }
          }
          grouped[key].apostadores++
          grouped[key].totalGols = Math.max(grouped[key].totalGols, p.totalGols || 0)
          const userName = nomeMap[p.userId] || 'Usuário'
          if (!grouped[key].users.includes(userName)) {
            grouped[key].users.push(userName)
          }
        })

        setArtPicksMap(picksMap)
        setArtList(Object.values(grouped).sort((a, b) => b.totalGols - a.totalGols))
        setLoading(false)
      })
    })

    return () => {
      unsubAuth()
      unsubUsers()
      unsubArt()
      unsubSnap()
    }
  }, [])

  const meusDados    = ranking.find(u => u.uid === userId)
  const minhaPosicao = ranking.findIndex(u => u.uid === userId) + 1
  const maxGols      = artList[0]?.totalGols || 1

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
        <p style={{ color: C.suave, fontFamily: 'Syne, sans-serif' }}>Carregando...</p>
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
          <span style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontWeight: 700, letterSpacing: '0.1em', fontSize: 13 }}>
            {aba === 'ranking' ? 'RANKING GERAL' : 'ARTILHEIRO DA COPA'}
          </span>
        </div>

        {/* Card sua posição / destaque artilheiro */}
        <div className="px-4 pb-5">
          {aba === 'ranking' ? (
            <div className="rounded-2xl p-4" style={{ backgroundColor: C.verdeEsc }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs mb-1" style={{ color: `${C.bg}80` }}>SUA POSIÇÃO</p>
                  <p style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontSize: 32, fontWeight: 800, lineHeight: 1 }}>
                    {minhaPosicao > 0 ? `${minhaPosicao}º` : '—'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: `${C.bg}99` }}>{meusDados?.nome || ''}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs mb-1" style={{ color: `${C.bg}80` }}>PONTOS</p>
                  <p style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontSize: 36, fontWeight: 800, lineHeight: 1 }}>
                    {meusDados?.pontos || 0}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-4" style={{ backgroundColor: C.verdeEsc }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs mb-1" style={{ color: `${C.bg}80` }}>LÍDER DO ARTILHEIRO</p>
                  <p style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontSize: 20, fontWeight: 800 }}>
                    {artList[0]?.nome || '—'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: `${C.bg}99` }}>
                    {artList[0]?.apostadores || 0} apostadores
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs mb-1" style={{ color: `${C.bg}80` }}>GOLS</p>
                  <p style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontSize: 36, fontWeight: 800, lineHeight: 1 }}>
                    {artList[0]?.totalGols || 0}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Abas */}
      <div className="flex" style={{ backgroundColor: C.card, borderBottom: `1px solid ${C.borda}` }}>
        {[
          { id: 'ranking',    label: 'Ranking'     },
          { id: 'artilheiro', label: 'Artilheiro'  },
        ].map(a => (
          <button key={a.id} onClick={() => setAba(a.id)}
            className="flex-1 py-3 text-xs font-semibold transition-all"
            style={{
              color: aba === a.id ? C.verde : C.suave,
              borderBottom: aba === a.id ? `2px solid ${C.verde}` : '2px solid transparent',
            }}>
            {a.label}
          </button>
        ))}
      </div>

      <div className="px-4 pt-4">

        {/* ══ ABA: RANKING ══ */}
        {aba === 'ranking' && (
          <>
            <div className="rounded-2xl overflow-hidden mb-3"
              style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              {ranking.length === 0 ? (
                <p className="text-center py-8 text-sm" style={{ color: C.suave }}>
                  Nenhum participante ainda
                </p>
              ) : ranking.map((p, i) => {
                const posAtual = i + 1
                const posAntes = snapshotPos[p.uid]
                const delta    = posAntes ? posAntes - posAtual : 0  // positivo = subiu, negativo = caiu
                const hist     = p.historico || []
                // Sempre 4 slots; posições sem dado ficam undefined (cinza)
                const dots     = Array.from({ length: 4 }, (_, k) => hist[hist.length - 4 + k])

                return (
                  <div key={p.uid} className="px-4 py-3.5"
                    style={{
                      borderBottom: i < ranking.length - 1 ? `1px solid ${C.borda}` : 'none',
                      backgroundColor: p.uid === userId ? C.verdeSuave : 'transparent',
                    }}>

                    <div className="flex items-center gap-2">
                      {/* Posição + seta com delta */}
                      <div className="flex flex-col items-center" style={{ width: 36, flexShrink: 0 }}>
                        <span style={{
                          fontFamily: 'Syne, sans-serif', fontWeight: 800,
                          fontSize: i < 3 ? 17 : 13,
                          color: i === 0 ? C.ouro : i === 1 ? '#9ca3af' : i === 2 ? '#b45309' : C.suave,
                          lineHeight: 1.1,
                        }}>
                          {posAtual}º
                        </span>
                        {posAntes && delta > 0 && (
                          <span className="font-bold leading-none mt-0.5" style={{ color: '#16a34a', fontSize: 12 }}>
                            ↑{delta}
                          </span>
                        )}
                        {posAntes && delta < 0 && (
                          <span className="font-bold leading-none mt-0.5" style={{ color: '#dc2626', fontSize: 12 }}>
                            ↓{Math.abs(delta)}
                          </span>
                        )}
                        {posAntes && delta === 0 && (
                          <span className="leading-none mt-0.5" style={{ color: C.borda, fontSize: 11 }}>—</span>
                        )}
                      </div>

                      {/* Avatar */}
                      <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
                        style={{ backgroundColor: corAvatar(p.nome), color: '#fff' }}>
                        {p.nome?.charAt(0)?.toUpperCase() || '?'}
                      </div>

                      {/* Nome + artilheiro */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: p.uid === userId ? C.verde : C.texto }}>
                          {p.nome}
                          {p.uid === userId && (
                            <span className="text-xs ml-1.5 font-normal" style={{ color: C.suave }}>(você)</span>
                          )}
                        </p>
                        {artPicksMap[p.uid] ? (
                          <p className="text-xs mt-0.5 truncate" style={{ color: C.suave }}>
                            ⚽ {artPicksMap[p.uid].nomeJogador}
                            {artPicksMap[p.uid].totalPontos > 0
                              ? <span style={{ color: C.verde, fontWeight: 600 }}> · +{artPicksMap[p.uid].totalPontos} pts</span>
                              : <span style={{ color: C.suave }}> · aguardando gols</span>
                            }
                          </p>
                        ) : (
                          <p className="text-xs mt-0.5" style={{ color: C.borda }}>sem palpite de artilheiro</p>
                        )}
                      </div>

                      {/* Histórico: 4 quadradinhos antes dos pontos */}
                      <div className="flex gap-1 flex-shrink-0">
                        {dots.map((entry, k) => {
                          // entry undefined = sem dado ainda; entry.p null = não apostou; entry.p 0 = apostou e zerou
                          let cor = '#e5e7eb'  // cinza claro = sem jogo ainda
                          if (entry !== undefined) {
                            if (entry.p === null)                              cor = '#9ca3af'  // cinza médio = não apostou
                            else if (entry.p >= (pts.placarExato   ?? 5))     cor = '#16a34a'  // verde = placar exato
                            else if (entry.p >= (pts.diferencaGols ?? 2))     cor = '#3b82f6'  // azul = diferença de gols
                            else if (entry.p >= (pts.resultado     ?? 1))     cor = '#f59e0b'  // laranja = resultado certo
                            else                                               cor = '#dc2626'  // vermelho = 0 pts
                          }
                          return (
                            <div key={k}
                              style={{
                                width: 10, height: 10, borderRadius: 2,
                                backgroundColor: cor,
                                flexShrink: 0,
                              }}
                              title={
                                entry === undefined ? 'sem jogo' :
                                entry.p === null    ? 'não apostou' :
                                `${entry.p} pts`
                              }
                            />
                          )
                        })}
                      </div>

                      {/* Pontos */}
                      <div className="text-right flex-shrink-0" style={{ minWidth: 36 }}>
                        <p style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 16,
                          color: p.uid === userId ? C.verde : C.texto }}>
                          {p.pontos || 0}
                        </p>
                        <p className="text-xs" style={{ color: C.suave }}>pts</p>
                      </div>
                    </div>

                  </div>
                )
              })}
            </div>

            {/* Legenda pontuação */}
            <div className="rounded-2xl p-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              <p className="text-xs font-bold tracking-widest mb-3 text-center" style={{ color: C.suave }}>
                PONTUAÇÃO
              </p>

              <p className="text-xs font-semibold mb-2" style={{ color: C.suave }}>JOGOS</p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {[
                  { v: pts.placarExato,              label: 'Placar exato'      },
                  { v: pts.diferencaGols,             label: 'Diferença de gols' },
                  { v: pts.resultado,                 label: 'Resultado certo'   },
                  { v: `${pts.artilheiroPorGol}/gol`, label: 'Artilheiro'        },
                ].map(({ v, label }) => (
                  <div key={label} className="rounded-xl p-3 text-center" style={{ backgroundColor: C.bg }}>
                    <p style={{ fontFamily: 'Syne, sans-serif', color: C.verde, fontSize: 20, fontWeight: 800 }}>{v}</p>
                    <p className="text-xs mt-0.5" style={{ color: C.suave }}>{label}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs font-semibold mb-2" style={{ color: C.suave }}>PRÊMIOS ESPECIAIS</p>
              <div className="space-y-2">
                {[
                  { key: 'melhorGoleiro', label: 'Melhor Goleiro'    },
                  { key: 'melhorJogador', label: 'Melhor Jogador'    },
                  { key: 'revelacao',     label: 'Revelação da Copa' },
                ].map(({ key, label }) => (
                  <div key={key} className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                    style={{ backgroundColor: C.bg }}>
                    <span className="text-sm" style={{ color: C.suave }}>{label}</span>
                    <span style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontWeight: 800, fontSize: 16 }}>
                      {premiosConfig[key]?.pontos ?? 20} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ══ ABA: ARTILHEIRO ══ */}
        {aba === 'artilheiro' && (
          <div className="space-y-2">
            {artList.length === 0 ? (
              <div className="rounded-2xl p-8 text-center"
                style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
                <p style={{ color: C.suave }}>Nenhum palpite de artilheiro ainda</p>
              </div>
            ) : artList.map((art, i) => {
              const pts_ganhos = art.totalGols * (pts.artilheiroPorGol || 2)
              const barra = Math.round((art.totalGols / maxGols) * 100)

              return (
                <div key={art.nome} className="rounded-2xl p-4"
                  style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>

                  <div className="flex items-center gap-3 mb-3">
                    {/* Posição */}
                    <span style={{
                      fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: i < 3 ? 17 : 13,
                      color: i === 0 ? C.ouro : i === 1 ? '#9ca3af' : i === 2 ? '#b45309' : C.suave,
                      width: 28, flexShrink: 0,
                    }}>
                      {i + 1}º
                    </span>

                    {/* Info */}
                    <div className="flex-1">
                      <p className="font-bold text-sm" style={{ color: C.texto }}>{art.nome}</p>
                      <p className="text-xs mt-0.5" style={{ color: C.suave }}>
                        {art.apostadores} apostador{art.apostadores !== 1 ? 'es' : ''}
                      </p>
                    </div>

                    {/* Gols e pts */}
                    <div className="text-right">
                      <p style={{ fontFamily: 'Syne, sans-serif', color: C.ouro, fontSize: 22, fontWeight: 800, lineHeight: 1 }}>
                        {art.totalGols}
                      </p>
                      <p className="text-xs" style={{ color: C.suave }}>
                        {art.totalGols === 1 ? 'gol' : 'gols'}
                      </p>
                    </div>
                  </div>

                  {/* Barra de progresso */}
                  <div className="rounded-full h-1.5 mb-2" style={{ backgroundColor: C.borda }}>
                    <div className="h-1.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${barra}%`,
                        backgroundColor: i === 0 ? C.ouro : C.verde,
                        minWidth: art.totalGols > 0 ? '4px' : '0',
                      }} />
                  </div>

                  <p className="text-xs" style={{ color: C.suave }}>
                    {pts_ganhos > 0
                      ? `+${pts_ganhos} pts para cada apostador`
                      : 'Aguardando gols...'}
                  </p>
                </div>
              )
            })}
          </div>
        )}

      </div>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 flex z-10"
        style={{ backgroundColor: C.card, borderTop: `1px solid ${C.borda}` }}>
        {[
          { icon: Home,       label: 'Início',  path: '/dashboard'            },
          { icon: LayoutGrid, label: 'Jogos',   path: '/jogos'                },
          { icon: Trophy,     label: 'Ranking', path: '/ranking', ativo: true },
          { icon: Settings,   label: 'Admin',   path: '/admin'                },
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