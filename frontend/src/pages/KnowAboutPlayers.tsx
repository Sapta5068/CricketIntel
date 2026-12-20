import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowDownAZ,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Download,
  Filter,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react'

type Theme = 'dark' | 'light'

type PlayerCategory = 'Retained' | 'Auction Pool'

interface Player {
  playerNo: number
  name: string
  age: number
  team: string
  category: PlayerCategory
  retentionSalary: string
  role: string
  country: string
  battingStyle: string
  bowlingStyle: string
  matches: string
  overview: string
  scoutingAssessment: string
  researchNote: string
}

interface KnowAboutPlayersProps {
  theme: Theme
  globalSearchQuery: string
  onGlobalSearchChange: (value: string) => void
}

type CategoryFilter = 'All Players' | 'Retained Players' | 'Auction Pool'

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const RETAINED_CSV_PATH =
  `${API_BASE_URL}/api/players/retained-profiles-csv`

const AUCTION_CSV_PATH =
  `${API_BASE_URL}/api/players/auction-profiles-csv`

// ==================================================
// CSV PARSER
// ==================================================

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    const next = text[i + 1]

    if (char === '"') {
      if (inQuotes && next === '"') {
        field += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      row.push(field)
      field = ''
    } else if (
      (char === '\n' || char === '\r') &&
      !inQuotes
    ) {
      if (char === '\r' && next === '\n') {
        i += 1
      }

      row.push(field)

      if (row.some((value) => value.trim() !== '')) {
        rows.push(row)
      }

      row = []
      field = ''
    } else {
      field += char
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)

    if (row.some((value) => value.trim() !== '')) {
      rows.push(row)
    }
  }

  return rows
}

// ==================================================
// CSV HEADER HELPERS
// ==================================================

function normalizeHeader(header: string): string {
  return header
    .trim()
    .replace(/^\uFEFF/, '')
    .toLowerCase()
}

function getCSVValue(
  values: string[],
  headers: string[],
  columnName: string,
): string {
  const index = headers.indexOf(
    normalizeHeader(columnName),
  )

  return index >= 0
    ? values[index]?.trim() ?? ''
    : ''
}

// ==================================================
// RETAINED PLAYERS CSV PARSER
// ==================================================

function parseRetainedPlayers(csv: string): Player[] {
  const rows = parseCSV(csv)

  if (rows.length < 2) return []

  const headers = rows[0].map(normalizeHeader)

  const required = [
    'player number',
    'team',
    'player name',
    'age',
    'role',
    'overview',
    'scouting assessment',
  ]

  const missing = required.filter(
    (header) => !headers.includes(header),
  )

  if (missing.length > 0) {
    throw new Error(
      `Retained CSV is missing columns: ${missing.join(', ')}`,
    )
  }

  return rows
    .slice(1)
    .map((values) => {
      const playerNo = Number(
        getCSVValue(values, headers, 'Player Number'),
      )

      return {
        playerNo,
        name: getCSVValue(values, headers, 'Player Name'),
        age:
          Number(getCSVValue(values, headers, 'Age')) || 0,
        team: getCSVValue(values, headers, 'Team'),
        category: 'Retained' as const,
        retentionSalary: '',
        role:
          getCSVValue(values, headers, 'Role') ||
          'Not specified',
        country: '',
        battingStyle: '',
        bowlingStyle: '',
        matches: '',
        overview: getCSVValue(values, headers, 'Overview'),
        scoutingAssessment: getCSVValue(
          values,
          headers,
          'Scouting Assessment',
        ),
        researchNote: '',
      }
    })
    .filter(
      (player) =>
        player.name &&
        Number.isFinite(player.playerNo),
    )
}

// ==================================================
// AUCTION POOL CSV PARSER
// ==================================================

function parseAuctionPlayers(csv: string): Player[] {
  const rows = parseCSV(csv)

  if (rows.length < 2) return []

  const headers = rows[0].map(normalizeHeader)

  const required = [
    'player no.',
    'player name',
    'age',
    'role',
    'scouting assessment',
  ]

  const missing = required.filter(
    (header) => !headers.includes(header),
  )

  if (missing.length > 0) {
    throw new Error(
      `Auction CSV is missing columns: ${missing.join(', ')}`,
    )
  }

  return rows
    .slice(1)
    .map((values) => {
      const playerNo = Number(
        getCSVValue(values, headers, 'Player No.'),
      )

      return {
        playerNo,
        name: getCSVValue(values, headers, 'Player Name'),
        age:
          Number(getCSVValue(values, headers, 'Age')) || 0,
        team: 'Auction Pool',
        category: 'Auction Pool' as const,
        retentionSalary: '',
        role:
          getCSVValue(values, headers, 'Role') ||
          'Not specified',
        country: '',
        battingStyle: '',
        bowlingStyle: '',
        matches: '',
        overview: '',
        scoutingAssessment: getCSVValue(
          values,
          headers,
          'Scouting Assessment',
        ),
        researchNote: '',
      }
    })
    .filter(
      (player) =>
        player.name &&
        Number.isFinite(player.playerNo),
    )
}

// ==================================================
// SALARY SORTING HELPER
// ==================================================

function getSalaryValue(salary: string): number {
  const cleaned = salary.replace(/[^0-9.-]/g, '')
  const value = Number(cleaned)

  return Number.isFinite(value) ? value : 0
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function KnowAboutPlayers({
  theme,
  globalSearchQuery,
  onGlobalSearchChange,
}: KnowAboutPlayersProps) {
  const isDark = theme === 'dark'

  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>('All Players')

  const [roleFilter, setRoleFilter] =
    useState('All Roles')

  const [teamFilter, setTeamFilter] =
    useState('All Teams')

  const [sortBy, setSortBy] = useState<
    'number' | 'name' | 'salary'
  >('number')

  const [sortDirection, setSortDirection] =
    useState<'asc' | 'desc'>('asc')

  const [selectedPlayer, setSelectedPlayer] =
    useState<Player | null>(null)

  // ==================================================
  // LOAD BOTH CSV FILES
  // ==================================================

  useEffect(() => {
    const controller = new AbortController()

    const loadPlayers = async () => {
      try {
        setLoading(true)
        setError('')

        const [retainedResponse, auctionResponse] =
          await Promise.all([
            fetch(RETAINED_CSV_PATH, {
              signal: controller.signal,
            }),
            fetch(AUCTION_CSV_PATH, {
              signal: controller.signal,
            }),
          ])

        if (!retainedResponse.ok) {
          throw new Error(
            `Could not load retained players CSV (HTTP ${retainedResponse.status}).`,
          )
        }

        if (!auctionResponse.ok) {
          throw new Error(
            `Could not load auction pool CSV (HTTP ${auctionResponse.status}).`,
          )
        }

        const [retainedCSV, auctionCSV] =
          await Promise.all([
            retainedResponse.text(),
            auctionResponse.text(),
          ])

        const retainedPlayers =
          parseRetainedPlayers(retainedCSV)

        const auctionPlayers =
          parseAuctionPlayers(auctionCSV)

        if (
          retainedPlayers.length === 0 ||
          auctionPlayers.length === 0
        ) {
          throw new Error(
            `One or both CSV files contain no readable player records. Retained: ${retainedPlayers.length}, Auction: ${auctionPlayers.length}.`,
          )
        }

        const combinedPlayers = [
          ...retainedPlayers,
          ...auctionPlayers,
        ]

        if (!controller.signal.aborted) {
          setPlayers(combinedPlayers)
        }
      } catch (caught: unknown) {
        if (
          caught instanceof Error &&
          caught.name === 'AbortError'
        ) {
          return
        }

        if (!controller.signal.aborted) {
          setError(
            caught instanceof Error
              ? caught.message
              : 'An unexpected error occurred while loading player profiles.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadPlayers()

    return () => controller.abort()
  }, [])

  // ==================================================
  // PLAYER COUNTS
  // ==================================================

  const retainedPlayers = useMemo(
    () =>
      players.filter(
        (player) => player.category === 'Retained',
      ),
    [players],
  )

  const auctionPlayers = useMemo(
    () =>
      players.filter(
        (player) => player.category === 'Auction Pool',
      ),
    [players],
  )

  // ==================================================
  // FILTER OPTIONS
  // ==================================================

  const roles = useMemo(
    () => [
      'All Roles',
      ...Array.from(
        new Set(players.map((player) => player.role)),
      ).sort(),
    ],
    [players],
  )

  const teams = useMemo(
    () => [
      'All Teams',
      ...Array.from(
        new Set(
          players
            .filter(
              (player) => player.category === 'Retained',
            )
            .map((player) => player.team),
        ),
      ).sort(),
    ],
    [players],
  )

  // ==================================================
  // FILTER AND SORT PLAYERS
  // ==================================================

  const filteredPlayers = useMemo(() => {
    const query = globalSearchQuery.trim().toLowerCase()

    const result = players.filter((player) => {
      const matchesCategory =
        categoryFilter === 'All Players' ||
        (categoryFilter === 'Retained Players' &&
          player.category === 'Retained') ||
        (categoryFilter === 'Auction Pool' &&
          player.category === 'Auction Pool')

      const matchesRole =
        roleFilter === 'All Roles' ||
        player.role === roleFilter

      const matchesTeam =
        teamFilter === 'All Teams' ||
        player.team === teamFilter

      const searchable = [
        player.name,
        player.team,
        player.category,
        player.role,
        player.age,
        player.country,
        player.battingStyle,
        player.bowlingStyle,
        player.matches,
        player.retentionSalary,
        player.overview,
        player.scoutingAssessment,
        player.researchNote,
      ]
        .join(' ')
        .toLowerCase()

      return (
        matchesCategory &&
        matchesRole &&
        matchesTeam &&
        (!query || searchable.includes(query))
      )
    })

    result.sort((a, b) => {
      const comparison =
        sortBy === 'name'
          ? a.name.localeCompare(b.name)
          : sortBy === 'salary'
            ? getSalaryValue(a.retentionSalary) -
              getSalaryValue(b.retentionSalary)
            : a.playerNo - b.playerNo

      return sortDirection === 'asc'
        ? comparison
        : -comparison
    })

    return result
  }, [
    players,
    categoryFilter,
    roleFilter,
    teamFilter,
    globalSearchQuery,
    sortBy,
    sortDirection,
  ])

  // ==================================================
  // SORT HANDLER
  // ==================================================

  const toggleSort = (
    field: 'number' | 'name' | 'salary',
  ) => {
    if (sortBy === field) {
      setSortDirection((current) =>
        current === 'asc' ? 'desc' : 'asc',
      )
    } else {
      setSortBy(field)
      setSortDirection('asc')
    }
  }

  // ==================================================
  // CATEGORY HANDLER
  // ==================================================

  const handleCategoryChange = (
    category: CategoryFilter,
  ) => {
    setCategoryFilter(category)
    setTeamFilter('All Teams')
    setRoleFilter('All Roles')
  }

  // ==================================================
  // THEME CLASSES
  // ==================================================

  const card = isDark
    ? 'border-slate-800 bg-[#101a2b]'
    : 'border-slate-200 bg-white'

  const muted = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const input = isDark
    ? 'border-slate-700 bg-[#0b1423] text-slate-100 placeholder:text-slate-500'
    : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <section
        className={`relative overflow-hidden rounded-2xl border p-6 sm:p-8 ${card}`}
      >
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
              <Sparkles size={14} />
              IPL 2027 PLAYER INTELLIGENCE
            </div>

            <h1
              className={`text-2xl font-bold tracking-tight sm:text-3xl ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Know About Players
            </h1>

            <p className={`mt-2 max-w-2xl text-sm leading-6 ${muted}`}>
              Explore retained and auction pool player profiles,
              team information, playing roles and professional
              scouting assessments.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href={RETAINED_CSV_PATH}
              download="IPL_2027_Retained_Players.csv"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
            >
              <Download size={16} />
              Retained CSV
            </a>

            <a
              href={AUCTION_CSV_PATH}
              download="IPL_2027_Auction_Pool.csv"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
            >
              <Download size={16} />
              Auction CSV
            </a>
          </div>
        </div>
      </section>

      {/* STATISTICS */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className={`rounded-xl border p-4 ${card}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${muted}`}>
            <Users size={15} />
            Total players
          </div>

          <div className={`mt-2 text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {loading ? '—' : players.length}
          </div>

          <p className={`mt-1 text-xs ${muted}`}>
            Combined player database
          </p>
        </div>

        <div className={`rounded-xl border p-4 ${card}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${muted}`}>
            <CheckCircle2 size={15} />
            Retained players
          </div>

          <div className="mt-2 text-2xl font-bold text-emerald-400">
            {loading ? '—' : retainedPlayers.length}
          </div>

          <p className={`mt-1 text-xs ${muted}`}>
            Retained across IPL teams
          </p>
        </div>

        <div className={`rounded-xl border p-4 ${card}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${muted}`}>
            <BookOpen size={15} />
            Auction pool
          </div>

          <div className="mt-2 text-2xl font-bold text-blue-400">
            {loading ? '—' : auctionPlayers.length}
          </div>

          <p className={`mt-1 text-xs ${muted}`}>
            Registered auction players
          </p>
        </div>

        <div className={`rounded-xl border p-4 ${card}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold ${muted}`}>
            <Filter size={15} />
            Matching results
          </div>

          <div className={`mt-2 text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {loading ? '—' : filteredPlayers.length}
          </div>

          <p className={`mt-1 text-xs ${muted}`}>
            Players after current filters
          </p>
        </div>
      </section>

      {/* CATEGORY TABS */}

      {!loading && !error && (
        <section className={`rounded-2xl border p-2 ${card}`}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                'All Players',
                'Retained Players',
                'Auction Pool',
              ] as CategoryFilter[]
            ).map((category) => {
              const active = categoryFilter === category

              const count =
                category === 'All Players'
                  ? players.length
                  : category === 'Retained Players'
                    ? retainedPlayers.length
                    : auctionPlayers.length

              return (
                <button
                  type="button"
                  key={category}
                  onClick={() => handleCategoryChange(category)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    active
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : isDark
                        ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{category}</span>

                  <span
                    className={`rounded-lg px-2 py-1 text-xs ${
                      active
                        ? 'bg-white/20 text-white'
                        : isDark
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* SEARCH AND FILTERS */}

      {players.length > 0 && (
        <section className={`rounded-2xl border p-4 sm:p-5 ${card}`}>
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${muted}`}
                size={17}
              />

              <input
                value={globalSearchQuery}
                onChange={(event) =>
                  onGlobalSearchChange(event.target.value)
                }
                placeholder="Search player, team, role or scouting assessment..."
                aria-label="Search player profiles"
                className={`h-11 w-full rounded-xl border pl-10 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${input}`}
              />

              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => onGlobalSearchChange('')}
                  aria-label="Clear search"
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${muted}`}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <select
              value={teamFilter}
              onChange={(event) =>
                setTeamFilter(event.target.value)
              }
              aria-label="Filter by team"
              className={`h-11 rounded-xl border px-3 text-sm outline-none focus:border-blue-500 ${input}`}
            >
              {teams.map((team) => (
                <option key={team} value={team}>
                  {team}
                </option>
              ))}
            </select>

            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value)
              }
              aria-label="Filter by player role"
              className={`h-11 rounded-xl border px-3 text-sm outline-none focus:border-blue-500 ${input}`}
            >
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {/* LOADING */}

      {loading && (
        <div className={`rounded-2xl border p-12 text-center ${card}`}>
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-blue-500/20 border-t-blue-500" />

          <p className={`mt-4 text-sm ${muted}`}>
            Loading retained and auction pool player profiles...
          </p>
        </div>
      )}

      {/* ERROR */}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6">
          <div className="flex items-center gap-2 font-semibold text-rose-400">
            <AlertCircle size={18} />
            Unable to load player profiles
          </div>

          <p className={`mt-2 text-sm ${muted}`}>
            {error}
          </p>

          <p className={`mt-2 text-xs ${muted}`}>
            Check that both retained-player and auction-pool
            CSV endpoints are working and their column names
            match the expected format.
          </p>
        </div>
      )}

      {/* PLAYER DIRECTORY */}

      {!loading && !error && (
        <section className={`overflow-hidden rounded-2xl border ${card}`}>
          <div
            className={`flex flex-col justify-between gap-2 border-b px-5 py-4 sm:flex-row sm:items-center ${
              isDark
                ? 'border-slate-800'
                : 'border-slate-200'
            }`}
          >
            <div>
              <h2 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {categoryFilter === 'All Players'
                  ? 'Complete player directory'
                  : categoryFilter === 'Retained Players'
                    ? 'Retained player directory'
                    : 'Auction pool directory'}
              </h2>

              <p className={`mt-1 text-xs ${muted}`}>
                Showing {filteredPlayers.length} of{' '}
                {categoryFilter === 'All Players'
                  ? players.length
                  : categoryFilter === 'Retained Players'
                    ? retainedPlayers.length
                    : auctionPlayers.length}{' '}
                players
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleSort('number')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-white/5'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUpDown size={14} />
                Player no.
              </button>

              <button
                type="button"
                onClick={() => toggleSort('name')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-white/5'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowDownAZ size={14} />
                Name
              </button>

              <button
                type="button"
                onClick={() => toggleSort('salary')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-white/5'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUpDown size={14} />
                Retention salary
              </button>
            </div>
          </div>

          {filteredPlayers.length === 0 ? (
            <div className={`p-12 text-center text-sm ${muted}`}>
              No players match your search. Try another name,
              team or keyword.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-275 border-collapse text-left">
                <thead
                  className={
                    isDark
                      ? 'bg-[#0b1423]'
                      : 'bg-slate-50'
                  }
                >
                  <tr className={`text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                    <th className="px-4 py-3">No.</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Age</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Team / Status</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Scouting assessment</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPlayers.map((player) => (
                    <tr
                      key={`${player.category}-${player.playerNo}-${player.name}`}
                      className={`border-t transition ${
                        isDark
                          ? 'border-slate-800/80 hover:bg-white/2.5'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <td className={`px-4 py-4 text-xs font-semibold ${muted}`}>
                        {String(player.playerNo).padStart(3, '0')}
                      </td>

                      <td className={`px-4 py-4 text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {player.name}
                      </td>

                      <td className={`px-4 py-4 text-xs ${muted}`}>
                        {player.age || '—'}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                            player.category === 'Retained'
                              ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                              : 'border-blue-500/20 bg-blue-500/10 text-blue-400'
                          }`}
                        >
                          {player.category}
                        </span>
                      </td>

                      <td className={`px-4 py-4 text-xs font-semibold ${muted}`}>
                        {player.team}
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex whitespace-nowrap rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-400">
                          {player.role}
                        </span>
                      </td>

                      <td className={`max-w-90 px-4 py-4 text-xs leading-5 ${muted}`}>
                        <span className="line-clamp-3">
                          {player.scoutingAssessment || '—'}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPlayer(player)
                          }
                          className="whitespace-nowrap rounded-lg border border-blue-500/30 px-3 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/10"
                        >
                          View profile
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* FULL PLAYER PROFILE MODAL */}

      {selectedPlayer && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedPlayer(null)
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-profile-title"
            className={`max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${card}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  {selectedPlayer.category} · #{selectedPlayer.playerNo}
                </p>

                <h2
                  id="player-profile-title"
                  className={`mt-2 text-2xl font-bold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {selectedPlayer.name}
                </h2>

                <p className={`mt-1 text-sm ${muted}`}>
                  {selectedPlayer.team} · {selectedPlayer.role}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                aria-label="Close player profile"
                className={`rounded-lg p-2 ${muted} hover:bg-slate-500/10`}
              >
                <X size={19} />
              </button>
            </div>

            {/* PLAYER INFORMATION */}

            <div
              className={`mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2 ${
                isDark
                  ? 'border-slate-800'
                  : 'border-slate-200'
              }`}
            >
              <div>
                <p className={`text-xs ${muted}`}>
                  Player category
                </p>

                <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedPlayer.category}
                </p>
              </div>

              <div>
                <p className={`text-xs ${muted}`}>
                  Age
                </p>

                <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedPlayer.age || 'Not available'}
                </p>
              </div>

              <div>
                <p className={`text-xs ${muted}`}>
                  Team / Status
                </p>

                <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedPlayer.team}
                </p>
              </div>

              <div>
                <p className={`text-xs ${muted}`}>
                  Player role
                </p>

                <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedPlayer.role}
                </p>
              </div>

              {selectedPlayer.country && (
                <div>
                  <p className={`text-xs ${muted}`}>
                    Country
                  </p>

                  <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {selectedPlayer.country}
                  </p>
                </div>
              )}

              {selectedPlayer.retentionSalary && (
                <div>
                  <p className={`text-xs ${muted}`}>
                    Retention salary
                  </p>

                  <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    ₹{selectedPlayer.retentionSalary} Lakh
                  </p>
                </div>
              )}

              {selectedPlayer.battingStyle && (
                <div>
                  <p className={`text-xs ${muted}`}>
                    Batting style
                  </p>

                  <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {selectedPlayer.battingStyle}
                  </p>
                </div>
              )}

              {selectedPlayer.bowlingStyle && (
                <div>
                  <p className={`text-xs ${muted}`}>
                    Bowling style
                  </p>

                  <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {selectedPlayer.bowlingStyle}
                  </p>
                </div>
              )}

              {selectedPlayer.matches && (
                <div>
                  <p className={`text-xs ${muted}`}>
                    IPL matches
                  </p>

                  <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {selectedPlayer.matches}
                  </p>
                </div>
              )}
            </div>

            {/* PLAYER OVERVIEW */}

            {selectedPlayer.overview && (
              <div
                className={`mt-6 border-t pt-5 ${
                  isDark
                    ? 'border-slate-800'
                    : 'border-slate-200'
                }`}
              >
                <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Player overview
                </h3>

                <p className={`mt-3 text-sm leading-7 ${muted}`}>
                  {selectedPlayer.overview}
                </p>
              </div>
            )}

            {/* SCOUTING ASSESSMENT */}

            <div
              className={`mt-6 border-t pt-5 ${
                isDark
                  ? 'border-slate-800'
                  : 'border-slate-200'
              }`}
            >
              <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Scouting assessment
              </h3>

              <p className={`mt-3 text-sm leading-7 ${muted}`}>
                {selectedPlayer.scoutingAssessment ||
                  'No scouting assessment available.'}
              </p>
            </div>

            {/* RESEARCH NOTE */}

            {selectedPlayer.researchNote && (
              <div
                className={`mt-6 border-t pt-5 ${
                  isDark
                    ? 'border-slate-800'
                    : 'border-slate-200'
                }`}
              >
                <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Research note
                </h3>

                <p className={`mt-3 text-sm leading-7 ${muted}`}>
                  {selectedPlayer.researchNote}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedPlayer(null)}
              className="mt-7 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Close profile
            </button>
          </section>
        </div>
      )}
    </div>
  )
}