import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
  CircleUserRound,
  Globe,
  IndianRupee,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  UserPlus,
  X,
} from 'lucide-react'

import { playerAPI } from '../services/api'
import type { Player } from '../services/api'

type Theme = 'dark' | 'light'
type AcquisitionSource = 'Retained' | 'Traded' | 'Auction purchase'

interface SquadPlayer extends Player {
  country?: string | null
  specialism?: string | null
  role?: string | null
  previous_team?: string | null
  new_team?: string | null
  to_team?: string | null
  player_type?: string
  acquisition_source?: AcquisitionSource
  auction_price_cr?: number
}

interface TeamInfo {
  code: string
  name: string
  color: string
}

interface AuctionRecord {
  player: string
  role: string
  country: string
  status: 'sold' | 'unsold'
  basePrice: string
  finalPrice: string
  team: string
  finalPriceCr: number
  basePriceCr: number
}

interface SavedLineup {
  xi: string[]
  impact: string[]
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

const XI_LIMIT = 11
const OVERSEAS_XI_LIMIT = 4
const IMPACT_LIMIT = 5
const OVERSEAS_IMPACT_LIMIT_BELOW_FOUR = 1
const INDIAN_IMPACT_LIMIT_BELOW_FOUR = 4
const AUCTION_CSV_PATH =
  'http://127.0.0.1:8000/api/auction-results/csv'
const STORAGE_KEY = 'cricketintel-playing-12-v2'
const LEGACY_STORAGE_KEY = 'cricketintel-playing-12-v1'

function extractPlayers(response: unknown): SquadPlayer[] {
  if (Array.isArray(response)) return response as SquadPlayer[]
  if (response && typeof response === 'object' && 'players' in response) {
    const players = (response as { players?: unknown }).players
    if (Array.isArray(players)) return players as SquadPlayer[]
  }
  return []
}

function normalizeTeam(value: string | null | undefined): string {
  const text = (value ?? '').trim().toUpperCase()
  const aliases: Record<string, string> = {
    'CHENNAI SUPER KINGS': 'CSK',
    'DELHI CAPITALS': 'DC',
    'GUJARAT TITANS': 'GT',
    'KOLKATA KNIGHT RIDERS': 'KKR',
    'LUCKNOW SUPER GIANTS': 'LSG',
    'MUMBAI INDIANS': 'MI',
    'PUNJAB KINGS': 'PBKS',
    'RAJASTHAN ROYALS': 'RR',
    'ROYAL CHALLENGERS BENGALURU': 'RCB',
    'ROYAL CHALLENGERS BANGALORE': 'RCB',
    'SUNRISERS HYDERABAD': 'SRH',
  }
  return aliases[text] ?? text
}

function isOverseas(player: SquadPlayer): boolean {
  const country = (player.country ?? '').trim().toLowerCase()
  const status = (player.status ?? '').trim().toLowerCase()
  if (['overseas', 'foreign'].includes(status)) return true
  if (['indian', 'india', 'domestic'].includes(status)) return false
  return Boolean(country && !['india', 'indian', 'ind'].includes(country))
}

function playerKey(player: SquadPlayer): string {
  return `${normalizeTeam(player.team)}::${player.player_name.trim().toLowerCase()}`
}

function readSavedLineups(): Record<string, SavedLineup> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return {}

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}

    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).map(([team, value]) => {
        const lineup = value && typeof value === 'object'
          ? value as { xi?: unknown; impact?: unknown }
          : {}
        const xi = Array.isArray(lineup.xi)
          ? lineup.xi.filter((key): key is string => typeof key === 'string')
          : []
        const impact = Array.isArray(lineup.impact)
          ? lineup.impact.filter((key): key is string => typeof key === 'string')
          : typeof lineup.impact === 'string' && lineup.impact
            ? [lineup.impact]
            : []
        return [team, { xi, impact }]
      }),
    )
  } catch {
    return {}
  }
}

function formatRole(player: SquadPlayer): string {
  return player.specialism || player.role || player.player_type || 'Player'
}

function parseCsvLine(line: string): string[] {
  const values: string[] = []
  let value = ''
  let quoted = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (character === ',' && !quoted) {
      values.push(value.trim())
      value = ''
    } else {
      value += character
    }
  }

  values.push(value.trim())
  return values
}

function priceToCrore(value: string): number {
  const cleaned = value.replace(/[₹,\s]/g, '').toUpperCase()
  if (!cleaned || cleaned === '--' || cleaned === '-') return 0

  const amount = Number.parseFloat(cleaned)
  if (!Number.isFinite(amount)) return 0
  if (cleaned.endsWith('L')) return amount / 100
  if (cleaned.endsWith('CR')) return amount
  return amount
}

function parseAuctionCsv(csv: string): AuctionRecord[] {
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) return []

  const headers = parseCsvLine(lines[0]).map((header) => header.toLowerCase())
  const column = (name: string) => headers.indexOf(name.toLowerCase())
  const playerIndex = column('Player')
  const roleIndex = column('Role')
  const countryIndex = column('Country')
  const statusIndex = column('Status')
  const basePriceIndex = column('Base Price')
  const finalPriceIndex = column('Final Price')
  const teamIndex = column('Team')

  if ([playerIndex, statusIndex, basePriceIndex, finalPriceIndex, teamIndex].some((index) => index < 0)) {
    throw new Error('Auction results CSV is missing required Player, Status, Base Price, Final Price or Team columns.')
  }

  return lines.slice(1).map(parseCsvLine).filter((row) => row[playerIndex]?.trim()).map((row) => {
    const status = row[statusIndex]?.trim().toLowerCase() === 'sold' ? 'sold' : 'unsold'
    const basePrice = row[basePriceIndex]?.trim() || '--'
    const finalPrice = row[finalPriceIndex]?.trim() || '--'
    return {
      player: row[playerIndex].trim(),
      role: roleIndex >= 0 ? row[roleIndex]?.trim() || 'Not specified' : 'Not specified',
      country: countryIndex >= 0 ? row[countryIndex]?.trim() || 'Not specified' : 'Not specified',
      status,
      basePrice,
      finalPrice,
      team: status === 'sold' ? (row[teamIndex]?.trim().toUpperCase() || 'Unknown') : '--',
      finalPriceCr: status === 'sold' ? priceToCrore(finalPrice) : 0,
      basePriceCr: priceToCrore(basePrice),
    }
  })
}

async function loadAuctionResults(): Promise<AuctionRecord[]> {
  const response = await fetch(AUCTION_CSV_PATH, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Could not load auction results (${response.status}). Check the auction CSV in frontend/public.`)
  }
  return parseAuctionCsv(await response.text())
}

export default function MakeYourPlaying12({ theme = 'dark' }: { theme?: Theme }) {
  const isDark = theme === 'dark'
  const [selectedTeam, setSelectedTeam] = useState('CSK')
  const [search, setSearch] = useState('')
  const [savedLineups, setSavedLineups] = useState<Record<string, SavedLineup>>(readSavedLineups)
  const [activeTab, setActiveTab] = useState<'all' | 'indian' | 'overseas'>('all')
  const [notice, setNotice] = useState('')

  const retainedQuery = useQuery({
    queryKey: ['playing12-retained', selectedTeam],
    queryFn: () => playerAPI.getRetained({ team: selectedTeam }),
    staleTime: 60_000,
    gcTime: 300_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const tradedQuery = useQuery({
    queryKey: ['playing12-traded', selectedTeam],
    queryFn: () => playerAPI.getTraded({ team: selectedTeam }),
    staleTime: 60_000,
    gcTime: 300_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  // This uses the same CSV path and React Query key as AuctionSummary.tsx.
  // Therefore, both pages read the same auction results and share the cache.
  const auctionQuery = useQuery({
    queryKey: ['auction-results-csv'],
    queryFn: loadAuctionResults,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const squad = useMemo(() => {
    const retained = extractPlayers(retainedQuery.data).map((player) => ({
      ...player,
      team: selectedTeam,
      acquisition_source: 'Retained' as const,
    }))

    const traded = extractPlayers(tradedQuery.data)
      .filter((player) => normalizeTeam(player.team || player.new_team || player.to_team) === selectedTeam)
      .map((player) => ({
        ...player,
        team: selectedTeam,
        acquisition_source: 'Traded' as const,
      }))

    const auctionPurchases: SquadPlayer[] = (auctionQuery.data ?? [])
      .filter((record) => record.status === 'sold' && normalizeTeam(record.team) === selectedTeam)
      .map((record) => ({
        player_name: record.player,
        team: selectedTeam,
        salary: null,
        country: record.country,
        status: record.country.trim().toLowerCase() === 'india' ? 'Indian' : 'Overseas',
        role: record.role,
        specialism: record.role,
        acquisition_source: 'Auction purchase',
        auction_price_cr: record.finalPriceCr,
      } as SquadPlayer))

    const unique = new Map<string, SquadPlayer>()
    ;[...retained, ...traded, ...auctionPurchases].forEach((player) => {
      if (player.player_name?.trim()) {
        const key = playerKey(player)
        const existing = unique.get(key)
        // Keep retained/traded metadata when the same player is already in the squad.
        if (!existing || player.acquisition_source === 'Auction purchase' && existing.acquisition_source === 'Auction purchase') {
          unique.set(key, player)
        }
      }
    })

    return [...unique.values()].sort((a, b) => a.player_name.localeCompare(b.player_name))
  }, [retainedQuery.data, tradedQuery.data, auctionQuery.data, selectedTeam])

  const lineup = savedLineups[selectedTeam] ?? { xi: [], impact: [] }
  const xiPlayers = useMemo(
    () => lineup.xi.map((key) => squad.find((player) => playerKey(player) === key)).filter(Boolean) as SquadPlayer[],
    [lineup.xi, squad],
  )
  const impactPlayers = useMemo(
    () => lineup.impact.map((key) => squad.find((player) => playerKey(player) === key)).filter(Boolean) as SquadPlayer[],
    [lineup.impact, squad],
  )

  const overseasCount = xiPlayers.filter(isOverseas).length
  const impactOverseasCount = impactPlayers.filter(isOverseas).length
  const impactIndianCount = impactPlayers.length - impactOverseasCount
  const impactSlotsRemaining = IMPACT_LIMIT - impactPlayers.length

  const available = squad.filter((player) => {
    const key = playerKey(player)
    if (lineup.xi.includes(key) || lineup.impact.includes(key)) return false
    const matchesSearch = `${player.player_name} ${formatRole(player)} ${player.country ?? ''} ${player.acquisition_source ?? ''}`
      .toLowerCase().includes(search.toLowerCase())
    const matchesTab = activeTab === 'all' || (activeTab === 'overseas' ? isOverseas(player) : !isOverseas(player))
    return matchesSearch && matchesTab
  })

  const updateLineup = (next: SavedLineup) => {
    const updated = { ...savedLineups, [selectedTeam]: next }
    setSavedLineups(updated)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      setNotice('Could not save this lineup in browser storage.')
    }
  }

  const addToXI = (player: SquadPlayer) => {
    const key = playerKey(player)
    if (lineup.xi.length >= XI_LIMIT) return setNotice('Playing XI already has 11 players.')
    if (lineup.xi.includes(key) || lineup.impact.includes(key)) return
    if (isOverseas(player) && overseasCount >= OVERSEAS_XI_LIMIT) {
      return setNotice('A Playing XI can contain a maximum of 4 overseas players.')
    }
    if (isOverseas(player) && overseasCount === OVERSEAS_XI_LIMIT - 1 && impactOverseasCount > 0) {
      return setNotice('Remove the overseas Impact Player option before adding the fourth overseas player to your XI.')
    }
    updateLineup({ ...lineup, xi: [...lineup.xi, key] })
    setNotice('Player added to Playing XI.')
  }

  const addImpact = (player: SquadPlayer) => {
    const key = playerKey(player)
    if (lineup.impact.length >= IMPACT_LIMIT) return setNotice('You can select a maximum of 5 Impact Players.')
    if (lineup.xi.includes(key) || lineup.impact.includes(key)) {
      return setNotice('A player cannot be selected more than once.')
    }

    if (overseasCount >= OVERSEAS_XI_LIMIT) {
      if (isOverseas(player)) {
        return setNotice('Your XI already has 4 overseas players. All 5 Impact Players must be Indian.')
      }
      if (impactIndianCount >= IMPACT_LIMIT) {
        return setNotice('You have already selected all 5 Indian Impact Players.')
      }
    } else if (isOverseas(player)) {
      if (impactOverseasCount >= OVERSEAS_IMPACT_LIMIT_BELOW_FOUR) {
        return setNotice('With fewer than 4 overseas players in the XI, you can select only 1 overseas Impact Player.')
      }
    } else if (impactIndianCount >= INDIAN_IMPACT_LIMIT_BELOW_FOUR) {
      return setNotice('With fewer than 4 overseas players in the XI, you can select up to 4 Indian Impact Players.')
    }

    updateLineup({ ...lineup, impact: [...lineup.impact, key] })
    setNotice('Impact Player added.')
  }

  const removeFromXI = (player: SquadPlayer) => {
    if (isOverseas(player) && overseasCount === OVERSEAS_XI_LIMIT && (impactIndianCount > INDIAN_IMPACT_LIMIT_BELOW_FOUR || impactOverseasCount > OVERSEAS_IMPACT_LIMIT_BELOW_FOUR)) {
      return setNotice('Adjust the Impact Player options to the 4 Indian + 1 overseas limit before reducing the XI overseas count.')
    }
    updateLineup({ ...lineup, xi: lineup.xi.filter((key) => key !== playerKey(player)) })
    setNotice('Player removed from Playing XI.')
  }

  const removeImpact = (player: SquadPlayer) => {
    updateLineup({ ...lineup, impact: lineup.impact.filter((key) => key !== playerKey(player)) })
    setNotice('Impact Player removed.')
  }

  const resetLineup = () => {
    updateLineup({ xi: [], impact: [] })
    setNotice('Lineup cleared.')
  }

  const card = `rounded-2xl border ${isDark ? 'border-slate-700 bg-slate-900/80' : 'border-slate-200 bg-white'} shadow-sm`
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const heading = isDark ? 'text-white' : 'text-slate-900'
  const input = `w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'border-slate-700 bg-slate-950 text-white placeholder:text-slate-500' : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'}`
  const isLoading = retainedQuery.isLoading || tradedQuery.isLoading || auctionQuery.isLoading
  const hasError = retainedQuery.isError || tradedQuery.isError

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-500">
            <ShieldCheck size={17} /> TEAM LINEUP BUILDER
          </div>
          <h1 className={`text-2xl font-bold md:text-3xl ${heading}`}>Make Your Playing 12</h1>
          <p className={`mt-1 max-w-2xl text-sm ${muted}`}>
            Select your Playing XI and up to 5 Impact Player options. Auction purchases are automatically added from Auction Summary.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={resetLineup} className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
            <RefreshCw size={16} /> Reset
          </button>
        </div>
      </div>

                {/* IPL TEAM TABS */}
<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
  {TEAMS.map((team) => {
    const isSelected = selectedTeam === team.code

    return (
      <button
        key={team.code}
        onClick={() => {
          setSelectedTeam(team.code)
          setNotice('')
        }}
        title={team.name}
        style={{
          borderColor: team.color,
          backgroundColor: isSelected ? team.color : 'transparent',
          color: isSelected
            ? team.code === 'CSK' ? '#111827' : '#ffffff'
            : team.color,
        }}
        className={`
          rounded-xl border-2 px-4 py-3
          text-center font-bold transition-all duration-200
          hover:scale-[1.02]
          ${isSelected ? 'shadow-lg' : 'hover:bg-slate-500/10'}
        `}
      >
        <span className="block text-base">{team.code}</span>
        <span className="mt-1 block text-[10px] font-medium opacity-90">
          {team.name}
        </span>
      </button>
    )
  })}
</div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`${card} p-4`}>
          <div className={`flex items-center gap-2 text-sm ${muted}`}><Users size={16} /> Playing XI</div>
          <div className={`mt-2 text-2xl font-bold ${heading}`}>{lineup.xi.length}<span className={`text-sm font-medium ${muted}`}> / 11</span></div>
        </div>
        <div className={`${card} p-4`}>
          <div className={`flex items-center gap-2 text-sm ${muted}`}><Globe size={16} /> Overseas in XI</div>
          <div className={`mt-2 text-2xl font-bold ${heading}`}>{overseasCount}<span className={`text-sm font-medium ${muted}`}> / 4</span></div>
        </div>
        <div className={`${card} p-4`}>
          <div className={`flex items-center gap-2 text-sm ${muted}`}><UserPlus size={16} /> Impact selections</div>
          <div className={`mt-2 text-2xl font-bold ${heading}`}>{impactPlayers.length}<span className={`text-sm font-medium ${muted}`}> / 5</span></div>
        </div>
        <div className={`${card} p-4`}>
          <div className={`flex items-center gap-2 text-sm ${muted}`}><ShieldCheck size={16} /> Impact-player rule</div>
          <div className={`mt-2 text-sm font-semibold ${overseasCount === 4 ? 'text-amber-500' : 'text-emerald-500'}`}>
            {overseasCount === 4 ? '5 Indian only' : '4 Indian + 1 overseas'}
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <section className={`${card} p-4 md:p-5`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className={`text-lg font-bold ${heading}`}>Available {selectedTeam} Players</h2>
              <p className={`text-xs ${muted}`}>Includes retained, traded and players purchased in the actual auction.</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>{available.length} available</span>
          </div>
          <div className="relative mb-3">
            <Search className={`absolute left-3 top-3 ${muted}`} size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search player, role, country or source..." className={`${input} pl-10`} />
          </div>
          <div className="mb-4 flex gap-2">
            {(['all', 'indian', 'overseas'] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${activeTab === tab ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                {tab}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className={`py-12 text-center ${muted}`}>Loading retained, traded and auction-purchased players...</div>
          ) : hasError ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <AlertCircle className="text-rose-500" />
              <p className={muted}>Could not load the complete squad list.</p>
              <p className={`max-w-lg text-xs ${muted}`}>Check the retained and traded player API.</p>
              <button onClick={() => { void retainedQuery.refetch(); void tradedQuery.refetch(); void auctionQuery.refetch() }} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Try again</button>
            </div>
          ) : (
            <>
              {auctionQuery.isError && <div className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-500">Auction purchases could not be loaded. Check the Auction Summary CSV in frontend/public and retry.</div>}
              {available.length === 0 ? (
                <div className={`py-10 text-center text-sm ${muted}`}>No available players match your search or filter.</div>
          ) : (
              <div className="max-h-155 space-y-2 overflow-y-auto pr-1">
                {available.map((player) => {
                const overseas = isOverseas(player)
                const impactDisabled = impactPlayers.length >= IMPACT_LIMIT
                  || (overseasCount >= 4 && overseas)
                  || (overseasCount < 4 && overseas && impactOverseasCount >= OVERSEAS_IMPACT_LIMIT_BELOW_FOUR)
                  || (overseasCount < 4 && !overseas && impactIndianCount >= INDIAN_IMPACT_LIMIT_BELOW_FOUR)

                return (
                  <div key={playerKey(player)} className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50'}`}>
                    <div className="min-w-0">
                      <div className={`truncate font-semibold ${heading}`}>{player.player_name}</div>
                      <div className={`mt-1 flex flex-wrap items-center gap-2 text-xs ${muted}`}>
                        <span>{formatRole(player)}</span><span>•</span><span>{player.country || (overseas ? 'Overseas' : 'India')}</span>
                        <span className={`rounded-full px-2 py-0.5 ${overseas ? 'bg-violet-500/10 text-violet-400' : 'bg-emerald-500/10 text-emerald-500'}`}>{overseas ? 'Overseas' : 'Indian'}</span>
                        {player.acquisition_source && <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-blue-400">{player.acquisition_source}</span>}
                        {player.acquisition_source === 'Auction purchase' && player.auction_price_cr !== undefined && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-500"><IndianRupee size={11} />{player.auction_price_cr.toFixed(2)} Cr</span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => addToXI(player)} disabled={lineup.xi.length >= XI_LIMIT || (overseas && overseasCount >= OVERSEAS_XI_LIMIT)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40">+ Playing XI</button>
                      <button onClick={() => addImpact(player)} disabled={impactDisabled} className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-white'}`}>+ Impact</button>
                    </div>
                  </div>
                )
                })}
              </div>
              )}
            </>
          )}
        </section>

        <div className="space-y-5">
          <section className={`${card} p-4 md:p-5`}>
            <div className="mb-4 flex items-center justify-between">
              <div><h2 className={`text-lg font-bold ${heading}`}>Playing XI</h2><p className={`text-xs ${muted}`}>Select exactly 11 players. Maximum 4 overseas.</p></div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${lineup.xi.length === XI_LIMIT ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>{lineup.xi.length}/11</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Array.from({ length: XI_LIMIT }, (_, index) => {
                const player = xiPlayers[index]
                return (
                  <div key={index} className={`flex min-h-16.5 items-center gap-3 rounded-xl border p-3 ${player ? isDark ? 'border-slate-700 bg-slate-950/70' : 'border-slate-200 bg-slate-50' : isDark ? 'border-dashed border-slate-700 bg-slate-950/30' : 'border-dashed border-slate-300 bg-slate-50/60'}`}>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${player ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-500'}`}>{index + 1}</span>
                    {player ? (
                      <><div className="min-w-0 flex-1"><div className={`truncate text-sm font-semibold ${heading}`}>{player.player_name}</div><div className={`truncate text-xs ${muted}`}>{formatRole(player)} · {isOverseas(player) ? 'Overseas' : 'Indian'}</div></div><button onClick={() => removeFromXI(player)} title="Remove player" className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"><X size={16} /></button></>
                    ) : <span className={`text-sm ${muted}`}>+ Add player</span>}
                  </div>
                )
              })}
            </div>
            <div className={`mt-4 flex items-center justify-between border-t pt-3 text-sm ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <span className={muted}>Overseas players in XI</span><span className={`font-bold ${overseasCount > 4 ? 'text-rose-500' : 'text-emerald-500'}`}>{overseasCount}/4</span>
            </div>
          </section>

          <section className={`${card} p-4 md:p-5`}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div><h2 className={`text-lg font-bold ${heading}`}>Impact Player Options</h2><p className={`text-xs ${muted}`}>Choose up to 5 eligible players, separate from the XI.</p></div>
              <CircleUserRound className="shrink-0 text-blue-500" size={22} />
            </div>
            <div className={`mb-3 rounded-xl p-3 text-xs ${overseasCount >= 4 ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              {overseasCount >= 4
                ? 'Your XI already contains 4 overseas players. All 5 Impact Player options must be Indian.'
                : 'Your XI has fewer than 4 overseas players. You can select up to 4 Indian and 1 overseas Impact Player.'}
            </div>
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className={muted}>Selected options</span><span className={`font-bold ${heading}`}>{impactPlayers.length}/5</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: IMPACT_LIMIT }, (_, index) => {
                const player = impactPlayers[index]
                return (
                  <div key={index} className={`flex min-h-18.5 items-center gap-3 rounded-xl border p-3 ${player ? isDark ? 'border-blue-500/40 bg-blue-500/5' : 'border-blue-200 bg-blue-50' : isDark ? 'border-dashed border-slate-700 bg-slate-950/30' : 'border-dashed border-slate-300 bg-slate-50'}`}>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${player ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-500'}`}>{index + 1}</span>
                    {player ? (
                      <><div className="min-w-0 flex-1"><div className={`truncate text-sm font-semibold ${heading}`}>{player.player_name}</div><div className={`truncate text-xs ${muted}`}>{formatRole(player)} · {isOverseas(player) ? 'Overseas' : 'Indian'}</div></div><button onClick={() => removeImpact(player)} title="Remove Impact Player" className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"><Trash2 size={16} /></button></>
                    ) : <span className={`text-sm ${muted}`}>+ Add eligible player</span>}
                  </div>
                )
              })}
            </div>
            <div className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <span className={muted}>Indian: {impactIndianCount} · Overseas: {impactOverseasCount}</span>
              <span className={muted}>{impactSlotsRemaining} slot(s) remaining</span>
            </div>
          </section>

          <section className={`${card} p-4`}>
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-500"><CheckCircle2 size={17} /> Lineup validation</div>
            <div className={`mt-2 space-y-1 text-xs ${muted}`}>
              <p>{lineup.xi.length === XI_LIMIT ? '✓ Playing XI has 11 players.' : `• Select ${XI_LIMIT - lineup.xi.length} more player(s) to complete the XI.`}</p>
              <p>{overseasCount <= OVERSEAS_XI_LIMIT ? '✓ Overseas limit in the XI is satisfied.' : '✕ The XI exceeds the overseas limit.'}</p>
              <p>{overseasCount >= 4
                ? impactOverseasCount === 0 ? '✓ Impact options contain Indian players only.' : '✕ Impact options must all be Indian.'
                : impactOverseasCount <= 1 && impactIndianCount <= 4 ? '✓ Impact options follow the 4 Indian + 1 overseas limit.' : '✕ Impact options exceed the allowed nationality mix.'}</p>
              <p>{impactPlayers.length === IMPACT_LIMIT ? '✓ All 5 Impact Player options are selected.' : `• Select ${IMPACT_LIMIT - impactPlayers.length} more eligible Impact Player(s), if required.`}</p>
            </div>
          </section>
        </div>
      </div>

      {notice && (
        <div className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-700'}`}>
          <span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}

      <p className={`text-xs ${muted}`}>
        Your lineup is saved in this browser for each team. Auction-purchased players are loaded from the same results CSV used by Auction Summary. The five Impact Player options follow the nationality rule shown above.
      </p>
    </div>
  )
}
