import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { collection, doc, setDoc, getDoc, getDocs, query, where, updateDoc, increment } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from '../firebase'
import { jogos, pontuacao as pontuacaoPadrao } from '../data/jogos'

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

const PREMIOS_INFO = [
  { id: 'melhorGoleiro', label: 'Melhor Goleiro'   },
  { id: 'melhorJogador', label: 'Melhor Jogador'   },
  { id: 'revelacao',     label: 'Revelação da Copa'},
]

function calcularPontos(gCa, gVa, gCr, gVr, config) {
  if (gCa === gCr && gVa === gVr) return config.placarExato
  if ((gCa - gVa) === (gCr - gVr)) return config.diferencaGols
  const rR = gCr > gVr ? 'V' : gCr < gVr ? 'D' : 'E'
  const rA = gCa > gVa ? 'V' : gCa < gVa ? 'D' : 'E'
  if (rR === rA) return config.resultado
  return 0
}

export default function Admin() {
  const navigate  = useNavigate()
  const [aba,     setAba]     = useState('resultados')
  const [loading, setLoading] = useState(true)

  // ── Resultados ──────────────────────────────────────────────────────────
  const [jogoSel,   setJogoSel]   = useState('')
  const [golsCasa,  setGolsCasa]  = useState('')
  const [golsVisit, setGolsVisit] = useState('')
  const [salvRes,   setSalvRes]   = useState(false)
  const [feedRes,   setFeedRes]   = useState('')

  // ── Artilheiro ──────────────────────────────────────────────────────────
  const [artConfig,       setArtConfig]       = useState({ aberto: true })
  const [picksArtilheiro, setPicksArtilheiro] = useState([])
  const [artJogador,      setArtJogador]      = useState('')
  const [artGols,         setArtGols]         = useState('')
  const [salvArt,         setSalvArt]         = useState(false)
  const [feedArt,         setFeedArt]         = useState('')
  const [sincArt,         setSincArt]         = useState(false)
  const [feedSinc,        setFeedSinc]        = useState('')

  // ── Prêmios ─────────────────────────────────────────────────────────────
  const [premiosConfig,    setPremiosConfig]    = useState({
    melhorGoleiro: { aberto: true, pontos: 20, processado: false },
    melhorJogador: { aberto: true, pontos: 20, processado: false },
    revelacao:     { aberto: true, pontos: 20, processado: false },
  })
  const [todosUsuarios,    setTodosUsuarios]    = useState([])
  const [premiosPicks,     setPremiosPicks]     = useState([])
  const [acertaramPremio,  setAcertaramPremio]  = useState({ melhorGoleiro: [], melhorJogador: [], revelacao: [] })
  const [salvPremio,       setSalvPremio]       = useState({})
  const [feedPremio,       setFeedPremio]       = useState({})

  // ── Pontuação ────────────────────────────────────────────────────────────
  const [pts,      setPts]      = useState({ ...pontuacaoPadrao, melhorGoleiro: 20, melhorJogador: 20, revelacao: 20 })
  const [ptsSalvo, setPtsSalvo] = useState(false)

  // ── Snapshot do dia ──────────────────────────────────────────────────────
  const [salvSnap,  setSalvSnap]  = useState(false)
  const [feedSnap,  setFeedSnap]  = useState('')

  // ── Recuperar aposta ─────────────────────────────────────────────────────
  const [recUser,   setRecUser]   = useState('')   // uid do usuário
  const [recJogo,   setRecJogo]   = useState('')   // jogoId
  const [recCasa,   setRecCasa]   = useState('')   // gols casa apostados
  const [recVisit,  setRecVisit]  = useState('')   // gols visitante apostados
  const [recLoad,   setRecLoad]   = useState(false)
  const [recFeed,   setRecFeed]   = useState('')

  // ── Carrega todos os dados ───────────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      if (!user) { navigate('/'); return }

      try {
        const snapUser = await getDoc(doc(db, 'usuarios', user.uid))
        if (!snapUser.exists() || !snapUser.data().isAdmin) {
          navigate('/dashboard')
          return
        }

        const snapUsers = await getDocs(collection(db, 'usuarios'))
        const usuarios  = snapUsers.docs.map(d => ({ uid: d.id, ...d.data() }))
        setTodosUsuarios(usuarios)

        const nomeMap = {}
        usuarios.forEach(u => { nomeMap[u.uid] = u.nome })

        const snapArt = await getDoc(doc(db, 'config', 'artilheiro'))
        if (snapArt.exists()) setArtConfig(snapArt.data())

        const snapArtPicks = await getDocs(collection(db, 'artilheiro_picks'))
        const agrupado = {}
        snapArtPicks.docs.forEach(d => {
          const nome = d.data().nomeJogador?.trim()
          if (!nome) return
          const key = nome.toLowerCase()
          if (!agrupado[key]) agrupado[key] = { nome, count: 0 }
          agrupado[key].count++
        })
        setPicksArtilheiro(Object.values(agrupado).sort((a, b) => b.count - a.count))

        const snapPremios = await getDoc(doc(db, 'config', 'premios'))
        if (snapPremios.exists()) {
          setPremiosConfig(prev => ({ ...prev, ...snapPremios.data() }))
        }

        const snapPremiosPicks = await getDocs(collection(db, 'premios_picks'))
        const premPicks = snapPremiosPicks.docs.map(d => ({
          uid:  d.id,
          nome: nomeMap[d.id] || 'Usuário',
          ...d.data(),
        }))
        setPremiosPicks(premPicks)

        const snapPts = await getDoc(doc(db, 'config', 'pontuacao'))
        if (snapPts.exists()) setPts(prev => ({ ...prev, ...snapPts.data() }))

      } catch (e) {
        console.error('Erro ao carregar admin:', e)
      }

      setLoading(false)
    })
    return () => unsub()
  }, [])

  const jogoAtual = jogos.find(j => j.jogoId === jogoSel)

  // ── Salvar resultado ─────────────────────────────────────────────────────
  async function salvarResultado() {
    if (!jogoSel || golsCasa === '' || golsVisit === '') {
      alert('Selecione o jogo e preencha os placares!')
      return
    }
    setSalvRes(true)
    setFeedRes('')
    try {
      const gC = parseInt(golsCasa)
      const gV = parseInt(golsVisit)

      // Verifica resultado anterior (para correção)
      const snapAnterior = await getDoc(doc(db, 'resultados', jogoSel))
      const anterior = snapAnterior.exists() ? snapAnterior.data() : null

      // Salva resultado
      await setDoc(doc(db, 'resultados', jogoSel), {
        jogoId: jogoSel,
        golsCasa: gC,
        golsVisitante: gV,
        inseridoEm: new Date().toISOString(),
      })

      // Salva snapshot do ranking ANTES de atualizar pontos (para setas de posição)
      const usersSnap = await getDocs(collection(db, 'usuarios'))
      const rankingAtual = usersSnap.docs
        .map(d => ({ uid: d.id, pontos: d.data().pontos || 0 }))
        .sort((a, b) => b.pontos - a.pontos)
        .map((u, i) => ({ uid: u.uid, pos: i + 1 }))
      await setDoc(doc(db, 'config', 'rankingSnapshot'), {
        posicoes: Object.fromEntries(rankingAtual.map(u => [u.uid, u.pos])),
        atualizadoEm: new Date().toISOString(),
      })

      // Busca todas as apostas deste jogo
      const apostasSnap = await getDocs(
        query(collection(db, 'apostas'), where('jogoId', '==', jogoSel))
      )

      // Monta mapa dos pontos anteriores de cada apostador (para estorno e histórico)
      const pontosAnterioresMap = {}
      usersSnap.docs.forEach(d => { pontosAnterioresMap[d.id] = d.data().historico || [] })

      let comPontos = 0
      const erros = []

      for (const ap of apostasSnap.docs) {
        const a = ap.data()
        try {
          // Estorna pontos do resultado anterior se houver
          if (anterior && a.pontos != null && a.pontos > 0) {
            await updateDoc(doc(db, 'usuarios', a.userId), { pontos: increment(-a.pontos) })
          }

          // Calcula novos pontos
          const pontos = calcularPontos(a.golsCasa, a.golsVisitante, gC, gV, pts)

          // Atualiza aposta com novo valor de pontos
          await updateDoc(doc(db, 'apostas', ap.id), { pontos })

          // Grava entrada no histórico: últimas 4 partidas pontuadas
          // Cada entrada: { p: pontos, ts: timestamp }
          // Lógica de aprendizado: array.slice(-3) pega os últimos 3 elementos,
          // depois concatenamos o novo → array sempre tem no máximo 4 entradas
          const histAtual = pontosAnterioresMap[a.userId] || []
          const novoHist = [...histAtual, { p: pontos, ts: Date.now() }].slice(-4)

          // Credita pontos e atualiza histórico juntos em uma única escrita
          await updateDoc(doc(db, 'usuarios', a.userId), {
            pontos:    increment(pontos),
            historico: novoHist,
          })
          if (pontos > 0) comPontos++

        } catch (errAp) {
          console.error(`Erro na aposta ${ap.id}:`, errAp)
          erros.push(ap.id)
        }
      }

      // Grava dot cinza (p: null = não apostou) para usuários sem aposta neste jogo
      const uidsComAposta = new Set(apostasSnap.docs.map(ap => ap.data().userId))
      const agora = Date.now()
      for (const userDoc of usersSnap.docs) {
        if (!uidsComAposta.has(userDoc.id)) {
          const histAtual = pontosAnterioresMap[userDoc.id] || []
          const novoHist = [...histAtual, { p: null, ts: agora }].slice(-4)
          await updateDoc(doc(db, 'usuarios', userDoc.id), { historico: novoHist })
        }
      }

      const correcao = anterior ? ' (correção aplicada)' : ''
      const avisoErros = erros.length > 0 ? ` · ${erros.length} apostas com erro` : ''
      setFeedRes(`✓ Resultado salvo${correcao}! ${apostasSnap.size} apostas · ${comPontos} pontuadas${avisoErros}.`)

      setTimeout(() => {
        setSalvRes(false)
        setFeedRes('')
        setJogoSel('')
        setGolsCasa('')
        setGolsVisit('')
      }, 4000)

    } catch (e) {
      console.error('Erro ao salvar resultado:', e)

      let msg = 'Erro ao salvar. '
      if (e?.code === 'permission-denied') {
        msg += 'Permissão negada — verifique as regras do Firestore.'
      } else if (e?.code === 'unavailable') {
        msg += 'Sem conexão com o servidor.'
      } else {
        msg += `(${e?.code || e?.message || 'desconhecido'})`
      }
      setFeedRes(msg)
      setSalvRes(false)
    }
  }

  // ── Recuperar aposta perdida ─────────────────────────────────────────────
  // Cria (ou sobrescreve) uma aposta para um usuário em um jogo já encerrado.
  // Se o jogo tem resultado: calcula pontos, credita ao usuário e, se o jogo
  // estiver entre os 4 últimos resultados inseridos, atualiza o slot correto
  // no array historico do usuário (evitando distorcer o histórico antigo).
  async function recuperarAposta() {
    if (!recUser || !recJogo || recCasa === '' || recVisit === '') {
      alert('Preencha todos os campos!')
      return
    }
    setRecLoad(true)
    setRecFeed('')
    try {
      const gC = parseInt(recCasa)
      const gV = parseInt(recVisit)

      // Verifica se já existe aposta (para não creditar pontos duplicados)
      const apostaId  = `${recUser}_${recJogo}`
      const apostaRef = doc(db, 'apostas', apostaId)
      const apostaSnap = await getDoc(apostaRef)
      if (apostaSnap.exists()) {
        setRecFeed('⚠️ Já existe uma aposta deste usuário neste jogo. Delete-a manualmente no Firestore antes de recuperar.')
        setRecLoad(false)
        return
      }

      // Verifica se o jogo tem resultado para calcular pontos
      const resSnap = await getDoc(doc(db, 'resultados', recJogo))
      const resultado = resSnap.exists() ? resSnap.data() : null
      const pontos = resultado
        ? calcularPontos(gC, gV, resultado.golsCasa, resultado.golsVisitante, pts)
        : null

      // Cria a aposta
      await setDoc(apostaRef, {
        userId:        recUser,
        jogoId:        recJogo,
        golsCasa:      gC,
        golsVisitante: gV,
        pontos,
        criadoEm:      new Date().toISOString(),
        recuperada:    true,  // marca para auditoria
      })

      // Se não tem resultado ainda, encerra aqui
      if (!resultado || pontos === null) {
        setRecFeed('✓ Aposta criada! O jogo ainda não tem resultado — pontos serão calculados quando o admin salvar o resultado.')
        setRecLoad(false)
        setTimeout(() => { setRecFeed(''); setRecUser(''); setRecJogo(''); setRecCasa(''); setRecVisit('') }, 5000)
        return
      }

      // Credita pontos ao usuário
      const userRef  = doc(db, 'usuarios', recUser)
      const userSnap = await getDoc(userRef)
      const userData = userSnap.data() || {}
      const histAtual = userData.historico || []

      // Descobre se este jogo está entre os 4 últimos resultados inseridos
      // Busca todos os resultados e ordena por data de inserção
      const todosRes = await getDocs(collection(db, 'resultados'))
      const ordenados = todosRes.docs
        .filter(d => d.data().inseridoEm)
        .sort((a, b) => new Date(b.data().inseridoEm) - new Date(a.data().inseridoEm))
      const indiceNosRecentes = ordenados.findIndex(d => d.id === recJogo)

      let novoHist = histAtual
      if (indiceNosRecentes >= 0 && indiceNosRecentes < 4 && histAtual.length > 0) {
        // O jogo é um dos 4 mais recentes — atualiza o slot correspondente no historico.
        // indiceNosRecentes 0 = mais recente = histAtual[último slot]
        const slotIndex = histAtual.length - 1 - indiceNosRecentes
        if (slotIndex >= 0) {
          novoHist = histAtual.map((entry, k) =>
            k === slotIndex ? { ...entry, p: pontos } : entry
          )
        }
      }
      // Se o jogo é mais antigo que os 4 recentes → não altera o historico

      await updateDoc(userRef, {
        pontos:    increment(pontos > 0 ? pontos : 0),
        historico: novoHist,
      })

      const nomeUser = todosUsuarios.find(u => u.uid === recUser)?.nome || recUser
      setRecFeed(
        `✓ Aposta de ${nomeUser} recuperada! ${pontos > 0 ? `+${pontos} pts creditados.` : 'Não pontuou neste jogo.'}`
      )
      setRecUser(''); setRecJogo(''); setRecCasa(''); setRecVisit('')
      setTimeout(() => setRecFeed(''), 6000)
    } catch (e) {
      console.error('Erro ao recuperar aposta:', e)
      setRecFeed(`Erro: ${e?.code || e?.message || 'desconhecido'}`)
    }
    setRecLoad(false)
  }

  // ── Snapshot manual do dia ───────────────────────────────────────────────
  // Admin clica no final do último jogo do dia para "congelar" as posições.
  // As setas ↑/↓ no ranking comparam a posição atual com este snapshot.
  async function salvarSnapshotDia() {
    setSalvSnap(true)
    setFeedSnap('')
    try {
      const usersSnap = await getDocs(collection(db, 'usuarios'))
      const posicoes = {}
      usersSnap.docs
        .map(d => ({ uid: d.id, pontos: d.data().pontos || 0 }))
        .sort((a, b) => b.pontos - a.pontos)
        .forEach((u, i) => { posicoes[u.uid] = i + 1 })

      await setDoc(doc(db, 'config', 'rankingSnapshot'), {
        posicoes,
        atualizadoEm: new Date().toISOString(),
      })
      setFeedSnap('✓ Snapshot salvo! As setas do ranking refletem esta posição.')
    } catch (e) {
      setFeedSnap('Erro ao salvar snapshot.')
    }
    setSalvSnap(false)
    setTimeout(() => setFeedSnap(''), 4000)
  }

  // ── Sincronizar artilheiro ───────────────────────────────────────────────
  // Nivela todos os picks do mesmo jogador com o maior totalGols registrado.
  // Corrige usuários que ficaram para trás por inconsistência de nomes.
  async function sincronizarArtilheiros() {
    setSincArt(true)
    setFeedSinc('')
    try {
      const picksSnap = await getDocs(collection(db, 'artilheiro_picks'))
      const picks = picksSnap.docs.map(d => ({ id: d.id, ...d.data() }))

      // Agrupa por nome normalizado → pega o maior totalGols de cada grupo
      const maxPorJogador = {}
      picks.forEach(p => {
        const key = p.nomeJogador?.trim().toLowerCase()
        if (!key) return
        const golsAtual = p.totalGols || 0
        if (!maxPorJogador[key] || golsAtual > maxPorJogador[key].gols) {
          maxPorJogador[key] = { gols: golsAtual, nome: p.nomeJogador?.trim() }
        }
      })

      let atualizados = 0
      for (const pick of picks) {
        const key = pick.nomeJogador?.trim().toLowerCase()
        if (!key) continue
        const { gols: golsCorreto } = maxPorJogador[key]
        const golsAtual = pick.totalGols || 0
        const ptsPorGol = pts.artilheiroPorGol || 2

        if (golsAtual < golsCorreto) {
          const golsFaltando  = golsCorreto - golsAtual
          const ptsFaltando   = golsFaltando * ptsPorGol
          const ptsTotaisCorretos = golsCorreto * ptsPorGol

          await updateDoc(doc(db, 'artilheiro_picks', pick.id), {
            totalGols:   golsCorreto,
            totalPontos: ptsTotaisCorretos,
          })
          await updateDoc(doc(db, 'usuarios', pick.userId), {
            pontos: increment(ptsFaltando),
          })
          atualizados++
        }
      }

      setFeedSinc(atualizados > 0
        ? `✓ ${atualizados} pick(s) sincronizados com sucesso!`
        : '✓ Tudo já estava sincronizado.')
    } catch (e) {
      console.error('Erro ao sincronizar:', e)
      setFeedSinc(`Erro: ${e?.code || e?.message || 'tente novamente'}`)
    }
    setSincArt(false)
  }

  // ── Toggle artilheiro abrir/fechar ───────────────────────────────────────
  async function toggleArtilheiro() {
    const novo = { ...artConfig, aberto: !artConfig.aberto }
    await setDoc(doc(db, 'config', 'artilheiro'), novo)
    setArtConfig(novo)
  }

  // ── Registrar gols do artilheiro ─────────────────────────────────────────
  async function registrarGols() {
    if (!artJogador.trim() || !artGols) {
      alert('Preencha o nome e os gols!')
      return
    }
    setSalvArt(true)
    setFeedArt('')
    try {
      const gols         = parseInt(artGols)
      const pontosGanhos = gols * (pts.artilheiroPorGol || 2)
      const nome         = artJogador.trim().toLowerCase()

      const picksSnap = await getDocs(collection(db, 'artilheiro_picks'))
      let afetados = 0
      const nomesNoBanco = new Set()

      for (const pick of picksSnap.docs) {
        const d = pick.data()
        const nomeNoBanco = d.nomeJogador?.trim()
        if (!nomeNoBanco) continue
        nomesNoBanco.add(nomeNoBanco)

        if (nomeNoBanco.toLowerCase() === nome) {
          await updateDoc(doc(db, 'artilheiro_picks', pick.id), {
            totalGols:   increment(gols),
            totalPontos: increment(pontosGanhos),
          })
          await updateDoc(doc(db, 'usuarios', d.userId), { pontos: increment(pontosGanhos) })
          afetados++
        }
      }

      if (afetados === 0) {
        // Mostra nomes similares para ajudar a identificar o correto
        const similares = [...nomesNoBanco].filter(n =>
          n.toLowerCase().includes(nome) || nome.includes(n.toLowerCase())
        )
        const dica = similares.length > 0
          ? `Nomes similares no banco: ${similares.slice(0, 3).join(', ')}`
          : `Nomes no banco: ${[...nomesNoBanco].slice(0, 5).join(', ')}`
        setFeedArt(`Nenhum apostador encontrado para "${artJogador}". ${dica}`)
      } else {
        setFeedArt(`✓ ${gols} gols de "${artJogador}" · ${afetados} apostadores +${pontosGanhos} pts cada.`)
        setTimeout(() => { setSalvArt(false); setFeedArt(''); setArtJogador(''); setArtGols('') }, 4000)
      }
      setSalvArt(false)
    } catch (e) {
      console.error('Erro ao processar gols:', e)
      setFeedArt(`Erro: ${e?.code || e?.message || 'tente novamente'}`)
      setSalvArt(false)
    }
  }

  // ── Toggle prêmio abrir/fechar ───────────────────────────────────────────
  async function togglePremio(id) {
    const novo = { ...premiosConfig, [id]: { ...premiosConfig[id], aberto: !premiosConfig[id].aberto } }
    await setDoc(doc(db, 'config', 'premios'), novo)
    setPremiosConfig(novo)
  }

  // ── Processar prêmio ─────────────────────────────────────────────────────
  async function processarPremio(id) {
    const selecionados = acertaramPremio[id] || []
    if (selecionados.length === 0) { alert('Selecione pelo menos um acertador!'); return }

    setSalvPremio(prev => ({ ...prev, [id]: true }))
    try {
      const pontosCategoria = premiosConfig[id]?.pontos || 20
      for (const uid of selecionados) {
        await updateDoc(doc(db, 'usuarios', uid), { pontos: increment(pontosCategoria) })
      }
      const novo = { ...premiosConfig, [id]: { ...premiosConfig[id], processado: true, aberto: false } }
      await setDoc(doc(db, 'config', 'premios'), novo)
      setPremiosConfig(novo)
      setFeedPremio(prev => ({ ...prev, [id]: `✓ ${selecionados.length} acertadores receberam ${pontosCategoria} pts!` }))
    } catch (e) {
      setFeedPremio(prev => ({ ...prev, [id]: 'Erro ao processar.' }))
    }
    setSalvPremio(prev => ({ ...prev, [id]: false }))
  }

  function toggleAcertouPremio(id, uid) {
    setAcertaramPremio(prev => ({
      ...prev,
      [id]: prev[id].includes(uid) ? prev[id].filter(u => u !== uid) : [...prev[id], uid]
    }))
  }

  // ── Salvar pontuação ─────────────────────────────────────────────────────
  async function salvarPontuacao() {
    try {
      await setDoc(doc(db, 'config', 'pontuacao'), pts)

      const premiosNovo = { ...premiosConfig }
      ;['melhorGoleiro', 'melhorJogador', 'revelacao'].forEach(key => {
        if (premiosNovo[key]) {
          premiosNovo[key] = { ...premiosNovo[key], pontos: pts[key] || 20 }
        }
      })
      await setDoc(doc(db, 'config', 'premios'), premiosNovo)
      setPremiosConfig(premiosNovo)

      setPtsSalvo(true)
      setTimeout(() => setPtsSalvo(false), 2000)
    } catch (e) {
      alert('Erro ao salvar pontuação.')
      console.error(e)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
        <p style={{ color: C.suave, fontFamily: 'Syne, sans-serif' }}>Verificando acesso...</p>
      </div>
    )
  }

  const abas = [
    { id: 'resultados', label: 'Resultados' },
    { id: 'artilheiro', label: 'Artilheiro' },
    { id: 'premios',    label: 'Prêmios'    },
    { id: 'pontuacao',  label: 'Pontuação'  },
    { id: 'recuperar',  label: 'Recuperar'  },
  ]

  return (
    <div className="min-h-screen pb-8" style={{ backgroundColor: C.bg }}>

      <header style={{ backgroundColor: C.verde }}>
        <div className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={20} color={C.bg} />
          </button>
          <div className="flex-1">
            <span style={{ fontFamily: 'Syne, sans-serif', color: C.bg, fontWeight: 700, letterSpacing: '0.1em', fontSize: 13 }}>
              PAINEL ADMIN
            </span>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full"
            style={{ backgroundColor: `${C.ouro}30`, color: C.ouro, fontWeight: 600 }}>
            Acesso restrito
          </span>
        </div>
      </header>

      {/* Abas */}
      <div className="flex" style={{ backgroundColor: C.card, borderBottom: `1px solid ${C.borda}` }}>
        {abas.map(a => (
          <button key={a.id} onClick={() => setAba(a.id)}
            className="flex-1 py-3 text-xs font-semibold whitespace-nowrap transition-all"
            style={{
              color: aba === a.id ? C.verde : C.suave,
              borderBottom: aba === a.id ? `2px solid ${C.verde}` : '2px solid transparent',
            }}>
            {a.label}
          </button>
        ))}
      </div>

      <div className="px-4 py-4 space-y-3">

        {/* ══ ABA: RESULTADOS ══ */}
        {aba === 'resultados' && (
          <div className="rounded-2xl p-5 space-y-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
            <div>
              <h2 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontWeight: 700 }}>Inserir Resultado</h2>
              <p className="text-xs mt-1" style={{ color: C.suave }}>
                Pontos calculados automaticamente. Se corrigir um resultado já lançado, os pontos antigos são estornados.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: C.suave }}>JOGO</label>
              <select value={jogoSel} onChange={e => setJogoSel(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm outline-none"
                style={{ border: `1.5px solid ${C.borda}`, backgroundColor: C.bg, color: C.texto }}>
                <option value="">-- Escolha um jogo --</option>
                {jogos.filter(j => j.timeCasa !== 'A definir').map(j => (
                  <option key={j.jogoId} value={j.jogoId}>
                    {j.timeCasa} x {j.timeVisitante} — {j.data}
                  </option>
                ))}
              </select>
            </div>

            {jogoAtual && (
              <div>
                <p className="text-xs font-semibold mb-2" style={{ color: C.suave }}>PLACAR FINAL</p>
                <div className="flex items-center justify-center gap-4">
                  <div className="text-center">
                    <p className="text-xs mb-1" style={{ color: C.suave }}>{jogoAtual.timeCasa}</p>
                    <input type="number" min="0" max="20" value={golsCasa}
                      onChange={e => setGolsCasa(e.target.value)} placeholder="0"
                      className="w-20 h-16 text-3xl font-black text-center rounded-xl outline-none"
                      style={{ border: `2px solid ${C.verde}`, backgroundColor: C.bg, color: C.texto, fontFamily: 'Syne, sans-serif' }}
                    />
                  </div>
                  <span className="text-2xl font-black mt-4" style={{ color: C.borda }}>×</span>
                  <div className="text-center">
                    <p className="text-xs mb-1" style={{ color: C.suave }}>{jogoAtual.timeVisitante}</p>
                    <input type="number" min="0" max="20" value={golsVisit}
                      onChange={e => setGolsVisit(e.target.value)} placeholder="0"
                      className="w-20 h-16 text-3xl font-black text-center rounded-xl outline-none"
                      style={{ border: `2px solid ${C.verde}`, backgroundColor: C.bg, color: C.texto, fontFamily: 'Syne, sans-serif' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {feedRes && (
              <p className="text-xs text-center px-3 py-2 rounded-xl"
                style={{ color: feedRes.startsWith('✓') ? C.verde : C.erro,
                  backgroundColor: feedRes.startsWith('✓') ? C.verdeSuave : '#fef2f2' }}>
                {feedRes}
              </p>
            )}
            <BotaoSalvar onClick={salvarResultado} loading={salvRes} label="CONFIRMAR RESULTADO" />

            {/* Snapshot do dia — clica após o último jogo do dia */}
            <div className="rounded-2xl p-4 mt-2" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              <p className="text-xs font-bold tracking-widest mb-1" style={{ color: C.suave }}>
                SNAPSHOT DO DIA
              </p>
              <p className="text-xs mb-3" style={{ color: C.suave }}>
                Clique após o último jogo do dia para salvar as posições. As setas ↑/↓ do ranking vão comparar com este momento.
              </p>
              {feedSnap && (
                <p className="text-xs text-center px-3 py-2 rounded-xl mb-2"
                  style={{ color: feedSnap.startsWith('✓') ? C.verde : C.erro,
                    backgroundColor: feedSnap.startsWith('✓') ? C.verdeSuave : '#fef2f2' }}>
                  {feedSnap}
                </p>
              )}
              <BotaoSalvar onClick={salvarSnapshotDia} loading={salvSnap} label="📸 SALVAR SNAPSHOT DO DIA" />
            </div>
          </div>
        )}

        {/* ══ ABA: ARTILHEIRO ══ */}
        {aba === 'artilheiro' && (
          <div className="space-y-3">

            {picksArtilheiro.length > 0 && (
              <div className="rounded-2xl p-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
                <p className="text-xs font-bold tracking-widest mb-3" style={{ color: C.suave }}>
                  PICKS REGISTRADOS
                </p>
                <p className="text-xs mb-3" style={{ color: C.suave }}>
                  Use esses nomes ao registrar gols:
                </p>
                {picksArtilheiro.map((p, i) => (
                  <div key={p.nome} className="flex items-center justify-between py-2"
                    style={{ borderBottom: i < picksArtilheiro.length - 1 ? `1px solid ${C.borda}` : 'none' }}>
                    <span className="text-sm font-semibold" style={{ color: C.texto }}>{p.nome}</span>
                    <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
                      style={{ backgroundColor: C.verdeSuave, color: C.verde }}>
                      {p.count} apostador{p.count !== 1 ? 'es' : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl p-4 flex items-center justify-between"
              style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              <div>
                <p className="font-bold text-sm" style={{ color: C.texto }}>Apostas no Artilheiro</p>
                <p className="text-xs mt-0.5" style={{ color: C.suave }}>
                  {artConfig.aberto ? 'Aberto — usuários podem apostar' : 'Fechado — apostas encerradas'}
                </p>
              </div>
              <button onClick={toggleArtilheiro}
                className="px-4 py-2 rounded-xl text-xs font-bold"
                style={{ backgroundColor: artConfig.aberto ? '#fef2f2' : C.verdeSuave,
                  color: artConfig.aberto ? C.erro : C.verde }}>
                {artConfig.aberto ? 'Fechar' : 'Abrir'}
              </button>
            </div>

            <div className="rounded-2xl p-5 space-y-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              <div>
                <h2 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontWeight: 700 }}>Registrar Gols</h2>
                <p className="text-xs mt-1" style={{ color: C.suave }}>
                  Registre após cada jogo. Todos que apostaram no jogador ganham pontos.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: C.suave }}>JOGADOR</label>
                <input type="text" placeholder="Ex: Vini Jr" value={artJogador}
                  onChange={e => setArtJogador(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none"
                  style={{ border: `1.5px solid ${C.borda}`, backgroundColor: C.bg, color: C.texto }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: C.suave }}>GOLS NESTA PARTIDA</label>
                <input type="number" min="1" placeholder="Ex: 2" value={artGols}
                  onChange={e => setArtGols(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none"
                  style={{ border: `1.5px solid ${C.borda}`, backgroundColor: C.bg, color: C.texto }}
                />
              </div>
              {artJogador && artGols && (
                <div className="rounded-xl p-3 text-sm text-center"
                  style={{ backgroundColor: C.verdeSuave, color: C.verde }}>
                  Apostadores em "{artJogador}" ganham{' '}
                  <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800 }}>
                    {parseInt(artGols) * (pts.artilheiroPorGol || 2)} pts
                  </span>
                </div>
              )}
              {feedArt && (
                <p className="text-xs text-center px-3 py-2 rounded-xl"
                  style={{ color: feedArt.startsWith('✓') ? C.verde : C.erro,
                    backgroundColor: feedArt.startsWith('✓') ? C.verdeSuave : '#fef2f2' }}>
                  {feedArt}
                </p>
              )}
              <BotaoSalvar onClick={registrarGols} loading={salvArt} label="PROCESSAR GOLS" />
            </div>

            {/* Sincronizar picks desatualizados */}
            <div className="rounded-2xl p-5 space-y-3" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              <div>
                <h2 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontWeight: 700 }}>Sincronizar Pontuações</h2>
                <p className="text-xs mt-1" style={{ color: C.suave }}>
                  Nivela todos os picks do mesmo jogador com o maior número de gols registrado.
                  Use quando algum apostador ficou sem pontuar por inconsistência de nome.
                </p>
              </div>
              {feedSinc && (
                <p className="text-xs text-center px-3 py-2 rounded-xl"
                  style={{ color: feedSinc.startsWith('✓') ? C.verde : C.erro,
                    backgroundColor: feedSinc.startsWith('✓') ? C.verdeSuave : '#fef2f2' }}>
                  {feedSinc}
                </p>
              )}
              <BotaoSalvar onClick={sincronizarArtilheiros} loading={sincArt} label="SINCRONIZAR ARTILHEIROS" />
            </div>
          </div>
        )}

        {/* ══ ABA: PRÊMIOS ══ */}
        {aba === 'premios' && (
          <div className="space-y-3">
            {PREMIOS_INFO.map(({ id, label }) => {
              const config       = premiosConfig[id] || { aberto: true, pontos: 20, processado: false }
              const selecionados = acertaramPremio[id] || []

              return (
                <div key={id} className="rounded-2xl p-5 space-y-4"
                  style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontWeight: 700, fontSize: 15 }}>
                        {label}
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: C.suave }}>
                        {config.processado ? '✓ Processado'
                          : config.aberto ? 'Aberto — usuários podem apostar'
                          : 'Fechado — selecione os acertadores'}
                      </p>
                    </div>
                    {!config.processado && (
                      <button onClick={() => togglePremio(id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold"
                        style={{ backgroundColor: config.aberto ? '#fef2f2' : C.verdeSuave,
                          color: config.aberto ? C.erro : C.verde }}>
                        {config.aberto ? 'Fechar' : 'Abrir'}
                      </button>
                    )}
                  </div>

                  {!config.processado && !config.aberto && (
                    <>
                      <p className="text-xs font-semibold" style={{ color: C.suave }}>
                        SELECIONE QUEM ACERTOU:
                      </p>
                      <div className="space-y-2">
                        {todosUsuarios.map(u => {
                          const palpite = premiosPicks.find(p => p.uid === u.uid)?.[id]
                          const marcado = selecionados.includes(u.uid)
                          return (
                            <button key={u.uid} onClick={() => toggleAcertouPremio(id, u.uid)}
                              className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all"
                              style={{
                                backgroundColor: marcado ? C.verdeSuave : C.bg,
                                border: `1.5px solid ${marcado ? C.verde : C.borda}`,
                              }}>
                              <div className="flex items-center gap-3">
                                <div className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                                  style={{ backgroundColor: marcado ? C.verde : C.card,
                                    border: `2px solid ${marcado ? C.verde : C.borda}` }}>
                                  {marcado && (
                                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                      <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                                    </svg>
                                  )}
                                </div>
                                <span className="text-sm font-medium" style={{ color: C.texto }}>{u.nome}</span>
                              </div>
                              <span className="text-xs font-semibold px-2 py-1 rounded-lg"
                                style={{ backgroundColor: palpite ? `${C.ouro}20` : C.borda,
                                  color: palpite ? C.ouro : C.suave }}>
                                {palpite || 'sem palpite'}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                      {feedPremio[id] && (
                        <p className="text-xs text-center px-3 py-2 rounded-xl"
                          style={{ color: feedPremio[id].startsWith('✓') ? C.verde : C.erro,
                            backgroundColor: feedPremio[id].startsWith('✓') ? C.verdeSuave : '#fef2f2' }}>
                          {feedPremio[id]}
                        </p>
                      )}
                      <BotaoSalvar onClick={() => processarPremio(id)} loading={salvPremio[id]}
                        label={`CONFIRMAR ${label.toUpperCase()} (+${config.pontos} pts)`} />
                    </>
                  )}

                  {config.processado && (
                    <div className="rounded-xl p-3 text-center text-sm font-semibold"
                      style={{ backgroundColor: C.verdeSuave, color: C.verde }}>
                      ✓ Pontos distribuídos com sucesso!
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* ══ ABA: PONTUAÇÃO ══ */}
        {aba === 'pontuacao' && (
          <div className="rounded-2xl p-5 space-y-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
            <div>
              <h2 style={{ fontFamily: 'Syne, sans-serif', color: C.texto, fontWeight: 700 }}>Configurar Pontuação</h2>
              <p className="text-xs mt-1" style={{ color: C.suave }}>Alterações valem para os próximos resultados</p>
            </div>

            <p className="text-xs font-bold tracking-widest" style={{ color: C.suave }}>JOGOS</p>
            {[
              { key: 'placarExato',      label: 'Placar exato',         sfx: 'pts' },
              { key: 'diferencaGols',    label: 'Diferença de gols',    sfx: 'pts' },
              { key: 'resultado',        label: 'Resultado (V/E/D)',     sfx: 'pt'  },
              { key: 'artilheiroPorGol', label: 'Artilheiro (por gol)', sfx: 'pts' },
            ].map(({ key, label, sfx }) => (
              <LinhaConfigPts key={key} label={label} sfx={sfx}
                value={pts[key]} onChange={v => setPts(prev => ({ ...prev, [key]: v }))} />
            ))}

            <p className="text-xs font-bold tracking-widest pt-2" style={{ color: C.suave }}>PRÊMIOS ESPECIAIS</p>
            {[
              { key: 'melhorGoleiro', label: 'Melhor Goleiro',    sfx: 'pts' },
              { key: 'melhorJogador', label: 'Melhor Jogador',    sfx: 'pts' },
              { key: 'revelacao',     label: 'Revelação da Copa', sfx: 'pts' },
            ].map(({ key, label, sfx }) => (
              <LinhaConfigPts key={key} label={label} sfx={sfx}
                value={pts[key] ?? 20} onChange={v => setPts(prev => ({ ...prev, [key]: v }))} />
            ))}

            <BotaoSalvar onClick={salvarPontuacao} salvo={ptsSalvo} label="SALVAR PONTUAÇÃO" />
          </div>
        )}

        {/* ══ ABA: RECUPERAR APOSTA ══ */}
        {aba === 'recuperar' && (
          <div className="space-y-3">
            <div className="rounded-2xl p-4" style={{ backgroundColor: C.card, border: `1px solid ${C.borda}` }}>
              <h2 className="font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif', color: C.texto }}>
                Recuperar Aposta Perdida
              </h2>
              <p className="text-xs mb-4" style={{ color: C.suave }}>
                Recria uma aposta de um usuário que sumiu por erro técnico. Se o jogo já tem resultado, os pontos são calculados e creditados automaticamente.
              </p>

              {/* Usuário */}
              <p className="text-xs font-bold tracking-widest mb-1" style={{ color: C.suave }}>USUÁRIO</p>
              <select value={recUser} onChange={e => setRecUser(e.target.value)}
                className="w-full rounded-xl px-3 py-3 text-sm mb-3 outline-none"
                style={{ border: `1.5px solid ${recUser ? C.verde : C.borda}`, backgroundColor: C.bg, color: C.texto }}>
                <option value="">Selecione o usuário...</option>
                {todosUsuarios
                  .slice().sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))
                  .map(u => (
                    <option key={u.uid} value={u.uid}>{u.nome}</option>
                  ))
                }
              </select>

              {/* Jogo */}
              <p className="text-xs font-bold tracking-widest mb-1" style={{ color: C.suave }}>JOGO</p>
              <select value={recJogo} onChange={e => setRecJogo(e.target.value)}
                className="w-full rounded-xl px-3 py-3 text-sm mb-3 outline-none"
                style={{ border: `1.5px solid ${recJogo ? C.verde : C.borda}`, backgroundColor: C.bg, color: C.texto }}>
                <option value="">Selecione o jogo...</option>
                {jogos
                  .filter(j => j.timeCasa !== 'A definir')
                  .map(j => (
                    <option key={j.jogoId} value={j.jogoId}>
                      {j.timeCasa} × {j.timeVisitante} ({j.data})
                    </option>
                  ))
                }
              </select>

              {/* Placar apostado */}
              <p className="text-xs font-bold tracking-widest mb-2" style={{ color: C.suave }}>PLACAR QUE O USUÁRIO APOSTOU</p>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1">
                  <p className="text-xs mb-1 text-center" style={{ color: C.suave }}>
                    {jogos.find(j => j.jogoId === recJogo)?.timeCasa || 'Casa'}
                  </p>
                  <input type="number" min="0" max="20" placeholder="0"
                    value={recCasa} onChange={e => setRecCasa(e.target.value)}
                    className="w-full h-14 text-3xl font-black text-center rounded-xl outline-none"
                    style={{ border: `2px solid ${recCasa !== '' ? C.verde : C.borda}`,
                      backgroundColor: C.bg, color: C.texto, fontFamily: 'Syne, sans-serif' }}
                  />
                </div>
                <span className="text-2xl font-black" style={{ color: C.borda }}>×</span>
                <div className="flex-1">
                  <p className="text-xs mb-1 text-center" style={{ color: C.suave }}>
                    {jogos.find(j => j.jogoId === recJogo)?.timeVisitante || 'Visitante'}
                  </p>
                  <input type="number" min="0" max="20" placeholder="0"
                    value={recVisit} onChange={e => setRecVisit(e.target.value)}
                    className="w-full h-14 text-3xl font-black text-center rounded-xl outline-none"
                    style={{ border: `2px solid ${recVisit !== '' ? C.verde : C.borda}`,
                      backgroundColor: C.bg, color: C.texto, fontFamily: 'Syne, sans-serif' }}
                  />
                </div>
              </div>

              {recFeed && (
                <p className="text-xs text-center px-3 py-2 rounded-xl mb-3"
                  style={{
                    color: recFeed.startsWith('✓') ? C.verde : recFeed.startsWith('⚠️') ? '#b45309' : C.erro,
                    backgroundColor: recFeed.startsWith('✓') ? C.verdeSuave : recFeed.startsWith('⚠️') ? '#fef9c3' : '#fef2f2',
                  }}>
                  {recFeed}
                </p>
              )}

              <BotaoSalvar onClick={recuperarAposta} loading={recLoad} label="RECUPERAR APOSTA" />
            </div>

            {/* Aviso */}
            <div className="rounded-2xl p-4" style={{ backgroundColor: '#fef9c3', border: `1px solid #fde68a` }}>
              <p className="text-xs font-bold mb-1" style={{ color: '#92400e' }}>⚠️ Atenção</p>
              <p className="text-xs" style={{ color: '#78350f' }}>
                Esta ação não pode ser desfeita diretamente pelo app. Se a aposta já existir no banco, o sistema avisa e não cria duplicata. Para desfazer, use o console do Firebase para deletar o documento <strong>apostas/{`{userId}_{jogoId}`}</strong> e ajustar manualmente os pontos do usuário.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

function LinhaConfigPts({ label, sfx, value, onChange }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm" style={{ color: C.texto }}>{label}</span>
      <div className="flex items-center gap-2">
        <input type="number" min="0" max="50" value={value}
          onChange={e => onChange(parseInt(e.target.value) || 0)}
          className="w-16 text-center rounded-xl py-2 font-black outline-none"
          style={{ border: `2px solid ${C.verde}`, color: C.verde, backgroundColor: C.bg, fontFamily: 'Syne, sans-serif' }}
        />
        <span className="text-xs w-10" style={{ color: C.suave }}>{sfx}</span>
      </div>
    </div>
  )
}

function BotaoSalvar({ onClick, salvo, loading, label }) {
  return (
    <button onClick={onClick} disabled={loading || salvo}
      className="w-full py-4 rounded-xl font-bold text-sm transition-all active:scale-95"
      style={{
        backgroundColor: salvo ? C.verdeSuave : loading ? C.suave : C.verde,
        color: salvo ? C.verde : C.bg,
        fontFamily: 'Syne, sans-serif', letterSpacing: '0.05em',
      }}>
      {salvo ? 'Salvo!' : loading ? 'Processando...' : label}
    </button>
  )
}
