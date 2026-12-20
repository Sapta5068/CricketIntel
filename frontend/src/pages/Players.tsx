import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Users,
  UserCheck,
  UserMinus,
  ArrowRightLeft,
  Gavel,
  RefreshCw,
  IndianRupee,
  Globe,
  Filter,
  ChevronUp,
  ChevronDown,
  X,
  ShieldCheck,
  CircleUserRound,
  type LucideIcon,
} from 'lucide-react'

import { playerAPI, type AuctionPlayer } from '../services/api'
import StatCard from '../components/StatCard'

// ==================================================
// TYPES
// ==================================================

interface PlayersProps {
  theme: 'dark' | 'light'
  searchTarget?: {
    id: string
    label: string
    detail: string
    category: 'Page' | 'Team' | 'Player'
    page: string
    query?: string
    playerTab?: 'retained' | 'released' | 'traded' | 'auction'
    teamShort?: string
  } | null
}

interface PlayerRecord {
  team: string
  player_name: string
  status: string
  salary: number | null
  player_type?: string
  previous_team?: string | null
}

type AuctionRecord = AuctionPlayer
type TabType = 'retained' | 'released' | 'traded' | 'auction'
type SortDirection = 'asc' | 'desc'

interface SortConfig {
  key: string
  direction: SortDirection
}

// ==================================================
// IPL TEAMS
// ==================================================

const IPL_TEAMS = [
  { code: 'CSK', name: 'Chennai Super Kings', color: '#F9CD05' },
  { code: 'DC', name: 'Delhi Capitals', color: '#17479E' },
  { code: 'GT', name: 'Gujarat Titans', color: '#AAB7CF' },
  { code: 'KKR', name: 'Kolkata Knight Riders', color: '#7B2C91' },
  { code: 'LSG', name: 'Lucknow Super Giants', color: '#00AEEF' },
  { code: 'MI', name: 'Mumbai Indians', color: '#004BA0' },
  { code: 'PBKS', name: 'Punjab Kings', color: '#ED1B24' },
  { code: 'RR', name: 'Rajasthan Royals', color: '#EA1A85' },
  { code: 'RCB', name: 'Royal Challengers Bengaluru', color: '#EC1C24' },
  { code: 'SRH', name: 'Sunrisers Hyderabad', color: '#F26522' },
]

const TEAM_ALIASES: Record<string, string> = {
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

// ==================================================
// TRADED PLAYERS - PREVIOUS TEAM MAPPING
// ==================================================

const TRADED_PREVIOUS_TEAMS: Record<string, string> = {
  'Arshdeep Singh': 'PBKS',
  'Hardik Pandya': 'MI',
  'Harshal Patel': 'SRH',
  'Jack Edwards': 'SRH',
  'Khaleel Ahmed': 'CSK',
  'Kuldeep Yadav': 'DC',
  'Liam Livingstone': 'SRH',
  'Manimaran Siddharth': 'LSG',
  'Mohammed Shami': 'LSG',
  'Nathan Ellis': 'CSK',
  'Rishabh Pant': 'LSG',
  'Sam Curran': 'RR',
  'T. Natarajan': 'DC',
  'Zeeshan Ansari': 'SRH',
  'Gurnoor Brar': 'GT',
  'Suryansh Shedge': 'PBKS',
}

// ==================================================
// TABS
// ==================================================

const TABS: { id: TabType; label: string; icon: LucideIcon }[] = [
  { id: 'retained', label: 'Retained Players', icon: UserCheck },
  { id: 'released', label: 'Released Players', icon: UserMinus },
  { id: 'traded', label: 'Traded Players', icon: ArrowRightLeft },
  { id: 'auction', label: 'Auction Pool', icon: Gavel },
]

// ==================================================
// HELPER FUNCTIONS
// ==================================================

const normalizeTeamCode = (value?: string | null) => {
  const normalized = String(value ?? '').trim().toUpperCase()
  if (!normalized) return ''
  return TEAM_ALIASES[normalized] || normalized
}

const getTeamColor = (teamCode: string) => {
  const code = normalizeTeamCode(teamCode)
  return IPL_TEAMS.find((team) => team.code === code)?.color || '#64748b'
}

const getTeamName = (teamCode: string) => {
  const code = normalizeTeamCode(teamCode)
  return IPL_TEAMS.find((team) => team.code === code)?.name || teamCode || 'Unknown'
}

const formatSalary = (salary: number | null | undefined) => {
  if (salary === null || salary === undefined || !Number.isFinite(Number(salary))) return '—'
  return `₹${(Number(salary) / 100).toFixed(2)} Cr`
}

const formatPrice = (price: number | null | undefined) => {
  if (price === null || price === undefined || !Number.isFinite(Number(price))) return '—'
  return `₹${Number(price)} L`
}

const formatCategory = (value: string | null | undefined) => {
  if (!value) return '—'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const compareValues = (first: unknown, second: unknown) => {
  if (first === null || first === undefined || first === '') return second == null || second === '' ? 0 : 1
  if (second === null || second === undefined || second === '') return -1

  const firstNumber = Number(first)
  const secondNumber = Number(second)
  if (typeof first !== 'boolean' && typeof second !== 'boolean' && Number.isFinite(firstNumber) && Number.isFinite(secondNumber)) {
    return firstNumber - secondNumber
  }

  return String(first).localeCompare(String(second), undefined, { numeric: true, sensitivity: 'base' })
}

// ==================================================
// SORT HEADER COMPONENT
// ==================================================

interface SortHeaderProps {
  label: string
  sortKey: string
  activeKey: string
  direction: SortDirection
  onSort: (key: string) => void
  isDark: boolean
}

function SortHeader({ label, sortKey, activeKey, direction, onSort, isDark }: SortHeaderProps) {
  return (
    <th
      onClick={() => onSort(sortKey)}
      aria-sort={activeKey === sortKey ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`cursor-pointer whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
    >
      <span className="flex items-center gap-2">
        {label}
        {activeKey === sortKey && (direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
      </span>
    </th>
  )
}

// ==================================================
// TEAM BADGE COMPONENT
// ==================================================

function TeamBadge({ team }: { team: string }) {
  const teamColor = getTeamColor(team)
  const teamCode = normalizeTeamCode(team)

  return (
    <span className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold" style={{ color: teamColor, backgroundColor: `${teamColor}18` }}>
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: teamColor }} />
      {teamCode || team || '—'}
    </span>
  )
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function Players({ theme, searchTarget }: PlayersProps) {
  const [activeTab, setActiveTab] = useState<TabType>(
  searchTarget?.category === 'Player'
    ? searchTarget.playerTab ?? 'retained'
    : 'retained'
)

const [search, setSearch] = useState(
  searchTarget?.category === 'Player'
    ? searchTarget.query || searchTarget.label
    : ''
)

const [selectedTeam, setSelectedTeam] = useState(
  searchTarget?.category === 'Player'
    ? normalizeTeamCode(searchTarget.teamShort) || 'all'
    : 'all'
)

const [selectedStatus, setSelectedStatus] = useState('all')
const [selectedCountry, setSelectedCountry] = useState('all')
const [selectedSpecialism, setSelectedSpecialism] = useState('all')
const [selectedCategory, setSelectedCategory] = useState('all')
const [minPrice, setMinPrice] = useState('')
const [maxPrice, setMaxPrice] = useState('')
const [sortConfig, setSortConfig] = useState<SortConfig>({
  key: 'player_name',
  direction: 'asc',
})

// Track the last global-search target processed.
const [lastSearchTargetId, setLastSearchTargetId] = useState<string | null>(null)

if (
  searchTarget?.category === 'Player' &&
  searchTarget.id !== lastSearchTargetId
) {
  setLastSearchTargetId(searchTarget.id)
  setActiveTab(searchTarget.playerTab ?? 'retained')
  setSearch(searchTarget.query || searchTarget.label || '')
  setSelectedTeam(normalizeTeamCode(searchTarget.teamShort) || 'all')
  setSelectedStatus('all')
  setSelectedCountry('all')
  setSelectedSpecialism('all')
  setSelectedCategory('all')
  setMinPrice('')
  setMaxPrice('')
  setSortConfig({ key: 'player_name', direction: 'asc' })
}

  // ----------------------------------------------
  // THEME
  // ----------------------------------------------

  const isDark = theme === 'dark'
  const cardClass = isDark ? 'bg-[#111827] border border-slate-800' : 'bg-white border border-slate-200'
  const primaryText = isDark ? 'text-slate-100' : 'text-slate-900'
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'
  const inputClass = isDark
    ? 'bg-[#0b1220] border-slate-700 text-slate-200 placeholder:text-slate-500'
    : 'bg-white border-slate-300 text-slate-800 placeholder:text-slate-400'
  const hoverClass = isDark ? 'hover:bg-slate-800/70' : 'hover:bg-slate-50'

  // ----------------------------------------------
  // PLAYER QUERIES
  // ----------------------------------------------

  const queryOptions = {
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  } as const

  const retainedQuery = useQuery({ queryKey: ['players', 'retained'], queryFn: () => playerAPI.getRetained(), ...queryOptions })
  const releasedQuery = useQuery({ queryKey: ['players', 'released'], queryFn: () => playerAPI.getReleased(), ...queryOptions })
  const tradedQuery = useQuery({ queryKey: ['players', 'traded'], queryFn: () => playerAPI.getTraded(), ...queryOptions })
  const auctionQuery = useQuery({ queryKey: ['players', 'auction'], queryFn: () => playerAPI.getAuctionPlayers(), ...queryOptions })
  const auctionSummaryQuery = useQuery({ queryKey: ['players', 'auction-summary'], queryFn: () => playerAPI.getAuctionSummary(), ...queryOptions })

  // ----------------------------------------------
  // PLAYER DATA
  // ----------------------------------------------

  const retainedPlayers = useMemo<PlayerRecord[]>(() => retainedQuery.data?.players ?? [], [retainedQuery.data])
  const releasedPlayers = useMemo<PlayerRecord[]>(() => releasedQuery.data?.players ?? [], [releasedQuery.data])
  const tradedPlayers = useMemo<PlayerRecord[]>(() => tradedQuery.data?.players ?? [], [tradedQuery.data])
  const auctionPlayers = useMemo<AuctionRecord[]>(() => auctionQuery.data?.players ?? [], [auctionQuery.data])

  // ----------------------------------------------
  // AUCTION FILTER OPTIONS
  // ----------------------------------------------

  const countries = useMemo(() => Array.from(new Set(auctionPlayers.map((player) => player.country).filter((value): value is string => Boolean(value)))).sort(), [auctionPlayers])
  const specialisms = useMemo(() => Array.from(new Set(auctionPlayers.map((player) => player.specialism).filter((value): value is string => Boolean(value)))).sort(), [auctionPlayers])
  const categories = useMemo(() => Array.from(new Set(auctionPlayers.map((player) => player.player_category).filter((value): value is string => Boolean(value)))).sort(), [auctionPlayers])

  // ----------------------------------------------
  // FILTERED SQUAD PLAYERS
  // ----------------------------------------------

  const currentSquadPlayers = useMemo(() => {
    const players = activeTab === 'retained' ? retainedPlayers : activeTab === 'released' ? releasedPlayers : activeTab === 'traded' ? tradedPlayers : []
    const normalizedSearch = search.trim().toLowerCase()

    return players.filter((player) => {
      const matchesSearch = String(player.player_name ?? '').toLowerCase().includes(normalizedSearch)
      const matchesTeam = selectedTeam === 'all' || normalizeTeamCode(player.team) === normalizeTeamCode(selectedTeam)
      const matchesStatus = selectedStatus === 'all' || String(player.status ?? '').toLowerCase() === selectedStatus.toLowerCase()
      return matchesSearch && matchesTeam && matchesStatus
    })
  }, [activeTab, retainedPlayers, releasedPlayers, tradedPlayers, search, selectedTeam, selectedStatus])

  // ----------------------------------------------
  // FILTERED AUCTION PLAYERS
  // ----------------------------------------------

  const filteredAuctionPlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    const minimum = minPrice === '' ? null : Number(minPrice)
    const maximum = maxPrice === '' ? null : Number(maxPrice)

    return auctionPlayers.filter((player) => {
      const matchesSearch = String(player.player_name ?? '').toLowerCase().includes(normalizedSearch)
      const matchesCountry = selectedCountry === 'all' || player.country === selectedCountry
      const matchesSpecialism = selectedSpecialism === 'all' || player.specialism === selectedSpecialism
      const matchesCategory = selectedCategory === 'all' || player.player_category === selectedCategory
      const price = Number(player.reserve_price_lakh)
      const hasValidPrice = Number.isFinite(price)
      const matchesMinPrice = minimum === null || (hasValidPrice && price >= minimum)
      const matchesMaxPrice = maximum === null || (hasValidPrice && price <= maximum)
      return matchesSearch && matchesCountry && matchesSpecialism && matchesCategory && matchesMinPrice && matchesMaxPrice
    })
  }, [auctionPlayers, search, selectedCountry, selectedSpecialism, selectedCategory, minPrice, maxPrice])

  // ----------------------------------------------
  // SORTED PLAYER DATA
  // ----------------------------------------------

  const sortedSquadPlayers = useMemo(() => {
    const players = [...currentSquadPlayers]
    players.sort((a, b) => {
      const comparison = compareValues(a[sortConfig.key as keyof PlayerRecord], b[sortConfig.key as keyof PlayerRecord])
      return sortConfig.direction === 'asc' ? comparison : -comparison
    })
    return players
  }, [currentSquadPlayers, sortConfig])

  const sortedAuctionPlayers = useMemo(() => {
    const players = [...filteredAuctionPlayers]
    players.sort((a, b) => {
      const comparison = compareValues(a[sortConfig.key as keyof AuctionRecord], b[sortConfig.key as keyof AuctionRecord])
      return sortConfig.direction === 'asc' ? comparison : -comparison
    })
    return players
  }, [filteredAuctionPlayers, sortConfig])

  // ----------------------------------------------
  // SORT HANDLER
  // ----------------------------------------------

  const handleSort = (key: string) => {
    setSortConfig((previous) => ({ key, direction: previous.key === key && previous.direction === 'asc' ? 'desc' : 'asc' }))
  }

  // ----------------------------------------------
  // RESET FILTERS
  // ----------------------------------------------

  const resetFilters = () => {
    setSearch('')
    setSelectedTeam('all')
    setSelectedStatus('all')
    setSelectedCountry('all')
    setSelectedSpecialism('all')
    setSelectedCategory('all')
    setMinPrice('')
    setMaxPrice('')
    setSortConfig({ key: 'player_name', direction: 'asc' })
  }

  const changeTab = (tab: TabType) => {
    setActiveTab(tab)
    resetFilters()
  }

  // ----------------------------------------------
  // LOADING AND ERROR STATES
  // ----------------------------------------------

  const currentQuery = activeTab === 'retained' ? retainedQuery : activeTab === 'released' ? releasedQuery : activeTab === 'traded' ? tradedQuery : auctionQuery
  const isLoading = currentQuery.isLoading
  const isError = currentQuery.isError
  const refetchCurrent = currentQuery.refetch

  const refreshCurrentData = async () => {
    await refetchCurrent()
    if (activeTab === 'auction') await auctionSummaryQuery.refetch()
  }

  // ----------------------------------------------
  // STATISTICS
  // ----------------------------------------------

  const retainedCount = retainedPlayers.length
  const releasedCount = releasedPlayers.length
  const tradedCount = tradedPlayers.length
  const auctionCount = auctionPlayers.length
  const overseasCount = auctionPlayers.filter((player) => {
    const country = String(player.country ?? '').trim().toLowerCase()
    return country !== '' && country !== 'india' && country !== 'indian'
  }).length

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className={`text-2xl font-bold ${primaryText}`}>Players Directory</h1>
          <p className={`mt-1 text-sm ${mutedText}`}>Explore IPL 2027 retained, released, traded and auction players.</p>
        </div>
        <button onClick={refreshCurrentData} disabled={isLoading || currentQuery.isFetching} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
          <RefreshCw size={16} className={currentQuery.isFetching ? 'animate-spin' : ''} />
          Refresh Data
        </button>
      </div>

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Retained Players" value={retainedCount} subtitle="Players retained by franchises" icon={UserCheck} theme={theme} accent="green" />
        <StatCard title="Released Players" value={releasedCount} subtitle="Players released by franchises" icon={UserMinus} theme={theme} accent="orange" />
        <StatCard title="Traded Players" value={tradedCount} subtitle="Players marked as traded" icon={ArrowRightLeft} theme={theme} accent="purple" />
        <StatCard title="Auction Pool" value={auctionCount} subtitle="Players registered for auction" icon={Gavel} theme={theme} accent="blue" />
      </div>

      {/* PLAYER TABS */}
      <div className={`${cardClass} rounded-xl p-2`}>
        <div className="flex gap-2 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button key={tab.id} onClick={() => changeTab(tab.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : `${mutedText} ${hoverClass}`}`}>
                <Icon size={17} />
                {tab.label}
                <span className={`rounded-md px-2 py-0.5 text-xs ${isActive ? 'bg-white/20 text-white' : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>
                  {tab.id === 'retained' ? retainedCount : tab.id === 'released' ? releasedCount : tab.id === 'traded' ? tradedCount : auctionCount}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* FILTER SECTION */}
      <div className={`${cardClass} rounded-xl p-5`}>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2"><Filter size={18} className="text-blue-500" /><h3 className={`font-semibold ${primaryText}`}>Search & Filters</h3></div>
          <button onClick={resetFilters} className="flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-400"><X size={14} />Reset Filters</button>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <Search size={17} className={`absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search player name..." className={`w-full rounded-lg border py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 ${inputClass}`} />
          </div>
          {activeTab !== 'auction' ? (
            <>
              <select value={selectedTeam} onChange={(event) => setSelectedTeam(event.target.value)} className={`rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500 ${inputClass}`}>
                <option value="all">All Teams</option>
                {IPL_TEAMS.map((team) => <option key={team.code} value={team.code}>{team.code} - {team.name}</option>)}
              </select>
              <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)} className={`rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500 ${inputClass}`}>
                <option value="all">All Status</option><option value="Capped">Capped</option><option value="Uncapped">Uncapped</option><option value="Overseas">Overseas</option>
              </select>
            </>
          ) : (
            <>
              <select value={selectedCountry} onChange={(event) => setSelectedCountry(event.target.value)} className={`rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500 ${inputClass}`}>
                <option value="all">All Countries</option>{countries.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
              <select value={selectedSpecialism} onChange={(event) => setSelectedSpecialism(event.target.value)} className={`rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500 ${inputClass}`}>
                <option value="all">All Specialisms</option>{specialisms.map((specialism) => <option key={specialism} value={specialism}>{specialism}</option>)}
              </select>
              <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className={`rounded-lg border px-3 py-3 text-sm outline-none focus:border-blue-500 ${inputClass}`}>
                <option value="all">All Categories</option>{categories.map((category) => <option key={category} value={category}>{formatCategory(category)}</option>)}
              </select>
            </>
          )}
        </div>
        {activeTab === 'auction' && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative"><IndianRupee size={16} className={`absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} /><input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="Minimum reserve price (₹ Lakh)" className={`w-full rounded-lg border py-3 pl-9 pr-3 text-sm outline-none focus:border-blue-500 ${inputClass}`} /></div>
            <div className="relative"><IndianRupee size={16} className={`absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} /><input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Maximum reserve price (₹ Lakh)" className={`w-full rounded-lg border py-3 pl-9 pr-3 text-sm outline-none focus:border-blue-500 ${inputClass}`} /></div>
          </div>
        )}
        {activeTab === 'auction' && minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice) && <p className="mt-2 text-xs text-red-500">Minimum price cannot be greater than maximum price.</p>}
      </div>

      {/* AUCTION SUMMARY */}
      {activeTab === 'auction' && auctionSummaryQuery.data && (
        <div className={`${cardClass} rounded-xl p-5`}>
          <div className="mb-4 flex items-center justify-between"><h3 className={`font-semibold ${primaryText}`}>Auction Pool Overview</h3><span className={`text-xs ${mutedText}`}>Reserve price in INR Lakh</span></div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-blue-500/10 p-4"><p className="text-sm text-blue-500">Total Auction Players</p><p className={`mt-2 text-2xl font-bold ${primaryText}`}>{auctionSummaryQuery.data.total_auction_players}</p></div>
            <div className="rounded-lg bg-purple-500/10 p-4"><p className="text-sm text-purple-500">Overseas Players</p><p className={`mt-2 text-2xl font-bold ${primaryText}`}>{overseasCount}</p></div>
          </div>
        </div>
      )}

      {/* PLAYER TABLE */}
      <div className={`${cardClass} overflow-hidden rounded-xl`}>
        <div className="flex flex-col justify-between gap-2 border-b border-slate-700/30 p-5 sm:flex-row sm:items-center">
          <div><h3 className={`text-lg font-bold ${primaryText}`}>{activeTab === 'retained' ? 'Retained Players' : activeTab === 'released' ? 'Released Players' : activeTab === 'traded' ? 'Traded Players' : 'IPL 2027 Auction Pool'}</h3><p className={`mt-1 text-xs ${mutedText}`}>Showing {activeTab === 'auction' ? sortedAuctionPlayers.length : sortedSquadPlayers.length} records</p></div>
          <div className={`text-xs ${mutedText}`}>{activeTab === 'auction' ? 'Reserve prices are not final auction prices' : 'Player salary values are shown in Crore'}</div>
        </div>

        {isLoading && <div className="flex flex-col items-center justify-center py-16"><RefreshCw size={28} className="animate-spin text-blue-500" /><p className={`mt-3 text-sm ${mutedText}`}>Loading player data...</p></div>}

        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center px-5 py-16"><div className="rounded-full bg-red-500/10 p-4"><X size={25} className="text-red-500" /></div><h3 className={`mt-4 font-semibold ${primaryText}`}>Unable to load player data</h3><p className={`mt-2 text-center text-sm ${mutedText}`}>Please check your backend connection and try again.</p><button onClick={() => refetchCurrent()} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Try Again</button></div>
        )}

        {!isLoading && !isError && activeTab !== 'auction' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-212.5">
              <thead className={isDark ? 'bg-[#0b1220]' : 'bg-slate-50'}><tr>
                <SortHeader label="Player Name" sortKey="player_name" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                {activeTab === 'traded' && <SortHeader label="Previous Team" sortKey="previous_team" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />}
                <SortHeader label="Current Team" sortKey="team" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Player Status" sortKey="status" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Salary" sortKey="salary" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
              </tr></thead>
              <tbody>
                {sortedSquadPlayers.map((player, index) => {
                  const previousTeam = TRADED_PREVIOUS_TEAMS[player.player_name] || player.previous_team || ''
                  return (
                    <tr key={`${player.player_name}-${player.team}-${index}`} className={`border-t border-slate-700/20 transition ${hoverClass}`}>
                      <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-blue-500/10 p-2"><CircleUserRound size={19} className="text-blue-500" /></div><span className={`text-sm font-semibold ${primaryText}`}>{player.player_name}</span></div></td>
                      {activeTab === 'traded' && <td className="px-5 py-4">{previousTeam ? <div className="flex flex-col items-start gap-1"><TeamBadge team={previousTeam} /><span className={`text-xs ${mutedText}`}>{getTeamName(previousTeam)}</span></div> : <span className={`text-sm ${mutedText}`}>Not specified</span>}</td>}
                      <td className="px-5 py-4"><div className="flex flex-col items-start gap-1"><TeamBadge team={player.team} /><span className={`text-xs ${mutedText}`}>{getTeamName(player.team)}</span></div></td>
                      <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${player.status?.toLowerCase() === 'capped' ? 'bg-green-500/10 text-green-500' : player.status?.toLowerCase() === 'overseas' ? 'bg-purple-500/10 text-purple-500' : 'bg-orange-500/10 text-orange-500'}`}>{player.status || '—'}</span></td>
                      <td className={`px-5 py-4 text-sm font-semibold ${primaryText}`}>{formatSalary(player.salary)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {sortedSquadPlayers.length === 0 && <div className="py-16 text-center"><Users size={32} className={`mx-auto ${mutedText}`} /><h3 className={`mt-3 font-semibold ${primaryText}`}>No players found</h3><p className={`mt-1 text-sm ${mutedText}`}>Try changing your search or filters.</p></div>}
          </div>
        )}

        {!isLoading && !isError && activeTab === 'auction' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-312.5">
              <thead className={isDark ? 'bg-[#0b1220]' : 'bg-slate-50'}><tr>
                <SortHeader label="Player" sortKey="player_name" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Country" sortKey="country" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Age" sortKey="age" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Specialism" sortKey="specialism" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Previous IPL Team" sortKey="ipl_2026_team" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="IPL Matches" sortKey="ipl_matches" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Category" sortKey="player_category" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
                <SortHeader label="Reserve Price" sortKey="reserve_price_lakh" activeKey={sortConfig.key} direction={sortConfig.direction} onSort={handleSort} isDark={isDark} />
              </tr></thead>
              <tbody>
                {sortedAuctionPlayers.map((player, index) => (
                  <tr key={`${player.list_sr_no ?? index}-${player.player_name}`} className={`border-t border-slate-700/20 transition ${hoverClass}`}>
                    <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-blue-500/10 p-2"><CircleUserRound size={18} className="text-blue-500" /></div><div><p className={`text-sm font-semibold ${primaryText}`}>{player.player_name}</p><p className={`mt-1 text-xs ${mutedText}`}>List No. {player.list_sr_no ?? '—'}</p></div></div></td>
                    <td className="px-5 py-4"><span className={`flex items-center gap-2 text-sm ${primaryText}`}><Globe size={15} className={mutedText} />{player.country || '—'}</span></td>
                    <td className={`px-5 py-4 text-sm ${primaryText}`}>{player.age ?? '—'}</td>
                    <td className="px-5 py-4"><span className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-500">{player.specialism || '—'}</span></td>
                    <td className={`px-5 py-4 text-sm ${primaryText}`}>{player.ipl_2026_team || '—'}</td>
                    <td className={`px-5 py-4 text-sm ${primaryText}`}>{player.ipl_matches ?? '—'}</td>
                    <td className={`px-5 py-4 text-sm ${primaryText}`}>{formatCategory(player.player_category)}</td>
                    <td className="px-5 py-4"><span className="font-bold text-green-500">{formatPrice(player.reserve_price_lakh)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {sortedAuctionPlayers.length === 0 && <div className="py-16 text-center"><Gavel size={32} className={`mx-auto ${mutedText}`} /><h3 className={`mt-3 font-semibold ${primaryText}`}>No auction players found</h3><p className={`mt-1 text-sm ${mutedText}`}>Try changing your search or filters.</p></div>}
          </div>
        )}
      </div>

      {/* FOOTER NOTE */}
      <div className={`flex items-start gap-3 rounded-xl p-4 ${isDark ? 'bg-blue-500/5 border border-blue-500/20' : 'bg-blue-50 border border-blue-100'}`}>
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-blue-500" />
        <p className={`text-xs leading-5 ${mutedText}`}>Player information is sourced from the IPL 2027 datasets. Retained and released player salaries represent previous contract values. Auction reserve prices represent listed base prices, not final auction selling prices.</p>
      </div>
    </div>
  )
}
