import { useMemo, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Users, Globe, Wallet, ShieldCheck, RefreshCw, Search, Plus, Trash2,
  AlertCircle, CheckCircle2, X, GripVertical, Lock, ArrowLeftRight, UserPlus,
} from 'lucide-react'
import { playerAPI } from '../services/api'
import type { Player, AuctionPlayer } from '../services/api'

interface SquadPlayer extends Player {
  source: 'retained' | 'traded' | 'mock'
  country?: string | null
  specialism?: string | null
  previous_team?: string | null
  reserve_price_crore?: number | null
  reserve_price_lakh?: number | null
}
interface TradedPlayer extends Player {
  previous_team?: string | null
  country?: string | null
  new_team?: string | null
  to_team?: string | null
}
interface FinancialData {
  total_money_spent: number
  retention_deduction: number
  salary_cap_available: number
  total_budget: number
}
interface Team { code: string; name: string; color: string }

const CSV_TEAM_FINANCIALS: Record<string, FinancialData> = {
  CSK: { total_money_spent: 99.95, retention_deduction: 2, salary_cap_available: 28.05, total_budget: 130 },
  DC: { total_money_spent: 85, retention_deduction: 5.5, salary_cap_available: 39.5, total_budget: 130 },
  GT: { total_money_spent: 120.95, retention_deduction: 0, salary_cap_available: 9.05, total_budget: 130 },
  KKR: { total_money_spent: 82.35, retention_deduction: 6, salary_cap_available: 41.65, total_budget: 130 },
  LSG: { total_money_spent: 82.55, retention_deduction: 0, salary_cap_available: 47.45, total_budget: 130 },
  MI: { total_money_spent: 97.4, retention_deduction: 0, salary_cap_available: 32.6, total_budget: 130 },
  PBKS: { total_money_spent: 112.4, retention_deduction: 0, salary_cap_available: 17.6, total_budget: 130 },
  RR: { total_money_spent: 102.95, retention_deduction: 0, salary_cap_available: 27.05, total_budget: 130 },
  RCB: { total_money_spent: 115.85, retention_deduction: 0, salary_cap_available: 14.15, total_budget: 130 },
  SRH: { total_money_spent: 89.85, retention_deduction: 0, salary_cap_available: 40.15, total_budget: 130 },
}
const MAX_SQUAD_SIZE = 25
const MAX_OVERSEAS_PLAYERS = 8
const TEAMS: Team[] = [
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
const EMPTY_MOCK_PLAYERS: AuctionPlayer[] = []

function normalizeTeam(value: string | null | undefined): string {
  const text = (value ?? '').trim().toUpperCase()
  const aliases: Record<string, string> = {
    'CHENNAI SUPER KINGS': 'CSK', 'DELHI CAPITALS': 'DC', 'GUJARAT TITANS': 'GT',
    'KOLKATA KNIGHT RIDERS': 'KKR', 'LUCKNOW SUPER GIANTS': 'LSG', 'MUMBAI INDIANS': 'MI',
    'PUNJAB KINGS': 'PBKS', 'RAJASTHAN ROYALS': 'RR', 'ROYAL CHALLENGERS BENGALURU': 'RCB',
    'ROYAL CHALLENGERS BANGALORE': 'RCB', 'SUNRISERS HYDERABAD': 'SRH',
  }
  return aliases[text] ?? text
}
function extractPlayers<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[]
  if (response && typeof response === 'object' && 'players' in response) {
    const players = (response as { players?: unknown }).players
    if (Array.isArray(players)) return players as T[]
  }
  return []
}
function getName(player: { player_name?: string | null }): string {
  return (player.player_name ?? '').trim()
}
function isOverseas(player: {
  status?: string | null
  country?: string | null
}): boolean {
  const status = (player.status ?? '').toLowerCase().trim()
  const country = (player.country ?? '').toLowerCase().trim()

  const indianCountries = ['india', 'indian', 'ind']

  if (status.includes('overseas')) return true

  return country !== '' && !indianCountries.includes(country)
}
function getRole(player: {
  specialism?: string | null; player_type?: string | null; player_category?: string | null
  player_role?: string | null; role?: string | null; playing_role?: string | null
}): string {
  const value = [player.specialism, player.player_type, player.player_category, player.player_role, player.role, player.playing_role]
    .find((item) => item?.trim())?.trim()
  if (!value) return 'Other'
  const role = value.toLowerCase()
  if (['batsman', 'batter'].includes(role)) return 'Batter'
  if (role === 'bowler') return 'Bowler'
  if (['all-rounder', 'allrounder', 'all rounder'].includes(role)) return 'All-Rounder'
  if (['wk', 'wicket-keeper', 'wicketkeeper', 'wicket keeper', 'wk-batter'].includes(role)) return 'Wicketkeeper'
  return value
}
function getPrice(player: { reserve_price_crore?: number | null; reserve_price_lakh?: number | null }): number {
  if (player.reserve_price_crore != null) return Number(player.reserve_price_crore) || 0
  if (player.reserve_price_lakh != null) return (Number(player.reserve_price_lakh) || 0) / 100
  return 0
}
function formatPrice(value: number): string { return `₹${value.toFixed(2)} Cr` }

interface MakeMyOwnTeamProps { theme?: string }
export default function MakeMyOwnTeam({ theme = 'dark' }: MakeMyOwnTeamProps) {
  const isDark = theme === 'dark'
  const [selectedTeam, setSelectedTeam] = useState('CSK')
  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('All')
  const [roleFilter, setRoleFilter] = useState('All')
  const [draggedPlayer, setDraggedPlayer] = useState<AuctionPlayer | null>(null)
  const draggedPlayerRef = useRef<AuctionPlayer | null>(null)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [mockPlayers, setMockPlayers] = useState<Record<string, AuctionPlayer[]>>({})

  const retainedQuery = useQuery({
    queryKey: ['make-team-retained', selectedTeam],
    queryFn: () => playerAPI.getRetained({ team: selectedTeam }),
    staleTime: 60_000, retry: 1,
  })
  const tradedQuery = useQuery({
    queryKey: ['make-team-traded', selectedTeam],
    queryFn: () => playerAPI.getTraded({ team: selectedTeam }),
    staleTime: 60_000, retry: 1,
  })
  const auctionQuery = useQuery({
    queryKey: ['make-team-auction'],
    queryFn: () => playerAPI.getAuctionPlayers({}),
    staleTime: 60_000, retry: 1,
  })

  const retainedPlayers = useMemo<SquadPlayer[]>(() => extractPlayers<Player>(retainedQuery.data)
    .map((player) => ({ ...player, source: 'retained' })), [retainedQuery.data])
  const tradedPlayers = useMemo<SquadPlayer[]>(() => extractPlayers<TradedPlayer>(tradedQuery.data)
    .filter((player) => normalizeTeam(player.team || player.new_team || player.to_team) === selectedTeam)
    .map((player) => ({ ...player, team: selectedTeam, source: 'traded' as const, previous_team: player.previous_team ?? null })),
  [tradedQuery.data, selectedTeam])
  const selectedFinancialData = CSV_TEAM_FINANCIALS[selectedTeam] ?? null
  const auctionPlayers = useMemo<AuctionPlayer[]>(() => extractPlayers<AuctionPlayer>(auctionQuery.data), [auctionQuery.data])
  const selectedMockPlayers = mockPlayers[selectedTeam] ?? EMPTY_MOCK_PLAYERS

  const existingSquad = useMemo<SquadPlayer[]>(() => {
    const seen = new Set<string>()
    return [...retainedPlayers, ...tradedPlayers].filter((player) => {
      const name = getName(player).toLowerCase()
      if (!name || seen.has(name)) return false
      seen.add(name)
      return true
    })
  }, [retainedPlayers, tradedPlayers])
  const completeSquad = useMemo<SquadPlayer[]>(() => {
    const mockSquad: SquadPlayer[] = selectedMockPlayers.map((player) => ({
      team: selectedTeam, player_name: player.player_name, status: 'Mock Auction', salary: null,
      player_type: player.specialism || player.player_category || 'Other', country: player.country,
      specialism: player.specialism, reserve_price_crore: player.reserve_price_crore,
      reserve_price_lakh: player.reserve_price_lakh, source: 'mock',
    }))
    const seen = new Set<string>()
    return [...existingSquad, ...mockSquad].filter((player) => {
      const name = getName(player).toLowerCase()
      if (!name || seen.has(name)) return false
      seen.add(name)
      return true
    })
  }, [existingSquad, selectedMockPlayers, selectedTeam])

  const retainedCount = retainedPlayers.length
  const tradedCount = tradedPlayers.length
  const mockCount = selectedMockPlayers.length
  const squadCount = completeSquad.length
  // Every unfilled place is the same visible '+' drop slot. No role or
  // nationality-specific slots are reserved; the 8-player overseas cap is
  // validated when a player is added.
  const emptySlots = Math.max(0, MAX_SQUAD_SIZE - squadCount)
  const overseasCount = completeSquad.filter(isOverseas).length
  const remainingOverseasSlots = Math.max(0, MAX_OVERSEAS_PLAYERS - overseasCount)

  const totalPurse = selectedFinancialData?.total_budget ?? 130
  const existingPurseSpent = selectedFinancialData
    ? selectedFinancialData.total_money_spent + selectedFinancialData.retention_deduction : 0
  const mockSpending = selectedMockPlayers.reduce((total, player) => total + getPrice(player), 0)
  const purseSpent = existingPurseSpent + mockSpending
  const remainingPurse = (selectedFinancialData?.salary_cap_available ?? 0) - mockSpending

  const squadNames = useMemo(() => new Set(completeSquad.map((player) => getName(player).toLowerCase())), [completeSquad])
  const filteredAuctionPlayers = useMemo(() => auctionPlayers.filter((player) => {
    const name = getName(player).toLowerCase()
    if (!name || squadNames.has(name)) return false
    const matchesSearch = name.includes(search.trim().toLowerCase())
    const overseas = isOverseas({ country: player.country })
    const matchesCountry = countryFilter === 'All' || (countryFilter === 'Indian' && !overseas) || (countryFilter === 'Overseas' && overseas)
    const role = (player.specialism || player.player_category || '').toLowerCase()
    const matchesRole = roleFilter === 'All' ||
      (roleFilter === 'Batter' && (role.includes('batter') || role.includes('batsman'))) ||
      (roleFilter === 'Bowler' && role.includes('bowler')) ||
      (roleFilter === 'All-Rounder' && (role.includes('all-rounder') || role.includes('all rounder') || role.includes('allrounder'))) ||
      (roleFilter === 'Wicketkeeper' && (role.includes('wicket') || role.includes('wk')))
    return matchesSearch && matchesCountry && matchesRole
  }), [auctionPlayers, squadNames, search, countryFilter, roleFilter])

  function addPlayer(player: AuctionPlayer) {
    setMessage(''); setErrorMessage('')
    const name = getName(player)
    const price = getPrice(player)
    if (!name) return setErrorMessage('Invalid player name.')
    if (squadNames.has(name.toLowerCase())) return setErrorMessage(`${name} is already in the squad.`)
    if (squadCount >= MAX_SQUAD_SIZE) return setErrorMessage('Your squad already has 25 players.')
    const overseas = isOverseas({ country: player.country })
    if (overseas && overseasCount >= MAX_OVERSEAS_PLAYERS) return setErrorMessage('You cannot select more than 8 overseas players.')
    if (price <= 0) return setErrorMessage('This player does not have a valid reserve price.')
    if (price > remainingPurse) return setErrorMessage(`Insufficient purse. Available: ${formatPrice(Math.max(0, remainingPurse))}.`)
    setMockPlayers((previous) => ({ ...previous, [selectedTeam]: [...(previous[selectedTeam] ?? []), player] }))
    setMessage(`${name} added to ${selectedTeam} successfully.`)
  }
  function removePlayer(name: string) {
    setMockPlayers((previous) => ({
      ...previous,
      [selectedTeam]: (previous[selectedTeam] ?? []).filter((player) => getName(player).toLowerCase() !== name.toLowerCase()),
    }))
    setMessage(`${name} removed from your mock squad.`)
    setErrorMessage('')
  }
  function handleDragStart(event: DragEvent<HTMLDivElement>, player: AuctionPlayer) {
    draggedPlayerRef.current = player
    setDraggedPlayer(player)
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('text/plain', player.player_name)
  }
  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'copy'
  }
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); event.stopPropagation()
    const droppedName = event.dataTransfer.getData('text/plain').trim().toLowerCase()
    const dragged = draggedPlayerRef.current ?? draggedPlayer
    const fromPayload = auctionPlayers.find((player) => getName(player).toLowerCase() === droppedName)
    const player = fromPayload ?? dragged
    if (player) addPlayer(player)
    else setErrorMessage('Could not identify the dragged player. Please try again or use the Add button.')
    draggedPlayerRef.current = null
    setDraggedPlayer(null)
  }
  function selectTeam(code: string) {
    setSelectedTeam(code); setSearch(''); setMessage(''); setErrorMessage('')
    draggedPlayerRef.current = null; setDraggedPlayer(null)
  }

  const cardClass = isDark ? 'border border-slate-700/70 bg-[#151c2c]' : 'border border-slate-200 bg-white shadow-sm'
  const inputClass = isDark ? 'border-slate-700 bg-[#0d1423] text-white' : 'border-slate-300 bg-white text-slate-900'
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'
  const loading = retainedQuery.isLoading || tradedQuery.isLoading || auctionQuery.isLoading
  const selectedTeamInfo = TEAMS.find((team) => team.code === selectedTeam)
  const teamFinancialRows = TEAMS.map((team) => ({ team, financial: CSV_TEAM_FINANCIALS[team.code] }))

  return (
    <div className="min-h-screen space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-blue-500" /><span className="text-xs font-semibold uppercase tracking-widest text-blue-500">Squad Builder</span></div>
          <h1 className={`text-2xl font-bold md:text-3xl ${isDark ? 'text-white' : 'text-slate-900'}`}>Make My Own Team</h1>
          <p className={`mt-1 text-sm ${mutedText}`}>Build your ideal IPL squad within the purse and squad limits.</p>
        </div>
        <button onClick={() => { void retainedQuery.refetch(); void tradedQuery.refetch(); void auctionQuery.refetch() }} className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${cardClass}`}>
          <RefreshCw className="h-4 w-4" /> Refresh Data
        </button>
      </div>

      <section className={`${cardClass} rounded-2xl p-4 md:p-5`}>
        <div className="mb-4 flex items-center gap-2"><Users className="h-5 w-5 text-blue-500" /><h2 className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Select Franchise</h2></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {TEAMS.map((team) => <button key={team.code} onClick={() => selectTeam(team.code)} className={`rounded-xl border p-3 text-left transition ${selectedTeam === team.code ? 'border-blue-500 bg-blue-500/10' : isDark ? 'border-slate-700 bg-[#0d1423]' : 'border-slate-200 bg-slate-50'}`}>
            <div className="mb-2 h-1 w-9 rounded-full" style={{ backgroundColor: team.color }} />
            <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{team.code}</div>
            <div className={`mt-1 text-xs ${mutedText}`}>{team.name}</div>
          </button>)}
        </div>
      </section>

      {errorMessage && <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"><AlertCircle className="h-5 w-5 shrink-0" /><span>{errorMessage}</span><button onClick={() => setErrorMessage('')} className="ml-auto"><X className="h-4 w-4" /></button></div>}
      {message && <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-500"><CheckCircle2 className="h-5 w-5 shrink-0" /><span>{message}</span><button onClick={() => setMessage('')} className="ml-auto"><X className="h-4 w-4" /></button></div>}
      {(retainedQuery.isError || tradedQuery.isError || auctionQuery.isError) && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">Some data could not be loaded. Check that your FastAPI backend is running and the required endpoints are available.</div>}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={`${cardClass} rounded-2xl p-4`}><Users className="mb-3 h-5 w-5 text-blue-500" /><p className={`text-xs ${mutedText}`}>Total Squad</p><p className={`mt-1 text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{squadCount}/25</p><p className={`mt-1 text-xs ${mutedText}`}>{retainedCount + tradedCount} existing + {mockCount} mock</p></div>
        <div className={`${cardClass} rounded-2xl p-4`}><Plus className="mb-3 h-5 w-5 text-emerald-500" /><p className={`text-xs ${mutedText}`}>Empty Slots</p><p className="mt-1 text-2xl font-bold text-emerald-500">{emptySlots}</p><p className={`mt-1 text-xs ${mutedText}`}>Available squad places</p></div>
        <div className={`${cardClass} rounded-2xl p-4`}><Globe className="mb-3 h-5 w-5 text-purple-500" /><p className={`text-xs ${mutedText}`}>Overseas Players</p><p className={`mt-1 text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{overseasCount}/8</p><p className={`mt-1 text-xs ${mutedText}`}>{remainingOverseasSlots} places remaining</p></div>
        <div className={`${cardClass} rounded-2xl p-4`}><Wallet className="mb-3 h-5 w-5 text-amber-500" /><p className={`text-xs ${mutedText}`}>Available Purse</p><p className="mt-1 text-2xl font-bold text-amber-500">{formatPrice(Math.max(0, remainingPurse))}</p><p className={`mt-1 text-xs ${mutedText}`}>Mock spending: {formatPrice(mockSpending)}</p></div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className={`${cardClass} rounded-2xl p-4 md:p-5`}>
          <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedTeamInfo?.name ?? selectedTeam}</h2><p className={`mt-1 text-xs ${mutedText}`}>Retained, traded-in and mock-added players</p></div><span className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-sm font-bold text-blue-500">{squadCount}/25</span></div>
          <div className="mb-5 grid grid-cols-3 gap-2">
            <div className={`rounded-xl p-3 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Retained</p><p className={`mt-1 text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{retainedCount}</p></div>
            <div className={`rounded-xl p-3 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Traded In</p><p className="mt-1 text-xl font-bold text-purple-500">{tradedCount}</p></div>
            <div className={`rounded-xl p-3 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Mock Added</p><p className="mt-1 text-xl font-bold text-emerald-500">{mockCount}</p></div>
          </div>
          <div className="mb-5"><div className={`mb-2 flex justify-between text-xs ${mutedText}`}><span>Squad completion</span><span>{Math.round((squadCount / MAX_SQUAD_SIZE) * 100)}%</span></div><div className={`h-2 overflow-hidden rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}><div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${Math.min(100, (squadCount / MAX_SQUAD_SIZE) * 100)}%` }} /></div></div>
          <div className="mb-3 flex items-center justify-between"><h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Current Squad</h3><span className={`text-xs ${mutedText}`}>{squadCount} players</span></div>
          <div className="max-h-137.5 space-y-2 overflow-y-auto pr-1">
            {loading && <div className={`rounded-xl p-6 text-center text-sm ${mutedText}`}><RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading squad...</div>}
            {!loading && completeSquad.map((player) => {
              const name = getName(player); const isMock = player.source === 'mock'; const isTraded = player.source === 'traded'
              return <div key={`${player.source}-${name}`} className={`flex items-center gap-3 rounded-xl border p-3 ${isDark ? 'border-slate-700/70 bg-[#0d1423]' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 font-bold text-blue-500">{name.charAt(0).toUpperCase()}</div>
                <div className="min-w-0 flex-1"><p className={`truncate text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{name}</p><div className={`mt-1 flex flex-wrap items-center gap-2 text-xs ${mutedText}`}><span>{getRole(player)}</span>{isOverseas(player) && <span className="text-purple-500">Overseas</span>}{isTraded && <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-purple-500">Traded In</span>}{player.source === 'retained' && <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-blue-500">Retained</span>}{isMock && <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-500">Mock Auction</span>}</div>{isTraded && player.previous_team && <p className={`mt-1 flex items-center gap-1 text-xs ${mutedText}`}><ArrowLeftRight className="h-3 w-3" />{player.previous_team} → {selectedTeam}</p>}</div>
                <div className="flex shrink-0 items-center gap-2">{isMock ? <><span className="text-xs font-semibold text-emerald-500">{formatPrice(getPrice(player))}</span><button onClick={() => removePlayer(name)} title="Remove mock player" className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button></> : <span title="Existing player — protected" className={mutedText}><Lock className="h-4 w-4" /></span>}</div>
              </div>
            })}
            {!loading && Array.from({ length: emptySlots }).map((_, index) => <div key={`empty-${index}`} onDragEnter={handleDragOver} onDragOver={handleDragOver} onDrop={handleDrop} role="button" aria-label={`Drop a player into empty squad slot ${index + 1}`} className={`flex min-h-16.5 items-center justify-center gap-3 rounded-xl border-2 border-dashed p-3 transition ${isDark ? 'border-slate-700 bg-[#0d1423]/50 hover:border-blue-500 hover:bg-blue-500/5' : 'border-slate-300 bg-slate-50 hover:border-blue-500'}`}><div className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-blue-500 text-blue-500"><Plus className="h-4 w-4" /></div><span className={`text-sm ${mutedText}`}>Empty Squad Slot {index + 1}</span><span className={`ml-auto text-xs ${mutedText}`}>Drop player here</span></div>)}
            {!loading && emptySlots === 0 && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center text-sm text-emerald-500"><CheckCircle2 className="mx-auto mb-2 h-5 w-5" />Your squad is full!</div>}
          </div>
          <div className={`mt-4 rounded-xl p-3 text-xs ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'} ${mutedText}`}><p className="font-semibold">Empty Slot Calculation</p><p className="mt-2">25 − {retainedCount} retained − {tradedCount} traded-in − {mockCount} mock-added = <strong className="text-emerald-500">{emptySlots} empty slots</strong></p><p className="mt-2">All {emptySlots} empty places accept any eligible player. The maximum overseas squad size remains 8.</p></div>
        </section>

        <section className={`${cardClass} rounded-2xl p-4 md:p-5`}>
          <div className="mb-5 flex items-center justify-between"><div><div className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-emerald-500" /><h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Auction Pool</h2></div><p className={`mt-1 text-xs ${mutedText}`}>Choose players for your selected franchise.</p></div><span className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-bold text-emerald-500">{filteredAuctionPlayers.length}</span></div>
          <div className="relative mb-3"><Search className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedText}`} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search auction players..." className={`w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 ${inputClass}`} /></div>
          <div className="mb-4 grid grid-cols-2 gap-3"><div><label className={`mb-1.5 block text-xs ${mutedText}`}>Nationality</label><select value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)} className={`w-full rounded-xl border p-2.5 text-sm outline-none ${inputClass}`}><option value="All">All Players</option><option value="Indian">Indian</option><option value="Overseas">Overseas</option></select></div><div><label className={`mb-1.5 block text-xs ${mutedText}`}>Player Role</label><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className={`w-full rounded-xl border p-2.5 text-sm outline-none ${inputClass}`}><option value="All">All Roles</option><option value="Batter">Batter</option><option value="Bowler">Bowler</option><option value="All-Rounder">All-Rounder</option><option value="Wicketkeeper">Wicketkeeper</option></select></div></div>
          <div className="mb-3 flex items-center justify-between"><h3 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Available Players</h3><span className={`text-xs ${mutedText}`}>Drag or click Add</span></div>
          <div className="max-h-170 space-y-2 overflow-y-auto pr-1">
            {auctionQuery.isLoading && <div className={`rounded-xl p-6 text-center text-sm ${mutedText}`}><RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading auction pool...</div>}
            {!auctionQuery.isLoading && filteredAuctionPlayers.map((player, index) => {
              const price = getPrice(player)
const overseas = isOverseas({ country: player.country })
              const canAdd = squadCount < MAX_SQUAD_SIZE && (!overseas || overseasCount < MAX_OVERSEAS_PLAYERS) && price > 0 && price <= remainingPurse
              return <div key={`${player.player_name}-${index}`} draggable onDragStart={(event) => handleDragStart(event, player)} onDragEnd={() => { draggedPlayerRef.current = null; setDraggedPlayer(null) }} className={`flex items-center gap-3 rounded-xl border p-3 transition ${isDark ? 'border-slate-700/70 bg-[#0d1423] hover:border-slate-500' : 'border-slate-200 bg-slate-50 hover:border-slate-400'}`}>
                <GripVertical className={`h-5 w-5 shrink-0 cursor-grab ${mutedText}`} /><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 font-bold text-emerald-500">{player.player_name.charAt(0).toUpperCase()}</div>
                <div className="min-w-0 flex-1"><p className={`truncate text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{player.player_name}</p><div className={`mt-1 flex flex-wrap items-center gap-2 text-xs ${mutedText}`}><span>{player.specialism || 'Other'}</span><span className={overseas ? 'text-purple-500' : 'text-emerald-500'}>{overseas ? 'Overseas' : 'Indian'}</span></div></div>
                <div className="flex shrink-0 flex-col items-end gap-2"><span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatPrice(price)}</span><button onClick={() => addPlayer(player)} disabled={!canAdd} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${canAdd ? 'bg-blue-600 text-white hover:bg-blue-700' : 'cursor-not-allowed bg-slate-600/40 text-slate-400'}`}><Plus className="h-3 w-3" />Add</button></div>
              </div>
            })}
            {!auctionQuery.isLoading && filteredAuctionPlayers.length === 0 && <div className={`rounded-xl p-8 text-center ${mutedText}`}><Search className="mx-auto mb-3 h-8 w-8 opacity-50" /><p className="text-sm font-medium">No players found.</p><p className="mt-1 text-xs">Try changing your search or filters.</p></div>}
          </div>
          <div className={`mt-4 rounded-xl p-3 text-xs ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'} ${mutedText}`}>Drag an auction player into any empty squad slot or click Add. A maximum of 25 squad members and 8 overseas players is enforced. Retained and traded-in players cannot be removed.</div>
        </section>
      </div>

      <section className={`${cardClass} rounded-2xl p-4 md:p-5`}>
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2"><Wallet className="h-5 w-5 text-amber-500" /><h2 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Auction Purse Summary — All Teams</h2></div><span className={`text-xs ${mutedText}`}>IPL 2027 · Team-wise financial figures from CSV data</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-180 text-left text-sm"><thead><tr className={`border-b ${isDark ? 'border-slate-700' : 'border-slate-200'} ${mutedText}`}><th className="px-3 py-3 font-medium">Team</th><th className="px-3 py-3 text-right font-medium">Total Spent</th><th className="px-3 py-3 text-right font-medium">Retention Deduction</th><th className="px-3 py-3 text-right font-medium">Available Purse</th></tr></thead><tbody>{teamFinancialRows.map(({ team, financial }) => { const selected = selectedTeam === team.code; return <tr key={team.code} className={`border-b last:border-0 ${selected ? 'bg-blue-500/10' : isDark ? 'border-slate-800' : 'border-slate-100'}`}><td className="px-3 py-3"><button type="button" onClick={() => selectTeam(team.code)} className={`flex items-center gap-2 font-semibold ${selected ? 'text-blue-500' : isDark ? 'text-slate-200' : 'text-slate-800'}`}><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: team.color }} />{team.code}{selected && <span className="text-[10px] uppercase tracking-wide">Selected</span>}</button><p className={`mt-0.5 pl-4.5 text-xs ${mutedText}`}>{team.name}</p></td><td className={`px-3 py-3 text-right ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{financial ? formatPrice(financial.total_money_spent) : '—'}</td><td className={`px-3 py-3 text-right ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{financial ? formatPrice(financial.retention_deduction) : '—'}</td><td className="px-3 py-3 text-right font-bold text-emerald-500">{financial ? formatPrice(financial.salary_cap_available) : '—'}</td></tr> })}</tbody></table></div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className={`rounded-xl p-4 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Total Purse</p><p className={`mt-2 text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedFinancialData ? formatPrice(totalPurse) : 'Financial data unavailable'}</p></div>
          <div className={`rounded-xl p-4 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Total Purse Utilized</p><p className="mt-2 text-xl font-bold text-red-400">{formatPrice(purseSpent)}</p></div>
          <div className={`rounded-xl p-4 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Mock Auction Spending</p><p className="mt-2 text-xl font-bold text-red-400">− {formatPrice(mockSpending)}</p></div>
          <div className={`rounded-xl p-4 ${isDark ? 'bg-[#0d1423]' : 'bg-slate-50'}`}><p className={`text-xs ${mutedText}`}>Available Purse</p><p className="mt-2 text-xl font-bold text-emerald-500">{selectedFinancialData ? formatPrice(Math.max(0, remainingPurse)) : '—'}</p></div>
        </div>
        <p className={`mt-4 text-xs ${mutedText}`}>Available purse starts from the team's CSV-reported available purse. Only mock auction purchases are deducted. Existing retained and traded-in player costs are already accounted for in the CSV financial figures.</p>
      </section>
    </div>
  )
}
