import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle, Check, Clock3, Copy, Gavel, Globe2, History, Pause, Play, RefreshCw,
  Search, ShieldCheck, SkipForward, Sparkles, Trophy, Users, Volume2, VolumeX,
} from 'lucide-react'
import { auctionRoomAPI, playerAPI } from '../services/api'
import type { AuctionPlayer, Player } from '../services/api'

// IPL 2027 Auction War Room — frontend auction floor.
// Private mode is simulated in this component. Public multiplayer requires the
// matching FastAPI + WebSocket room service to be implemented on the backend.

type Mode = 'private' | 'public'
type AuctionStatus = 'setup' | 'running' | 'paused' | 'completed'
type BidKind = 'user' | 'ai'

interface TeamInfo { code: string; name: string; color: string }
type AuctionPoolPlayer = AuctionPlayer & {
  set_no?: number | string
  auction_set?: string
  list_sr_no?: number | string
}
interface SquadPlayer extends Player {
  country?: string | null
  specialism?: string | null
  role?: string | null
  new_team?: string | null
  to_team?: string | null
}

/** Normalize both API response shapes without unsafe property access on arrays. */
function extractSquadPlayers(data: unknown): SquadPlayer[] {
  if (Array.isArray(data)) return data as SquadPlayer[]
  if (data && typeof data === 'object' && 'players' in data) {
    const players = (data as { players?: unknown }).players
    if (Array.isArray(players)) return players as SquadPlayer[]
  }
  return []
}
interface Purchase { player: AuctionPoolPlayer; price: number }
interface Bid { id: string; team: string; amount: number; kind: BidKind; time: string }
interface ActiveLot { player: AuctionPoolPlayer; currentBid: number; highestBidder: string | null; history: Bid[] }
interface Result { player: AuctionPoolPlayer; team: string | null; price: number; status: 'SOLD' | 'UNSOLD' }
interface AuctionState {
  status: AuctionStatus
  queue: AuctionPoolPlayer[]
  lotIndex: number
  active: ActiveLot | null
  purchases: Record<string, Purchase[]>
  results: Result[]
}

const TEAMS: TeamInfo[] = [
  { code: 'CSK', name: 'Chennai Super Kings', color: '#F9CD05' },
  { code: 'DC', name: 'Delhi Capitals', color: '#4B9CD3' },
  { code: 'GT', name: 'Gujarat Titans', color: '#AAB7CF' },
  { code: 'KKR', name: 'Kolkata Knight Riders', color: '#A78BFA' },
  { code: 'LSG', name: 'Lucknow Super Giants', color: '#60A5FA' },
  { code: 'MI', name: 'Mumbai Indians', color: '#60A5FA' },
  { code: 'PBKS', name: 'Punjab Kings', color: '#F87171' },
  { code: 'RR', name: 'Rajasthan Royals', color: '#F472B6' },
  { code: 'RCB', name: 'Royal Challengers Bengaluru', color: '#F87171' },
  { code: 'SRH', name: 'Sunrisers Hyderabad', color: '#FB923C' },
]

// Current published purse figures used elsewhere in this project.
// Replace these fallback values with the financial API when that endpoint is wired here.
const STARTING_PURSE: Record<string, number> = {
  CSK: 28.05, DC: 39.5, GT: 9.05, KKR: 41.65, LSG: 47.45,
  MI: 32.6, PBKS: 17.6, RR: 27.05, RCB: 14.15, SRH: 40.15,
}
function API_BASE_URL_FOR_WS(): string { return (window.location.protocol === 'https:' ? 'wss:' : 'ws:') + '//127.0.0.1:8000' }
const MAX_SQUAD = 25
const MAX_OVERSEAS = 8
const AUCTION_SECONDS = 5
const EMPTY_POOL: AuctionPoolPlayer[] = []
const EMPTY_SQUAD: Player[] = []
const INITIAL_STATE: AuctionState = { status: 'setup', queue: [], lotIndex: -1, active: null, purchases: {}, results: [] }

function priceOf(player: AuctionPoolPlayer): number {
  if (player.reserve_price_lakh != null) return Number(player.reserve_price_lakh) / 100
  if (player.reserve_price_crore != null) return Number(player.reserve_price_crore)
  return 0
}
function money(cr: number): string { return `₹${cr.toFixed(2)} Cr` }
function teamLabel(code: string): string { return TEAMS.find((t) => t.code === code)?.name ?? code }
function isOverseas(player: {
  country?: string | null
  status?: string | null
  player_category?: string | null
}): boolean {
  // First check the classification from the retained-player CSV/API.
  const category = [
    player.status,
    player.player_category,
  ]
    .filter(Boolean)
    .join(' ')
    .trim()
    .toLowerCase()

  if (category.includes('overseas')) {
    return true
  }

  // Fallback: identify overseas players using their country.
  const country = (player.country ?? '').trim().toLowerCase()

  return (
    country !== '' &&
    country !== 'india' &&
    country !== 'indian'
  )
}
function roleOf(player: { specialism?: string | null; player_type?: string | null; role?: string | null }): string {
  return player.specialism || player.player_type || player.role || 'Unspecified'
}
function nextIncrement(currentCr: number): number {
  const lakh = currentCr * 100
  if (lakh < 100) return 0.05
  if (lakh < 200) return 0.10
  if (lakh < 500) return 0.20
  return 0.25
}
function nextBidAmount(lot: ActiveLot): number {
  return lot.highestBidder ? Number((lot.currentBid + nextIncrement(lot.currentBid)).toFixed(2)) : priceOf(lot.player)
}
function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
function buildSetQueue(players: AuctionPoolPlayer[]): AuctionPoolPlayer[] {
  const groups = new Map<string, AuctionPoolPlayer[]>()
  players.forEach((player) => {
    const key = String(player.set_no ?? player.auction_set ?? 'Unclassified')
    groups.set(key, [...(groups.get(key) ?? []), player])
  })
  return [...groups.entries()]
    .sort((a, b) => {
      const an = Number(a[0]); const bn = Number(b[0])
      if (Number.isFinite(an) && Number.isFinite(bn)) return an - bn
      return a[0].localeCompare(b[0], undefined, { numeric: true })
    })
    .flatMap(([, group]) => shuffle(group))
}
function makeBid(team: string, amount: number, kind: BidKind): Bid {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, team, amount, kind, time: new Date().toLocaleTimeString() }
}

interface PublicParticipant { participant_id: string; display_name: string; team: string | null; connected: boolean; is_host: boolean }
interface PublicTeam { team: string; team_name: string; controller: string; is_human: boolean; purse_lakh: number; squad_count: number; overseas_count: number }
interface PublicRoomState {
  room_code: string; status: 'lobby' | 'running' | 'paused' | 'completed'; host_participant_id: string;
  participants: PublicParticipant[]; teams: PublicTeam[];
  active_lot: null | { player: AuctionPoolPlayer; base_price_lakh: number; current_bid_lakh: number; highest_bidder: string | null; highest_bidder_name: string | null; history: Array<{team:string; bidder:string; amount_lakh:number; amount_crore:number; timestamp:number}>; lot_status: string; seconds_remaining: number };
  auction_progress: { current: number; total: number }; results: Array<{player: AuctionPoolPlayer; status:string; team:string|null; price_lakh:number|null; price_crore:number|null}>;
  squads: Record<string, Array<{player_name:string; country:string; specialism:string; is_overseas:boolean}>>;
}
interface PublicSession { roomCode: string; participantId: string; token: string; isHost: boolean }

interface Props { theme?: string }
export default function AuctionWarRoom({ theme = 'dark' }: Props) {
  const dark = theme === 'dark'
  const [mode, setMode] = useState<Mode>('private')
  const [selectedTeam, setSelectedTeam] = useState('CSK')
  const [state, setState] = useState<AuctionState>(INITIAL_STATE)
  const [secondsLeft, setSecondsLeft] = useState(AUCTION_SECONDS)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [countryFilter, setCountryFilter] = useState('All')
  const [notice, setNotice] = useState('Choose a franchise and start the auction when ready.')
  const [error, setError] = useState('')
  const [showAllBids, setShowAllBids] = useState(false)
  const [resultFilter, setResultFilter] = useState<'ALL' | 'SOLD' | 'UNSOLD'>('ALL')
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [flashingTeam, setFlashingTeam] = useState<string | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const lastCountdownKeyRef = useRef('')
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const aiTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const [displayName, setDisplayName] = useState('Host')
  const [joinCode, setJoinCode] = useState('')
  const [publicSession, setPublicSession] = useState<PublicSession | null>(null)
  const [publicRoom, setPublicRoom] = useState<PublicRoomState | null>(null)
  const [publicSocketStatus, setPublicSocketStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected')
  const [roomCodeCopied, setRoomCodeCopied] = useState(false)
  const [publicBusy, setPublicBusy] = useState(false)
  const [lineupXI, setLineupXI] = useState<string[]>([])
  const [impactPlayers, setImpactPlayers] = useState<string[]>([])

  const retainedQuery = useQuery({ queryKey: ['auction-war-room-retained'], queryFn: () => playerAPI.getRetained(), staleTime: 60_000 })
  const tradedQuery = useQuery({ queryKey: ['auction-war-room-traded'], queryFn: () => playerAPI.getTraded(), staleTime: 60_000 })
  const poolQuery = useQuery({ queryKey: ['auction-war-room-pool'], queryFn: () => playerAPI.getAuctionPlayers({}), staleTime: 60_000 })

  const playCountdownTone = useCallback((frequency = 620): void => {
    const context = audioContextRef.current
    if (!context || context.state !== 'running') return
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, context.currentTime)
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 0.17)
  }, [])

  async function toggleAuctionSounds(): Promise<void> {
    if (soundEnabled) {
      setSoundEnabled(false)
      return
    }
    try {
      const context = audioContextRef.current ?? new window.AudioContext()
      audioContextRef.current = context
      await context.resume()
      setSoundEnabled(true)
      playCountdownTone(740)
    } catch {
      setError('Audio is unavailable in this browser. Check your sound settings and try again.')
    }
  }

  function getPublicErrorMessage(cause: unknown, fallback: string): string {
    if (typeof cause === 'string' && cause.trim()) return cause
    if (cause && typeof cause === 'object') {
      if ('response' in cause) {
        const response = cause.response
        if (response && typeof response === 'object' && 'data' in response) {
          const data = response.data
          if (data && typeof data === 'object' && 'detail' in data && typeof data.detail === 'string') {
            return data.detail
          }
        }
      }
      if ('message' in cause && typeof cause.message === 'string') return cause.message
    }
    return fallback
  }

  interface PublicCreateJoinResponse {
    room_code: string
    participant_id: string
    participant_token: string
    state: PublicRoomState
  }

  function applyPublicResponse(payload: unknown): void {
    if (!payload || typeof payload !== 'object') return
    const candidate = 'state' in payload ? payload.state : payload
    if (
      candidate && typeof candidate === 'object' &&
      'room_code' in candidate && typeof candidate.room_code === 'string'
    ) {
      setPublicRoom(candidate as PublicRoomState)
    }
  }
  async function createPublicRoom() {
    setPublicBusy(true); setError('')
    try {
      const response = await auctionRoomAPI.createRoom(displayName.trim() || 'Host') as PublicCreateJoinResponse
      setPublicSession({ roomCode: response.room_code, participantId: response.participant_id, token: response.participant_token, isHost: true })
      setPublicRoom(response.state)
      setNotice(`Room ${response.room_code} created. Select your franchise and share the code with friends.`)
    } catch (cause: unknown) { setError(getPublicErrorMessage(cause, 'Could not create room.')) }
    finally { setPublicBusy(false) }
  }
  async function joinPublicRoom() {
    setPublicBusy(true); setError('')
    try {
      const response = await auctionRoomAPI.joinRoom(joinCode.trim().toUpperCase(), displayName.trim() || 'Guest') as PublicCreateJoinResponse
      setPublicSession({ roomCode: response.room_code, participantId: response.participant_id, token: response.participant_token, isHost: false })
      setPublicRoom(response.state)
      setNotice(`Joined room ${response.room_code}. Choose an available franchise.`)
    } catch (cause: unknown) { setError(getPublicErrorMessage(cause, 'Could not join room.')) }
    finally { setPublicBusy(false) }
  }
  async function refreshPublicRoom() {
    if (!publicSession) return
    try {
      const response: unknown = await auctionRoomAPI.getRoom(publicSession.roomCode)
      applyPublicResponse(response)
    }
    catch (cause: unknown) { setError(getPublicErrorMessage(cause, 'Could not refresh room.')) }
  }
  async function choosePublicTeam(team: string) {
    if (!publicSession) return
    setPublicBusy(true); setError('')
    try { const response = await auctionRoomAPI.selectTeam(publicSession.roomCode, publicSession.token, team); applyPublicResponse(response); setNotice(`${team} selected for this participant.`) }
    catch (cause: unknown) { setError(getPublicErrorMessage(cause, 'Could not select franchise.')) }
    finally { setPublicBusy(false) }
  }
  async function publicAction(action: 'start' | 'pause' | 'resume' | 'bid') {
    if (!publicSession) return
    setPublicBusy(true); setError('')
    try {
      let response: unknown = null
      if (action === 'start') response = await auctionRoomAPI.start(publicSession.roomCode, publicSession.token)
      if (action === 'pause') response = await auctionRoomAPI.pause(publicSession.roomCode, publicSession.token)
      if (action === 'resume') response = await auctionRoomAPI.resume(publicSession.roomCode, publicSession.token)
      if (action === 'bid') response = await auctionRoomAPI.bid(publicSession.roomCode, publicSession.token)
      applyPublicResponse(response)
    } catch (cause: unknown) { setError(getPublicErrorMessage(cause, `Could not ${action} auction.`)) }
    finally { setPublicBusy(false) }
  }
  async function leavePublicRoom() {
    setPublicSession(null); setPublicRoom(null); setPublicSocketStatus('disconnected'); setLineupXI([]); setImpactPlayers([]); setError('')
  }
  async function savePublicLineup() {
    if (!publicSession) return
    setPublicBusy(true); setError('')
    try { await auctionRoomAPI.saveLineup(publicSession.roomCode, publicSession.token, lineupXI, impactPlayers); setNotice('Playing XI and Impact Players saved successfully.') }
    catch (cause: unknown) { setError(getPublicErrorMessage(cause, 'Could not save lineup.')) }
    finally { setPublicBusy(false) }
  }
  const publicRoomCode = publicSession?.roomCode
  const publicToken = publicSession?.token

  useEffect(() => {
    if (!publicRoomCode || !publicToken) return

    const wsBase = API_BASE_URL_FOR_WS()
    const socket = new WebSocket(
      `${wsBase}/api/auction-rooms/ws/${encodeURIComponent(publicRoomCode)}?token=${encodeURIComponent(publicToken)}`,
    )

    socket.onopen = () => {
      setPublicSocketStatus('connected')
      socket.send(JSON.stringify({ type: 'refresh' }))
    }

    socket.onmessage = (event: MessageEvent) => {
      try {
        const message: unknown = JSON.parse(String(event.data))
        if (typeof message !== 'object' || message === null || !('state' in message)) return
        const nextState = message.state
        if (
          typeof nextState === 'object' && nextState !== null &&
          'room_code' in nextState && typeof nextState.room_code === 'string'
        ) {
          setPublicRoom(nextState as PublicRoomState)
        }
      } catch {
        // Ignore malformed socket messages and keep the last valid room state.
      }
    }

    socket.onerror = () => setPublicSocketStatus('disconnected')
    socket.onclose = () => setPublicSocketStatus('disconnected')

    const poll = window.setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'refresh' }))
      }
    }, 4000)

    return () => {
      window.clearInterval(poll)
      socket.close()
    }
  }, [publicRoomCode, publicToken, setPublicSocketStatus, setPublicRoom])

  // Play one short beep for each remaining second in the five-second auction window.
  // Audio starts only after the user enables it, because browsers require a user gesture.
  useEffect(() => {
    if (!soundEnabled || mode !== 'private' || state.status !== 'running' || !state.active || secondsLeft < 1 || secondsLeft > AUCTION_SECONDS) return
    const key = `private:${state.lotIndex}:${state.active.player.player_name}:${state.active.history.length}:${secondsLeft}`
    if (lastCountdownKeyRef.current === key) return
    lastCountdownKeyRef.current = key
    playCountdownTone(520 + (AUCTION_SECONDS - secondsLeft) * 65)
  }, [soundEnabled, mode, state.status, state.active, state.lotIndex, secondsLeft, playCountdownTone])

  useEffect(() => {
    const lot = publicRoom?.active_lot
    if (!soundEnabled || mode !== 'public' || publicRoom?.status !== 'running' || !lot || lot.seconds_remaining < 1 || lot.seconds_remaining > AUCTION_SECONDS) return
    const key = `public:${publicRoom.room_code}:${lot.player.player_name}:${lot.history.length}:${lot.seconds_remaining}`
    if (lastCountdownKeyRef.current === key) return
    lastCountdownKeyRef.current = key
    playCountdownTone(520 + (AUCTION_SECONDS - lot.seconds_remaining) * 65)
  }, [soundEnabled, mode, publicRoom, playCountdownTone])

  const latestBidTeam = mode === 'public'
    ? publicRoom?.active_lot?.history[publicRoom.active_lot.history.length - 1]?.team ?? null
    : state.active?.history[state.active.history.length - 1]?.team ?? null
  const latestBidKey = mode === 'public'
    ? `${publicRoom?.room_code ?? ''}:${publicRoom?.active_lot?.player.player_name ?? ''}:${publicRoom?.active_lot?.history.length ?? 0}`
    : `${state.lotIndex}:${state.active?.player.player_name ?? ''}:${state.active?.history.length ?? 0}`

  useEffect(() => {
    if (!latestBidTeam || latestBidKey.endsWith(':0')) return

    if (flashTimeoutRef.current) window.clearTimeout(flashTimeoutRef.current)

    // Defer the state update until after the effect has completed.
    flashTimeoutRef.current = window.setTimeout(() => {
      setFlashingTeam(latestBidTeam)
      flashTimeoutRef.current = window.setTimeout(() => {
        setFlashingTeam(null)
        flashTimeoutRef.current = null
      }, 1600)
    }, 0)

    return () => {
      if (flashTimeoutRef.current) {
        window.clearTimeout(flashTimeoutRef.current)
        flashTimeoutRef.current = null
      }
    }
  }, [latestBidKey, latestBidTeam])

  useEffect(() => () => {
    if (flashTimeoutRef.current) window.clearTimeout(flashTimeoutRef.current)
    void audioContextRef.current?.close()
  }, [])

  const displayedSocketStatus = !publicRoomCode || !publicToken
    ? 'disconnected'
    : publicSocketStatus === 'disconnected'
      ? 'connecting'
      : publicSocketStatus

  async function copyRoomCode() {
    if (!publicRoom?.room_code) return
    try {
      await navigator.clipboard.writeText(publicRoom.room_code)
      setRoomCodeCopied(true)
      window.setTimeout(() => setRoomCodeCopied(false), 2000)
    } catch {
      setNotice('Could not copy automatically. Please select and copy the room code manually.')
    }
  }

  const pool: AuctionPoolPlayer[] = (poolQuery.data?.players ?? EMPTY_POOL) as AuctionPoolPlayer[]
  const retained = useMemo(() => extractSquadPlayers(retainedQuery.data), [retainedQuery.data])
  const traded = useMemo(() => extractSquadPlayers(tradedQuery.data), [tradedQuery.data])

  const baseSquads = useMemo(() => {
    const result: Record<string, SquadPlayer[]> = {}
    TEAMS.forEach((team) => {
      const rows = [
        ...retained.filter((p) => p.team?.toUpperCase() === team.code),
        ...traded.filter((p) => {
          const row = p as SquadPlayer & { new_team?: string; to_team?: string }
          return (row.new_team || row.to_team || row.team)?.toUpperCase() === team.code
        }),
      ]
      const seen = new Set<string>()
      result[team.code] = rows.filter((p) => {
        const key = (p.player_name ?? '').trim().toLowerCase()
        if (!key || seen.has(key)) return false
        seen.add(key); return true
      })
    })
    return result
  }, [retained, traded])

  const allSoldNames = useMemo(() => new Set(state.results.map((r) => r.player.player_name.toLowerCase())), [state.results])
  const currentLot = state.active
  const currentSet = currentLot ? String(currentLot.player.auction_set ?? `Set ${currentLot.player.set_no ?? '-'}`) : ''
  const selectedPurchases = state.purchases[selectedTeam] ?? []
  const selectedBase = baseSquads[selectedTeam] ?? EMPTY_SQUAD
  const selectedSquadSize = selectedBase.length + selectedPurchases.length
  const selectedOverseas = selectedBase.filter(isOverseas).length + selectedPurchases.filter((p) => isOverseas(p.player)).length
  const selectedPurse = Math.max(0, STARTING_PURSE[selectedTeam] - selectedPurchases.reduce((sum, p) => sum + p.price, 0))

  const availablePlayers = useMemo(() => pool.filter((p) => {
    if (allSoldNames.has(p.player_name.toLowerCase())) return false
    if (currentLot?.player.player_name === p.player_name) return false
    const q = search.trim().toLowerCase()
    const roleMatch = roleFilter === 'All' || roleOf(p).toLowerCase().includes(roleFilter.toLowerCase())
    const countryMatch = countryFilter === 'All' || (countryFilter === 'Overseas' ? isOverseas(p) : !isOverseas(p))
    return p.player_name.toLowerCase().includes(q) && roleMatch && countryMatch
  }), [pool, allSoldNames, currentLot, search, roleFilter, countryFilter])
  const roleOptions = useMemo(() => ['All', ...Array.from(new Set(pool.map(roleOf))).sort()], [pool])
  const totalPurchases = Object.values(state.purchases).reduce((sum, rows) => sum + rows.length, 0)

  function squadDetails(code: string) {
    const base = baseSquads[code] ?? []
    const bought = state.purchases[code] ?? []
    return {
      size: base.length + bought.length,
      overseas: base.filter(isOverseas).length + bought.filter((p) => isOverseas(p.player)).length,
      purse: Math.max(0, STARTING_PURSE[code] - bought.reduce((sum, p) => sum + p.price, 0)),
      roles: [...base.map(roleOf), ...bought.map((p) => roleOf(p.player))],
    }
  }
  function canTeamBid(code: string, player: AuctionPoolPlayer, amount: number): boolean {
    const d = squadDetails(code)
    return d.size < MAX_SQUAD && amount <= d.purse && (!isOverseas(player) || d.overseas < MAX_OVERSEAS)
  }
  function teamInterest(code: string, player: AuctionPoolPlayer): number {
    const d = squadDetails(code)
    const role = roleOf(player).toLowerCase()
    const sameRole = d.roles.filter((r) => r.toLowerCase() === role).length
    const need = role.includes('keeper') || role.includes('wicket') ? Math.max(0, 5 - sameRole * 3) : Math.max(0, 6 - sameRole)
    const experience = Math.min(3, Number(player.ipl_matches ?? 0) / 35)
    const purseRatio = STARTING_PURSE[code] > 0 ? d.purse / STARTING_PURSE[code] : 0
    const overseasPressure = isOverseas(player) ? d.overseas / MAX_OVERSEAS : 0
    return need + experience + purseRatio * 3 - overseasPressure * 3
  }

  function clearAiTimer() {
    if (aiTimeout.current) clearTimeout(aiTimeout.current)
    aiTimeout.current = null
  }
  function finishLot() {
    clearAiTimer()
    const snapshot = stateRef.current
    const lot = snapshot.active
    if (!lot) return
    const result: Result = lot.highestBidder
      ? { player: lot.player, team: lot.highestBidder, price: lot.currentBid, status: 'SOLD' }
      : { player: lot.player, team: null, price: priceOf(lot.player), status: 'UNSOLD' }
    setState((prev) => {
      if (!prev.active) return prev
      const updatedPurchases = result.team
        ? { ...prev.purchases, [result.team]: [...(prev.purchases[result.team] ?? []), { player: result.player, price: result.price }] }
        : prev.purchases
      return { ...prev, purchases: updatedPurchases, results: [...prev.results, result], active: null }
    })
    setSecondsLeft(AUCTION_SECONDS)
    setNotice(result.status === 'SOLD' ? `${result.player.player_name} SOLD to ${result.team} for ${money(result.price)}.` : `${result.player.player_name} is UNSOLD.`)
    if (snapshot.lotIndex >= snapshot.queue.length - 1) {
      setState((prev) => ({ ...prev, status: 'completed' }))
    } else {
      window.setTimeout(() => openLot(snapshot.queue, snapshot.lotIndex + 1), 450)
    }
  }

  function scheduleAiBidding(delay = 900) {
    if (mode !== 'private') return
    if (aiTimeout.current) clearTimeout(aiTimeout.current)
    aiTimeout.current = setTimeout(() => {
      const snapshot = stateRef.current
      const lot = snapshot.active
      if (!lot || snapshot.status !== 'running') { return }
      const amount = nextBidAmount(lot)
      const candidates = TEAMS.filter((t) => t.code !== selectedTeam && t.code !== lot.highestBidder)
        .filter((t) => canTeamBid(t.code, lot.player, amount))
        .map((t) => ({ code: t.code, interest: teamInterest(t.code, lot.player) }))
        .filter((t) => t.interest >= 3.0)
        .sort((a, b) => b.interest - a.interest)
      if (!candidates.length || Math.random() > Math.min(0.88, 0.35 + candidates[0].interest * 0.055)) {
        return
      }
      // An AI franchise can bid repeatedly while the player remains strategically valuable
      // and the next increment remains within its purse and squad constraints.
      const bidder = candidates[Math.floor(Math.random() * Math.min(3, candidates.length))]
      const bid = makeBid(bidder.code, amount, 'ai')
      setState((prev) => prev.active ? { ...prev, active: { ...prev.active, currentBid: amount, highestBidder: bidder.code, history: [...prev.active.history, bid] } } : prev)
      setSecondsLeft(AUCTION_SECONDS)
      setNotice(`${bidder.code} aggressively bids ${money(amount)} for ${lot.player.player_name}.`)
      // Sometimes continue the bidding contest; the next bidder is re-evaluated against purse.
      if (Math.random() < 0.62) scheduleAiBidding(650 + Math.floor(Math.random() * 900))
    }, delay)
  }

  function startAuction() {
    if (!pool.length) { setError('Auction pool is still loading or no players were returned by the API.'); return }
    if (!baseSquads[selectedTeam]) { setError('Team squad data is not ready yet.'); return }
    clearAiTimer()
    const queue = buildSetQueue(pool)
    setState({ status: 'running', queue, lotIndex: 0, active: null, purchases: {}, results: [] })
    setError('')
    setNotice(`Auction started. ${queue.length} players arranged by auction set; order is shuffled within each set.`)
    openLot(queue, 0)
  }
  function openLot(queue: AuctionPoolPlayer[], index: number) {
    const player = queue[index]
    if (!player) { setState((prev) => ({ ...prev, status: 'completed', active: null })); return }
    setState((prev) => ({ ...prev, status: 'running', queue, lotIndex: index, active: { player, currentBid: priceOf(player), highestBidder: null, history: [] } }))
    setSecondsLeft(AUCTION_SECONDS)
    setNotice(`Now open: ${player.player_name} at base price ${money(priceOf(player))}.`)
    // AI can open bidding too; it does not wait for the human to bid first.
    scheduleAiBidding(1100 + Math.floor(Math.random() * 900))
  }
  function userBid() {
    const lot = stateRef.current.active
    if (!lot || stateRef.current.status !== 'running') return
    const amount = nextBidAmount(lot)
    if (!canTeamBid(selectedTeam, lot.player, amount)) {
      setError(amount > selectedPurse ? `Insufficient purse. Your next bid would be ${money(amount)}.` : 'Squad size or overseas-player limit reached.'); return
    }
    const bid = makeBid(selectedTeam, amount, 'user')
    setState((prev) => prev.active ? { ...prev, active: { ...prev.active, currentBid: amount, highestBidder: selectedTeam, history: [...prev.active.history, bid] } } : prev)
    setSecondsLeft(AUCTION_SECONDS)
    setError('')
    setNotice(`Your bid of ${money(amount)} is leading. The five-second timer has reset.`)
    scheduleAiBidding(700 + Math.floor(Math.random() * 900))
  }
  function skipPlayer() {
    if (!stateRef.current.active) return
    finishLot()
  }
  function pauseAuction() {
    clearAiTimer()
    setState((prev) => ({ ...prev, status: 'paused' }))
    setNotice('Auction paused. The countdown is stopped until you resume.')
  }
  function resumeAuction() {
    setState((prev) => ({ ...prev, status: 'running' }))
    setNotice('Auction resumed.')
    if (state.active) scheduleAiBidding(1000)
  }
  function restartAuction() {
    clearAiTimer()
    setState(INITIAL_STATE)
    setSecondsLeft(AUCTION_SECONDS)
    setNotice('Auction reset. Start again to reshuffle players within each set.')
    setError('')
  }

  // Keep one countdown interval running for the entire auction. New lots and
  // valid bids reset secondsLeft to AUCTION_SECONDS in their respective handlers;
  // they should not recreate the interval.
  // Public mode must move this timer to the backend so all clients share one deadline.
  useEffect(() => {
    if (state.status !== 'running') return
    const timer = window.setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [state.status])
  useEffect(() => {
    if (state.status === 'running' && state.active && secondsLeft <= 0) finishLot()
    // finishLot uses the current state snapshot held in stateRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, state.status, state.active])
  useEffect(() => () => clearAiTimer(), [])

  const isLoading = retainedQuery.isLoading || tradedQuery.isLoading || poolQuery.isLoading
  const hasError = retainedQuery.isError || tradedQuery.isError || poolQuery.isError
  const card = dark ? 'border-slate-800 bg-[#111c2e]' : 'border-slate-200 bg-white'
  const soft = dark ? 'bg-[#0b1526]' : 'bg-slate-50'
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  const input = dark ? 'border-slate-700 bg-[#0b1526] text-slate-100' : 'border-slate-200 bg-white text-slate-900'
  const leadingColor = currentLot?.highestBidder ? TEAMS.find((t) => t.code === currentLot.highestBidder)?.color : undefined
  const nextAmount = currentLot ? nextBidAmount(currentLot) : 0
  const currentSetNumber = currentLot?.player.set_no ?? '-'
  const completedSets = state.queue.slice(0, Math.max(0, state.lotIndex)).reduce((set, p) => set.add(String(p.set_no ?? p.auction_set ?? 'Unclassified')), new Set<string>()).size

  return (
    <div className={`min-h-screen space-y-5 p-4 md:p-6 ${dark ? 'bg-[#0b1220] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-400"><Gavel className="h-4 w-4" /> IPL 2027 • Official auction pool</div>
          <h1 className="text-2xl font-bold md:text-3xl">Auction War Room</h1>
          <p className={`mt-1 max-w-3xl text-sm ${muted}`}>Auction sets run in sequence, players are shuffled inside each set, and every lot opens at its CSV reserve price.</p>
        </div>
        <div className="flex gap-2 rounded-xl border border-slate-700/50 p-1">
          <button onClick={() => setMode('private')} className={`rounded-lg px-4 py-2 text-sm font-semibold ${mode === 'private' ? 'bg-blue-600 text-white' : muted}`}>Private Auction</button>
          <button onClick={() => setMode('public')} className={`rounded-lg px-4 py-2 text-sm font-semibold ${mode === 'public' ? 'bg-blue-600 text-white' : muted}`}>Public Auction</button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-semibold ${muted}`}>Auction sounds</span>
          <button
            type="button"
            onClick={() => { void toggleAuctionSounds() }}
            title={soundEnabled ? 'Turn auction countdown sound off' : 'Turn auction countdown sound on'}
            aria-label={soundEnabled ? 'Turn auction countdown sound off' : 'Turn auction countdown sound on'}
            aria-pressed={soundEnabled}
            className={`rounded-lg border p-2 transition-colors ${soundEnabled ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : `border-slate-600 ${muted}`}`}
          >
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
        </div>

      </div>
      <style>{`@keyframes auctionFloorTeamFlash { 0%,100% { opacity: 1; } 50% { opacity: .22; } } .auction-floor-team-flash { animation: auctionFloorTeamFlash .38s ease-in-out 3; } @media (prefers-reduced-motion: reduce) { .auction-floor-team-flash { animation: none; } }`}</style>

      {mode === 'public' ? (
        <div className="space-y-4">
          {(error || hasError) && <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"><AlertCircle className="h-4 w-4 shrink-0" />{error || 'Could not load auction data.'}</div>}
          {notice && <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300">{notice}</div>}
          {!publicSession ? (
            <section className={`rounded-2xl border p-5 ${card}`}>
              <div className="flex items-center gap-3"><Globe2 className="h-6 w-6 text-blue-400"/><div><h2 className="text-lg font-bold">Public Auction Lobby</h2><p className={`text-sm ${muted}`}>Create a room or join a friend's room using its six-character code.</p></div></div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className={`rounded-xl p-4 ${soft}`}><h3 className="font-semibold">Your display name</h3><input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={32} placeholder="Enter your name" className={`mt-3 w-full rounded-lg border p-2 text-sm ${input}`}/><button onClick={createPublicRoom} disabled={publicBusy || !displayName.trim()} className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{publicBusy ? 'Please wait…' : 'Create New Room'}</button></div>
                <div className={`rounded-xl p-4 ${soft}`}><h3 className="font-semibold">Join existing room</h3><input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase().slice(0,6))} maxLength={6} placeholder="6-character room code" className={`mt-3 w-full rounded-lg border p-2 text-sm uppercase tracking-widest ${input}`}/><button onClick={joinPublicRoom} disabled={publicBusy || joinCode.trim().length !== 6 || !displayName.trim()} className="mt-3 w-full rounded-lg border border-blue-500 px-4 py-2.5 text-sm font-bold text-blue-400 disabled:opacity-50">Join Room</button></div>
              </div>
              <p className={`mt-4 text-xs ${muted}`}>Up to 10 participants. Each participant controls one unique franchise; all unclaimed franchises are controlled by AI.</p>
            </section>
          ) : publicRoom ? (
            <>
              <section className={`rounded-2xl border p-4 ${card}`}>
                <div className="flex flex-wrap items-center justify-between gap-3"><div><p className={`text-xs uppercase tracking-wider ${muted}`}>Room code</p><div className="flex flex-wrap items-center gap-3"><h2 className="text-3xl font-black tracking-[0.2em] text-blue-400">{publicRoom.room_code}</h2><button type="button" onClick={copyRoomCode} className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/20">{roomCodeCopied ? <><Check className="h-3.5 w-3.5"/>Copied!</> : <><Copy className="h-3.5 w-3.5"/>Copy code</>}</button></div><p className={`mt-1 text-xs ${muted}`}>Share this code with friends. Connection: <span className={displayedSocketStatus==='connected'?'text-emerald-400':'text-amber-400'}>{displayedSocketStatus}</span></p></div><div className="flex flex-wrap gap-2"><button onClick={refreshPublicRoom} className="rounded-lg border border-slate-600 px-3 py-2 text-sm"><RefreshCw className="mr-1 inline h-4 w-4"/>Refresh</button><button onClick={leavePublicRoom} className="rounded-lg border border-slate-600 px-3 py-2 text-sm">Leave room</button></div></div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{publicRoom.participants.map(p=><div key={p.participant_id} className={`rounded-lg p-3 ${soft}`}><p className="text-sm font-semibold">{p.display_name}{p.is_host?' (Host)':''}</p><p className={`mt-1 text-xs ${muted}`}>{p.team || 'Choosing franchise'} • {p.connected?'Online':'Connecting'}</p></div>)}</div>
              </section>
              <section className={`rounded-2xl border p-4 ${card}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Choose your franchise</h2><p className={`text-xs ${muted}`}>A franchise can only be selected by one participant.</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${publicRoom.status==='running'?'bg-emerald-500/10 text-emerald-400':'bg-blue-500/10 text-blue-400'}`}>{publicRoom.status.toUpperCase()}</span></div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{publicRoom.teams.map(t=><button key={t.team} onClick={()=>choosePublicTeam(t.team)} disabled={publicBusy || publicRoom.status!=='lobby' || (t.is_human && !publicRoom.participants.some(p=>p.team===t.team && p.participant_id===publicSession.participantId))} className={`rounded-xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-60 ${publicRoom.participants.some(p=>p.team===t.team && p.participant_id===publicSession.participantId)?'border-blue-500 bg-blue-500/10':'border-slate-700/60'}`}><p className="font-bold" style={{color:TEAMS.find(x=>x.code===t.team)?.color}}>{t.team}</p><p className={`mt-1 text-xs ${muted}`}>{t.controller}</p><p className={`text-[10px] ${muted}`}>{t.squad_count}/25 players • ₹{(t.purse_lakh/100).toFixed(2)} Cr</p></button>)}</div>
                <div className="mt-4 flex flex-wrap gap-2">{publicSession.isHost && publicRoom.status==='lobby' && <button onClick={()=>publicAction('start')} disabled={publicBusy || !publicRoom.participants.some(p=>p.participant_id===publicSession.participantId && !!p.team)} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Play className="mr-1 inline h-4 w-4"/>Start Auction</button>}{publicSession.isHost && publicRoom.status==='running' && <button onClick={()=>publicAction('pause')} disabled={publicBusy} className="rounded-lg border border-amber-500 px-4 py-2.5 text-sm text-amber-400"><Pause className="mr-1 inline h-4 w-4"/>Pause</button>}{publicSession.isHost && publicRoom.status==='paused' && <button onClick={()=>publicAction('resume')} disabled={publicBusy} className="rounded-lg border border-emerald-500 px-4 py-2.5 text-sm text-emerald-400"><Play className="mr-1 inline h-4 w-4"/>Resume</button>}<span className={`self-center text-xs ${muted}`}>Progress: {publicRoom.auction_progress.current} / {publicRoom.auction_progress.total}</span></div>
              </section>
              {publicRoom.active_lot && <section className={`relative overflow-hidden rounded-2xl border p-5 ${card}`}>
                {flashingTeam && <div key={`public-${flashingTeam}-${latestBidKey}`} className="auction-floor-team-flash mb-4 flex min-h-16 items-center justify-center rounded-xl px-4 py-3 text-center text-xl font-black tracking-widest" style={{ backgroundColor: TEAMS.find((team) => team.code === flashingTeam)?.color ?? '#64748b', color: '#101827' }}><Gavel className="mr-3 h-6 w-6" />{flashingTeam} BIDS!</div>}
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className={`text-xs font-bold uppercase tracking-wider text-blue-400`}>Live auction • {publicRoom.active_lot.player.auction_set || `Set ${publicRoom.active_lot.player.set_no ?? ''}`}</p><h2 className="mt-2 text-2xl font-bold">{publicRoom.active_lot.player.player_name}</h2><p className={`mt-1 text-sm ${muted}`}>{publicRoom.active_lot.player.country} • {publicRoom.active_lot.player.specialism}</p></div><div className="rounded-xl bg-blue-500/10 px-4 py-3 text-center text-blue-400"><Clock3 className="mx-auto h-5 w-5"/><p className="text-3xl font-black tabular-nums">{publicRoom.active_lot.seconds_remaining}</p><p className="text-xs">seconds</p></div></div><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className={`rounded-xl p-4 ${soft}`}><p className={`text-xs ${muted}`}>Base price</p><p className="text-xl font-bold">₹{(publicRoom.active_lot.base_price_lakh/100).toFixed(2)} Cr</p></div><div className={`rounded-xl p-4 ${soft}`}><p className={`text-xs ${muted}`}>Current bid</p><p className="text-xl font-bold">₹{(publicRoom.active_lot.current_bid_lakh/100).toFixed(2)} Cr</p></div><div className={`rounded-xl p-4 ${soft}`}><p className={`text-xs ${muted}`}>Leading franchise</p><p className="text-xl font-bold">{publicRoom.active_lot.highest_bidder || 'No bids yet'}</p><p className={`text-xs ${muted}`}>{publicRoom.active_lot.highest_bidder_name || 'Waiting for first bid'}</p></div></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className={`text-xs ${muted}`}>Your franchise: {publicRoom.participants.find(p=>p.participant_id===publicSession.participantId)?.team || 'Not selected'}. The server controls the bid deadline.</p><button onClick={()=>publicAction('bid')} disabled={publicBusy || publicRoom.status!=='running' || !publicRoom.participants.find(p=>p.participant_id===publicSession.participantId)?.team || publicRoom.active_lot.highest_bidder===publicRoom.participants.find(p=>p.participant_id===publicSession.participantId)?.team} className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-40"><Gavel className="mr-2 inline h-4 w-4"/>Place next valid bid</button></div><div className="mt-4"><h3 className="mb-2 text-sm font-semibold">Bid history</h3>{publicRoom.active_lot.history.length ? <div className="max-h-48 space-y-2 overflow-y-auto">{[...publicRoom.active_lot.history].reverse().map((b,i)=><div key={`${b.timestamp}-${i}`} className={`flex justify-between rounded-lg p-2 ${soft}`}><span className="text-sm">{b.team} • {b.bidder}</span><strong>₹{b.amount_crore.toFixed(2)} Cr</strong></div>)}</div>:<p className={`text-xs ${muted}`}>No bids placed yet.</p>}</div></section>}
              <section className={`rounded-2xl border p-4 ${card}`}><h2 className="mb-3 font-semibold">Franchise board</h2><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{publicRoom.teams.map(t=><div key={t.team} className={`rounded-lg p-3 ${soft}`}><p className="font-bold" style={{color:TEAMS.find(x=>x.code===t.team)?.color}}>{t.team}</p><p className="mt-1 text-sm font-semibold">₹{(t.purse_lakh/100).toFixed(2)} Cr</p><p className={`text-xs ${muted}`}>{t.squad_count}/25 squad • {t.overseas_count}/8 overseas</p></div>)}</div></section>
              {publicRoom.status==='completed' && <section className={`rounded-2xl border p-4 ${card}`}><h2 className="font-semibold">Select your Playing XI and Impact Players</h2><p className={`mt-1 text-xs ${muted}`}>Choose 11 players and 5 different Impact Players from your completed squad. The backend validates overseas limits.</p>{(()=>{const myTeam=publicRoom.participants.find(p=>p.participant_id===publicSession.participantId)?.team; const squad=myTeam?publicRoom.squads[myTeam]||[]:[]; return <><div className="mt-3 grid gap-4 md:grid-cols-2"><div><h3 className="mb-2 text-sm font-semibold">Playing XI ({lineupXI.length}/11)</h3><div className="max-h-64 space-y-1 overflow-y-auto">{squad.map(p=><label key={p.player_name} className={`flex items-center gap-2 rounded p-2 text-sm ${soft}`}><input type="checkbox" checked={lineupXI.includes(p.player_name)} disabled={(!lineupXI.includes(p.player_name)&&lineupXI.length>=11)||impactPlayers.includes(p.player_name)} onChange={e=>setLineupXI(old=>e.target.checked?[...old,p.player_name]:old.filter(n=>n!==p.player_name))}/>{p.player_name}<span className={`ml-auto text-xs ${muted}`}>{p.is_overseas?'Overseas':'Indian'}</span></label>)}</div></div><div><h3 className="mb-2 text-sm font-semibold">Impact Players ({impactPlayers.length}/5)</h3><div className="max-h-64 space-y-1 overflow-y-auto">{squad.map(p=><label key={p.player_name} className={`flex items-center gap-2 rounded p-2 text-sm ${soft}`}><input type="checkbox" checked={impactPlayers.includes(p.player_name)} disabled={(!impactPlayers.includes(p.player_name)&&impactPlayers.length>=5)||lineupXI.includes(p.player_name)} onChange={e=>setImpactPlayers(old=>e.target.checked?[...old,p.player_name]:old.filter(n=>n!==p.player_name))}/>{p.player_name}<span className={`ml-auto text-xs ${muted}`}>{p.is_overseas?'Overseas':'Indian'}</span></label>)}</div></div></div><button onClick={savePublicLineup} disabled={publicBusy||lineupXI.length!==11||impactPlayers.length!==5} className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Save Playing XI & Impact Players</button></>})()}</section>}
              {publicRoom.results.length > 0 && <section className={`rounded-2xl border p-4 ${card}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Auction results ({publicRoom.results.length})</h2><div className="flex gap-1 rounded-lg border border-slate-700/60 p-1">{(['ALL', 'SOLD', 'UNSOLD'] as const).map((filter) => <button key={filter} onClick={() => setResultFilter(filter)} className={`rounded-md px-3 py-1.5 text-xs font-bold ${resultFilter === filter ? filter === 'SOLD' ? 'bg-emerald-500/15 text-emerald-400' : filter === 'UNSOLD' ? 'bg-red-500/15 text-red-400' : 'bg-blue-500/15 text-blue-400' : muted}`}>{filter === 'ALL' ? 'All' : filter}</button>)}</div></div>
                <div className="max-h-72 space-y-2 overflow-y-auto">{[...publicRoom.results].filter((r) => resultFilter === 'ALL' || String(r.status).toUpperCase() === resultFilter).reverse().slice(0,50).map((r,i) => { const sold = String(r.status).toUpperCase() === 'SOLD'; return <div key={`${r.player.player_name}-${i}`} className={`flex items-center justify-between rounded-lg border p-3 ${soft} ${sold ? 'border-emerald-500/25' : 'border-red-500/25'}`}><div><p className="text-sm font-semibold">{r.player.player_name}</p><p className={`text-xs font-bold ${sold ? 'text-emerald-400' : 'text-red-400'}`}>{sold ? `SOLD • ${r.team ?? ''}` : 'UNSOLD'}</p></div><strong className={sold ? 'text-emerald-400' : 'text-red-400'}>{sold ? `₹${(Number(r.price_crore)||0).toFixed(2)} Cr` : '—'}</strong></div>})}</div>
              </section>}
            </>
          ) : null}
        </div>
      ) : (
        <>
          <section className={`grid gap-4 rounded-2xl border p-4 lg:grid-cols-[1fr_auto] ${card}`}>
            <div><div className="mb-2 flex items-center gap-2"><Users className="h-4 w-4 text-blue-400" /><h2 className="font-semibold">Choose your franchise</h2></div><div className="flex flex-wrap gap-2">{TEAMS.map((team) => <button key={team.code} onClick={() => state.status === 'setup' || state.status === 'completed' ? setSelectedTeam(team.code) : setError('Pause and restart the auction before changing your franchise.')} className={`rounded-lg border px-3 py-2 text-sm font-bold ${selectedTeam === team.code ? 'border-blue-500 bg-blue-500/10' : 'border-slate-700/60'}`} style={{ color: team.color }}>{team.code}</button>)}</div><p className={`mt-2 text-xs ${muted}`}>{teamLabel(selectedTeam)} • {selectedSquadSize}/25 squad • {selectedOverseas}/8 overseas • {money(selectedPurse)} purse remaining</p></div>
            <div className="flex flex-wrap items-end gap-2"><button onClick={startAuction} disabled={isLoading || !pool.length || state.status === 'running' || state.status === 'paused'} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Play className="mr-1 inline h-4 w-4" /> Start / New auction</button>{state.status === 'running' && <button onClick={pauseAuction} className="rounded-lg border border-slate-600 px-3 py-2.5 text-sm"><Pause className="mr-1 inline h-4 w-4" /> Pause</button>}{state.status === 'paused' && <button onClick={resumeAuction} className="rounded-lg border border-emerald-600 px-3 py-2.5 text-sm text-emerald-400"><Play className="mr-1 inline h-4 w-4" /> Resume</button>}<button onClick={restartAuction} className="rounded-lg border border-slate-600 px-3 py-2.5 text-sm"><RefreshCw className="mr-1 inline h-4 w-4" /> Reset</button></div>
          </section>

          {(error || hasError) && <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"><AlertCircle className="h-4 w-4 shrink-0" />{error || 'Could not load auction data. Check that the FastAPI backend is running.'}</div>}
          {notice && <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300">{notice}</div>}
          {isLoading && <div className={`rounded-xl border p-4 text-sm ${card} ${muted}`}>Loading retained squads and the IPL 2027 auction CSV…</div>}

          <section className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
            <div className={`rounded-2xl border p-4 md:p-5 ${card}`}>
              {flashingTeam && <div key={`private-${flashingTeam}-${latestBidKey}`} className="auction-floor-team-flash mb-4 flex min-h-16 items-center justify-center rounded-xl px-4 py-3 text-center text-xl font-black tracking-widest" style={{ backgroundColor: TEAMS.find((team) => team.code === flashingTeam)?.color ?? '#64748b', color: '#101827' }}><Gavel className="mr-3 h-6 w-6" />{flashingTeam} BIDS!</div>}
              <div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Live auction floor</h2><p className={`text-xs ${muted}`}>Set {currentSetNumber} • {currentSet || 'Waiting for auction'}</p></div><div className={`flex items-center gap-2 rounded-xl px-3 py-2 ${secondsLeft <= 2 && currentLot ? 'bg-red-500/15 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}><Clock3 className="h-4 w-4" /><span className="text-2xl font-black tabular-nums">{currentLot && state.status === 'running' ? secondsLeft : '—'}</span><span className="text-xs">sec</span></div></div>
              {currentLot ? <>
                <div className={`rounded-2xl p-5 ${soft}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="rounded-full bg-blue-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-400">LOT {state.lotIndex + 1} / {state.queue.length}</span><h3 className="mt-3 text-2xl font-bold">{currentLot.player.player_name}</h3><p className={`mt-1 text-sm ${muted}`}>{currentLot.player.country || 'Country unavailable'} • {roleOf(currentLot.player)} • {isOverseas(currentLot.player) ? 'Overseas' : 'Indian'}</p></div><div className="text-right"><p className={`text-xs ${muted}`}>Base price (CSV)</p><p className="text-lg font-bold">{money(priceOf(currentLot.player))}</p></div></div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-700/40 p-4"><p className={`text-xs ${muted}`}>Current highest bid</p><p className="mt-1 text-3xl font-black">{money(currentLot.currentBid)}</p></div><div className="rounded-xl border border-slate-700/40 p-4"><p className={`text-xs ${muted}`}>Leading franchise</p><p className="mt-1 text-xl font-bold" style={{ color: leadingColor }}>{currentLot.highestBidder ? currentLot.highestBidder : 'No bids yet'}</p></div></div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div><p className={`text-xs ${muted}`}>Your next valid bid</p><p className="text-xl font-bold text-emerald-400">{money(nextAmount)}</p><p className={`text-[11px] ${muted}`}>Increment: {money(currentLot.highestBidder ? nextIncrement(currentLot.currentBid) : 0)}</p></div><div className="flex flex-wrap gap-2"><button onClick={userBid} disabled={state.status !== 'running' || !canTeamBid(selectedTeam, currentLot.player, nextAmount) || currentLot.highestBidder === selectedTeam} className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><Gavel className="mr-2 inline h-4 w-4" />Bid {money(nextAmount)}</button><button onClick={skipPlayer} disabled={state.status !== 'running'} className="rounded-xl border border-slate-600 px-4 py-3 text-sm font-semibold disabled:opacity-40"><SkipForward className="mr-1 inline h-4 w-4" />Skip / close</button></div></div>
                  {currentLot.highestBidder === selectedTeam && <p className="mt-3 text-xs text-emerald-400"><Trophy className="mr-1 inline h-4 w-4" />Your franchise is currently leading. Other teams may still outbid you.</p>}
                  {state.status === 'paused' && <p className="mt-3 text-sm font-semibold text-amber-400">Auction paused — timer stopped.</p>}
                </div>
                <div className="mt-4"><div className="mb-2 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-semibold"><History className="h-4 w-4" />Bid history</h3><span className={`text-xs ${muted}`}>{currentLot.history.length} bids</span></div>{currentLot.history.length ? <div className="max-h-56 space-y-2 overflow-y-auto">{(showAllBids ? [...currentLot.history].reverse() : [...currentLot.history].slice(-6).reverse()).map((bid) => <div key={bid.id} className={`flex items-center justify-between rounded-lg px-3 py-2 ${soft}`}><span className="text-xs font-semibold" style={{ color: TEAMS.find((t) => t.code === bid.team)?.color }}>{bid.team} <span className={muted}>• {bid.kind === 'user' ? 'You' : 'AI'}</span></span><span className="text-sm font-bold">{money(bid.amount)}</span></div>)}</div> : <p className={`rounded-lg p-3 text-xs ${soft} ${muted}`}>No bids yet. AI franchises may open the bidding during the five-second window.</p>}{currentLot.history.length > 6 && <button onClick={() => setShowAllBids((v) => !v)} className="mt-2 text-xs text-blue-400">{showAllBids ? 'Show recent bids' : 'Show all bids'}</button>}</div>
              </> : <div className={`flex min-h-82.5 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center ${soft}`}><Gavel className="h-10 w-10 text-blue-400" /><h3 className="mt-3 font-semibold">{state.status === 'completed' ? 'Auction completed' : 'Auction floor is ready'}</h3><p className={`mt-2 max-w-sm text-sm ${muted}`}>{state.status === 'completed' ? 'All players in the auction pool have been processed.' : 'Start a new auction. The first auction set will begin, and players inside each set will be shuffled.'}</p></div>}
            </div>

            <div className={`rounded-2xl border p-4 ${card}`}><div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Auction pool</h2><p className={`text-xs ${muted}`}>{availablePlayers.length} unsold / available players</p></div><ShieldCheck className="h-5 w-5 text-blue-400" /></div><div className="space-y-2"><div className="relative"><Search className={`absolute left-3 top-2.5 h-4 w-4 ${muted}`} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search player…" className={`w-full rounded-lg border py-2 pl-9 pr-3 text-sm ${input}`} /></div><div className="grid grid-cols-2 gap-2"><select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={`rounded-lg border p-2 text-xs ${input}`}>{roleOptions.map((r) => <option key={r}>{r}</option>)}</select><select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className={`rounded-lg border p-2 text-xs ${input}`}><option>All</option><option>Indian</option><option>Overseas</option></select></div></div><div className="mt-3 max-h-107.5 space-y-2 overflow-y-auto">{availablePlayers.slice(0, 100).map((player) => <div key={`${player.player_name}-${player.list_sr_no ?? ''}`} className={`flex items-center justify-between gap-2 rounded-lg p-3 ${soft}`}><div className="min-w-0"><p className="truncate text-sm font-semibold">{player.player_name}</p><p className={`mt-0.5 truncate text-[11px] ${muted}`}>Set {player.set_no ?? '-'} • {roleOf(player)} • {player.country || 'Unknown'}</p></div><div className="shrink-0 text-right"><p className="text-xs font-bold">{money(priceOf(player))}</p><p className={`text-[10px] ${muted}`}>Base price</p></div></div>)}</div></div>
          </section>

          <section className={`rounded-2xl border p-4 ${card}`}><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Franchise purse & squad board</h2><p className={`text-xs ${muted}`}>AI franchises bid independently based on squad gaps, player role, profile and available purse.</p></div><span className={`text-xs ${muted}`}>{totalPurchases} auction purchases</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{TEAMS.map((team) => { const d = squadDetails(team.code); const spent = STARTING_PURSE[team.code] - d.purse; return <div key={team.code} className={`rounded-xl p-3 ${soft} ${team.code === selectedTeam ? 'ring-1 ring-blue-500' : ''}`}><div className="flex items-center justify-between"><span className="font-bold" style={{ color: team.color }}>{team.code}</span><span className={`text-[10px] ${muted}`}>{d.size}/25</span></div><p className="mt-2 text-lg font-bold">{money(d.purse)}</p><p className={`text-[10px] ${muted}`}>Remaining purse</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700/50"><div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, (spent / STARTING_PURSE[team.code]) * 100)}%` }} /></div><p className={`mt-2 text-[10px] ${muted}`}>{d.overseas}/8 overseas • {money(spent)} spent</p></div>})}</div></section>

          <section className="grid gap-4 xl:grid-cols-2"><div className={`rounded-2xl border p-4 ${card}`}><h2 className="mb-3 font-semibold">Your purchases — {selectedTeam}</h2>{selectedPurchases.length ? <div className="space-y-2">{selectedPurchases.map((p) => <div key={p.player.player_name} className={`flex items-center justify-between rounded-lg p-3 ${soft}`}><div><p className="text-sm font-semibold">{p.player.player_name}</p><p className={`text-xs ${muted}`}>{roleOf(p.player)} • {p.player.country || 'Unknown'}</p></div><strong className="text-sm text-emerald-400">{money(p.price)}</strong></div>)}</div> : <p className={`text-sm ${muted}`}>No purchases yet.</p>}</div><div className={`rounded-2xl border p-4 ${card}`}><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Auction results ({state.results.length})</h2><div className="flex gap-1 rounded-lg border border-slate-700/60 p-1">{(['ALL', 'SOLD', 'UNSOLD'] as const).map((filter) => <button key={filter} onClick={() => setResultFilter(filter)} className={`rounded-md px-3 py-1.5 text-xs font-bold ${resultFilter === filter ? filter === 'SOLD' ? 'bg-emerald-500/15 text-emerald-400' : filter === 'UNSOLD' ? 'bg-red-500/15 text-red-400' : 'bg-blue-500/15 text-blue-400' : muted}`}>{filter === 'ALL' ? 'All' : filter}</button>)}</div></div>{state.results.length ? <div className="max-h-72 space-y-2 overflow-y-auto">{[...state.results].filter((r) => resultFilter === 'ALL' || r.status === resultFilter).reverse().slice(0, 50).map((r, i) => <div key={`${r.player.player_name}-${i}`} className={`flex items-center justify-between rounded-lg border p-3 ${soft} ${r.status === 'SOLD' ? 'border-emerald-500/25' : 'border-red-500/25'}`}><div><p className="text-sm font-semibold">{r.player.player_name}</p><p className={`text-xs font-bold ${r.status === 'SOLD' ? 'text-emerald-400' : 'text-red-400'}`}>{r.status === 'SOLD' ? `SOLD • ${r.team}` : 'UNSOLD'}</p></div><strong className={`text-sm ${r.status === 'SOLD' ? 'text-emerald-400' : 'text-red-400'}`}>{r.status === 'SOLD' ? money(r.price) : '—'}</strong></div>)}</div> : <p className={`text-sm ${muted}`}>Results will appear here as lots close.</p>}</div></section>
        </>
      )}

      <footer className={`rounded-xl border p-3 text-xs ${card} ${muted}`}><Sparkles className="mr-2 inline h-4 w-4 text-blue-400" />Bid increments: below ₹1 Cr = ₹5L; ₹1–&lt;2 Cr = ₹10L; ₹2–&lt;5 Cr = ₹20L; ₹5 Cr+ = ₹25L. Every bid resets the five-second timer. AI can bid repeatedly and aggressively, but never beyond its remaining purse, squad capacity or overseas limit. {completedSets} auction set(s) reached so far.</footer>
    </div>
  )
}
