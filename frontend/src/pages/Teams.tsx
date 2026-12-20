import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Users,
  Wallet,
  Globe,
  UserCheck,
  UserMinus,
  ShieldCheck,
  CircleDollarSign,
  ArrowUpRight,
  RefreshCw,
  Trophy,
  ChevronRight,
  IndianRupee,
  ArrowLeftRight,
} from 'lucide-react'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'

import { teamAPI, playerAPI } from '../services/api'

type Theme = 'dark' | 'light'

type PlayerFilter = 'All' | 'Retained' | 'Released' | 'Traded'

interface TeamFinancialSummary {
  total_money_spent: number
  retention_deduction: number
  salary_cap_available: number
  total_budget: number
}

interface Team {
  team_short: string
  team_name: string
  retained_players: number
  released_players: number
  financial_summary?: TeamFinancialSummary
}

interface Player {
  team: string
  previous_team?: string
  player_name: string
  status: string
  salary: number | null
  player_type: 'Retained' | 'Released' | 'Traded'
}

interface SalaryPlayer {
  team?: string
  team_short?: string
  previous_team?: string
  salary?: number | string | null
  price?: number | string | null
}

interface RetainedSalaryChartItem {
  team: string
  teamName: string
  retainedAmount: number
  tradedAmount: number
  amount: number
  percentage: number
  color: string
}

interface TeamPlayersResponse {
  team_short: string
  team_name: string
  total_players: number
  retained_players: number
  released_players: number
  traded_players?: number
  salary_unit: string
  players: Player[]
}

interface TeamsResponse {
  season: number
  total_teams: number
  teams: Team[]
}

interface SquadCompositionItem {
  name: string
  value: number
  color: string
}

interface TeamSearchTarget {
  id: string
  label: string
  detail: string
  category: 'Page' | 'Team' | 'Player'
  page: string
  query?: string
  playerTab?: 'retained' | 'released' | 'traded' | 'auction'
  teamShort?: string
}

interface TeamsProps {
  theme: 'dark' | 'light'
  searchTarget?: TeamSearchTarget | null
}

// ==================================================
// TEAM COLORS
// ==================================================

const TEAM_COLORS: Record<string, string> = {
  CSK: '#F9CD05',
  DC: '#17479E',
  GT: '#AAB7CF',
  KKR: '#A78BFA',
  LSG: '#00AEEF',
  MI: '#004BA0',
  PBKS: '#ED1B24',
  RR: '#EA1A85',
  RCB: '#EC1C24',
  SRH: '#F26522',
}

const TEAM_BACKGROUNDS: Record<string, string> = {
  CSK: 'rgba(249, 205, 5, 0.12)',
  DC: 'rgba(23, 71, 158, 0.12)',
  GT: 'rgba(148, 163, 184, 0.15)',
  KKR: 'rgba(124, 58, 237, 0.12)',
  LSG: 'rgba(0, 174, 239, 0.12)',
  MI: 'rgba(0, 75, 160, 0.12)',
  PBKS: 'rgba(237, 27, 36, 0.12)',
  RR: 'rgba(234, 26, 133, 0.12)',
  RCB: 'rgba(236, 28, 36, 0.12)',
  SRH: 'rgba(242, 101, 34, 0.12)',
}

// ==================================================
// CONFIRMED IPL 2027 FINANCIAL DATA
// All values are INR Crore.
// ==================================================

const TEAM_FINANCIALS: Record<string, TeamFinancialSummary> = {
  CSK: {
    total_money_spent: 99.95,
    retention_deduction: 2,
    salary_cap_available: 28.05,
    total_budget: 130,
  },

  DC: {
    total_money_spent: 85,
    retention_deduction: 5.5,
    salary_cap_available: 39.5,
    total_budget: 130,
  },

  GT: {
    total_money_spent: 120.95,
    retention_deduction: 0,
    salary_cap_available: 9.05,
    total_budget: 130,
  },

  KKR: {
    total_money_spent: 82.35,
    retention_deduction: 6,
    salary_cap_available: 41.65,
    total_budget: 130,
  },

  LSG: {
    total_money_spent: 79.15,
    retention_deduction: 0,
    salary_cap_available: 50.85,
    total_budget: 130,
  },

  MI: {
    total_money_spent: 97.4,
    retention_deduction: 0,
    salary_cap_available: 32.6,
    total_budget: 130,
  },

  PBKS: {
    total_money_spent: 104.4,
    retention_deduction: 0,
    salary_cap_available: 25.6,
    total_budget: 130,
  },

  RR: {
    total_money_spent: 102.95,
    retention_deduction: 0,
    salary_cap_available: 27.05,
    total_budget: 130,
  },

  RCB: {
    total_money_spent: 115.85,
    retention_deduction: 0,
    salary_cap_available: 14.15,
    total_budget: 130,
  },

  SRH: {
    total_money_spent: 89.85,
    retention_deduction: 0,
    salary_cap_available: 40.15,
    total_budget: 130,
  },
}

const SQUAD_COLORS = {
  capped: '#3B82F6',
  uncapped: '#F59E0B',
  overseas: '#A78BFA',
  remaining: '#64748B',
}

const getTeamColor = (teamShort: string) =>
  TEAM_COLORS[teamShort] ?? '#3B82F6'

const getTeamBackground = (teamShort: string) =>
  TEAM_BACKGROUNDS[teamShort] ?? 'rgba(59, 130, 246, 0.12)'

function formatCrore(value: number | undefined | null) {
  return `₹${(value ?? 0).toFixed(2)} Cr`
}

function normalizeTeamCode(value: string | undefined | null): string {
  const normalized = (value ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '')
  const aliases: Record<string, string> = {
    CHENNAISUPERKINGS: 'CSK',
    DELHICAPITALS: 'DC',
    GUJARATTITANS: 'GT',
    KOLKATANIGHTRIDERS: 'KKR',
    LUCKNOWSUPERGIANTS: 'LSG',
    MUMBAIINDIANS: 'MI',
    PUNJABKINGS: 'PBKS',
    RAJASTHANROYALS: 'RR',
    ROYALCHALLENGERSBENGALURU: 'RCB',
    ROYALCHALLENGERSBANGALORE: 'RCB',
    SUNRISERSHYDERABAD: 'SRH',
  }
  return aliases[normalized] ?? normalized
}

function formatLakh(value: number | undefined | null) {
  if (value === null || value === undefined) return '—'

  return `₹${value.toLocaleString('en-IN')} L`
}

// ==================================================
// SALARY RESPONSE EXTRACTION
// ==================================================

function extractSalaryPlayers(
  response: unknown,
): SalaryPlayer[] {
  if (Array.isArray(response)) {
    return response as SalaryPlayer[]
  }

  if (!response || typeof response !== 'object') {
    return []
  }

  const result = response as Record<string, unknown>

  const possibleKeys = [
    'players',
    'data',
    'results',
    'items',
    'records',
    'retained_players',
    'traded_players',
  ]

  for (const key of possibleKeys) {
    const value = result[key]

    if (Array.isArray(value)) {
      return value as SalaryPlayer[]
    }
  }

  return []
}

// ==================================================
// SECTION TITLE
// ==================================================

function SectionTitle({
  title,
  subtitle,
  theme,
}: {
  title: string
  subtitle: string
  theme: Theme
}) {
  return (
    <div>
      <h2
        className={`text-lg font-bold ${
          theme === 'dark' ? 'text-white' : 'text-slate-900'
        }`}
      >
        {title}
      </h2>

      <p
        className={`mt-1 text-xs ${
          theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        {subtitle}
      </p>
    </div>
  )
}

// ==================================================
// TEAM CARD
// ==================================================

function TeamCard({
  team,
  selected,
  onClick,
  theme,
}: {
  team: Team
  selected: boolean
  onClick: () => void
  theme: Theme
}) {
  const isDark = theme === 'dark'
  const color = getTeamColor(team.team_short)

  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-1 ${
        isDark
          ? 'border-slate-800 bg-[#111b2c] hover:border-slate-600'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-lg'
      } ${
        selected ? 'ring-2 ring-offset-2 ring-offset-transparent' : ''
      }`}
      style={{
        borderColor: selected ? color : undefined,
        boxShadow: selected ? `0 0 0 1px ${color}30` : undefined,
      }}
    >
      <div
        className="absolute left-0 top-0 h-1 w-full"
        style={{ backgroundColor: color }}
      />

      <div className="flex items-center justify-between gap-2">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold"
          style={{
            color,
            backgroundColor: getTeamBackground(team.team_short),
          }}
        >
          {team.team_short}
        </div>

        {selected ? (
          <span
            className="rounded-full px-2.5 py-1 text-[10px] font-bold"
            style={{
              color,
              backgroundColor: getTeamBackground(team.team_short),
            }}
          >
            SELECTED
          </span>
        ) : (
          <ChevronRight
            size={17}
            className={
              isDark
                ? 'text-slate-600 group-hover:text-slate-300'
                : 'text-slate-400 group-hover:text-slate-700'
            }
          />
        )}
      </div>

      <div className="mt-4">
        <h3 className="text-sm font-extrabold leading-5" style={{ color }}>
          {team.team_name}
        </h3>

        <p
          className={`mt-1 text-[11px] ${
            isDark ? 'text-slate-500' : 'text-slate-400'
          }`}
        >
          IPL 2027
        </p>
      </div>

      <div
        className={`mt-4 grid grid-cols-2 gap-2 border-t pt-3 ${
          isDark ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div>
          <p
            className={`text-[10px] ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            Retained
          </p>

          <p
            className={`mt-1 text-lg font-extrabold ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {team.retained_players}
          </p>
        </div>

        <div>
          <p
            className={`text-[10px] ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            Released
          </p>

          <p
            className={`mt-1 text-lg font-extrabold ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {team.released_players}
          </p>
        </div>
      </div>

      <div
        className="mt-3 flex items-center justify-between rounded-lg px-3 py-2"
        style={{ backgroundColor: getTeamBackground(team.team_short) }}
      >
        <span
          className={`text-[10px] font-semibold ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          Remaining purse
        </span>

        <span className="text-xs font-extrabold" style={{ color }}>
          {formatCrore(team.financial_summary?.salary_cap_available)}
        </span>
      </div>
    </button>
  )
}

// ==================================================
// SUMMARY CARD
// ==================================================

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  theme,
  accent,
}: {
  title: string
  value: string
  subtitle: string
  icon: typeof Users
  theme: Theme
  accent: string
}) {
  const isDark = theme === 'dark'

  return (
    <div
      className={`rounded-2xl border p-4 ${
        isDark
          ? 'border-slate-800 bg-[#111b2c]'
          : 'border-slate-200 bg-white shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between">
        <p
          className={`text-xs font-medium ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {title}
        </p>

        <div
          className="flex h-9 w-9 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${accent}18`, color: accent }}
        >
          <Icon size={18} />
        </div>
      </div>

      <h3
        className={`mt-3 text-2xl font-extrabold tracking-tight ${
          isDark ? 'text-white' : 'text-slate-900'
        }`}
      >
        {value}
      </h3>

      <p
        className={`mt-1 text-[11px] ${
          isDark ? 'text-slate-500' : 'text-slate-400'
        }`}
      >
        {subtitle}
      </p>
    </div>
  )
}

// ==================================================
// RETAINED + TRADED SALARY DONUT CHART
// ==================================================

function RetainedSalaryChart({
  data,
  total,
  theme,
}: {
  data: RetainedSalaryChartItem[]
  total: number
  theme: Theme
}) {
  const isDark = theme === 'dark'

  const tooltipStyle = {
    backgroundColor: isDark ? '#111b2c' : '#ffffff',
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    borderRadius: '12px',
    color: isDark ? '#ffffff' : '#0f172a',
    padding: '10px 12px',
  }

  if (data.length === 0) {
    return (
      <div className="flex min-h-65 items-center justify-center">
        <p
          className={`text-sm ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          No retained or traded salary data available.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
      <div className="relative mx-auto h-70 w-full max-w-95">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.filter((entry) => entry.retainedAmount > 0)}
              dataKey="retainedAmount"
              nameKey="teamName"
              cx="50%"
              cy="50%"
              innerRadius="48%"
              outerRadius="66%"
              paddingAngle={2}
              stroke="none"
              cornerRadius={3}
            >
              {data
                .filter((entry) => entry.retainedAmount > 0)
                .map((entry) => (
                  <Cell
                    key={`retained-${entry.team}`}
                    fill={entry.color}
                    stroke="none"
                  />
                ))}
            </Pie>

            <Pie
              data={data.filter((entry) => entry.tradedAmount > 0)}
              dataKey="tradedAmount"
              nameKey="teamName"
              cx="50%"
              cy="50%"
              innerRadius="73%"
              outerRadius="91%"
              paddingAngle={2}
              strokeWidth={1.5}
              cornerRadius={3}
            >
              {data
                .filter((entry) => entry.tradedAmount > 0)
                .map((entry) => (
                  <Cell
                    key={`traded-${entry.team}`}
                    fill={entry.color}
                    stroke={entry.color}
                    strokeDasharray="4 3"
                    strokeWidth={1.5}
                  />
                ))}
            </Pie>

            <Tooltip
              formatter={(value, _name, item) => [
                formatCrore(Number(value)),
                item?.dataKey === 'tradedAmount'
                  ? 'Traded salary'
                  : 'Retained salary',
              ]}
              contentStyle={tooltipStyle}
              itemStyle={{
                color: isDark ? '#e2e8f0' : '#334155',
                fontSize: 12,
              }}
              labelStyle={{
                color: isDark ? '#ffffff' : '#0f172a',
                fontWeight: 700,
                marginBottom: 4,
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p
            className={`text-[10px] font-bold uppercase tracking-widest ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Total Salary
          </p>

          <p
            className={`mt-2 text-2xl font-extrabold tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {formatCrore(total)}
          </p>

          <p
            className={`mt-1 text-[10px] ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            Retained + Traded
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {data.map((entry) => (
          <div
            key={entry.team}
            className={`rounded-xl border px-3 py-3 ${
              isDark
                ? 'border-slate-800 bg-[#0b1423]'
                : 'border-slate-100 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />

                <div className="min-w-0">
                  <p
                    className={`text-xs font-extrabold ${
                      isDark ? 'text-white' : 'text-slate-800'
                    }`}
                  >
                    {entry.team}
                  </p>

                  <p
                    className={`truncate text-[10px] ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {entry.teamName}
                  </p>
                </div>
              </div>

              <p
                className={`shrink-0 text-xs font-extrabold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {formatCrore(entry.amount)}
              </p>
            </div>

            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Retained
                </span>

                <span
                  className={`text-[10px] font-semibold ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {formatCrore(entry.retainedAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span
                  className={`flex items-center gap-1.5 text-[10px] ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  <span
                    className="inline-block w-3 border-t-2 border-dashed"
                    style={{ borderColor: entry.color }}
                  />
                  Traded
                </span>

                <span
                  className={`text-[10px] font-semibold ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {formatCrore(entry.tradedAmount)}
                </span>
              </div>

              <div
                className={`mt-2 flex justify-between border-t pt-2 ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <span
                  className={`text-[10px] ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  Share of total
                </span>

                <span
                  className={`text-[10px] font-bold ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {entry.percentage.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ==================================================
// SQUAD COMPOSITION DONUT CHART
// ==================================================

function SquadCompositionChart({
  data,
  retainedCount,
  theme,
  teamColor,
  isLoading,
}: {
  data: SquadCompositionItem[]
  retainedCount: number
  theme: Theme
  teamColor: string
  isLoading: boolean
}) {
  const isDark = theme === 'dark'

  const tooltipStyle = {
    backgroundColor: isDark ? '#111b2c' : '#ffffff',
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    borderRadius: '12px',
    color: isDark ? '#ffffff' : '#0f172a',
    padding: '10px 12px',
  }

  const legendText = isDark ? 'text-slate-300' : 'text-slate-600'

  if (isLoading) {
    return (
      <div className="flex min-h-65 items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={24}
            className="mx-auto animate-spin text-blue-500"
          />

          <p className={`mt-3 text-xs ${legendText}`}>
            Loading squad composition...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="relative mx-auto h-60 w-full max-w-70">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={68}
              outerRadius={98}
              paddingAngle={3}
              stroke="none"
              cornerRadius={4}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={entry.color}
                  stroke="none"
                />
              ))}
            </Pie>

            <Tooltip
              formatter={(value, name) => [
                `${Number(value)} players`,
                String(name),
              ]}
              contentStyle={tooltipStyle}
              itemStyle={{
                color: isDark ? '#e2e8f0' : '#334155',
                fontSize: 12,
              }}
              labelStyle={{
                color: isDark ? '#ffffff' : '#0f172a',
                fontWeight: 700,
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p
            className={`text-[10px] font-bold uppercase tracking-widest ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Squad Filled
          </p>

          <p
            className="mt-1 text-3xl font-extrabold tracking-tight"
            style={{ color: teamColor }}
          >
            {retainedCount}
            <span
              className={`text-base font-semibold ${
                isDark ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              /25
            </span>
          </p>

          <p
            className={`mt-1 text-[10px] ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            Current squad players
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {data.map((entry) => (
          <div
            key={entry.name}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-3 ${
              isDark
                ? 'border-slate-800 bg-[#0b1423]'
                : 'border-slate-100 bg-slate-50'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
              />

              <span
                className={`truncate text-[11px] font-semibold ${legendText}`}
              >
                {entry.name}
              </span>
            </div>

            <span
              className={`text-sm font-extrabold ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {entry.value}
            </span>
          </div>
        ))}
      </div>

      <div
        className={`mt-4 rounded-xl border p-3 ${
          isDark
            ? 'border-slate-800 bg-[#0b1423]'
            : 'border-slate-100 bg-slate-50'
        }`}
      >
        <p className={`text-[10px] leading-5 ${legendText}`}>
          <span className="font-bold" style={{ color: teamColor }}>
            Squad calculation:
          </span>{' '}
          Capped, Uncapped and Overseas are mutually exclusive categories
          for the current squad (retained plus incoming traded players).
          Remaining represents vacant places in the 25-player squad limit.
        </p>
      </div>
    </div>
  )
}

// ==================================================
// MAIN TEAMS COMPONENT
// ==================================================

export default function Teams({
  theme,
  searchTarget,
}: TeamsProps) {
  const isDark = theme === 'dark'

  const [selectedTeam, setSelectedTeam] = useState('CSK')

  const [playerFilter, setPlayerFilter] =
    useState<PlayerFilter>('All')

  const [searchQuery, setSearchQuery] = useState('')
  const [lastAppliedSearchKey, setLastAppliedSearchKey] =
    useState<string | null>(null)


  // ==================================================
  // API QUERIES
  // ==================================================

  const teamsQuery = useQuery<TeamsResponse>({
    queryKey: ['teams'],
    queryFn: teamAPI.getAll,
  })

  const playersQuery = useQuery<TeamPlayersResponse>({
    queryKey: ['team-players', selectedTeam],
    queryFn: () => playerAPI.getTeamPlayers(selectedTeam),
    enabled: Boolean(selectedTeam),
  })

  const retainedSalaryQuery = useQuery<unknown>({
    queryKey: ['all-retained-player-salaries'],
    queryFn: () => playerAPI.getRetained(),
  })

  const tradedSalaryQuery = useQuery<unknown>({
    queryKey: ['all-traded-player-salaries'],
    queryFn: () => playerAPI.getTraded(),
  })

  // ==================================================
  // TEAM DATA + FINANCIAL OVERRIDE
  // ==================================================

  const teams = useMemo(
    () =>
      (teamsQuery.data?.teams ?? []).map((team) => ({
        ...team,
        financial_summary:
          TEAM_FINANCIALS[team.team_short] ??
          team.financial_summary,
      })),
    [teamsQuery.data?.teams],
  )

  const selectedTeamData = teams.find(
    (team) => team.team_short.toUpperCase() === selectedTeam.toUpperCase(),
  )

  // ==================================================
  // GLOBAL SEARCH INTEGRATION
  // ==================================================

  const searchTargetKey = searchTarget
    ? [
        searchTarget.id,
        searchTarget.category,
        searchTarget.page,
        searchTarget.teamShort ?? '',
        searchTarget.playerTab ?? '',
        searchTarget.query ?? '',
        searchTarget.label,
      ].join('|')
    : null

  useEffect(() => {
    if (
      !searchTarget ||
      searchTarget.page !== 'Teams' ||
      teams.length === 0 ||
      searchTargetKey === lastAppliedSearchKey
    ) {
      return
    }

    // Defer state updates until after the effect has completed. This avoids
    // triggering a synchronous cascading render from inside the effect.
    const timeoutId = window.setTimeout(() => {
      if (searchTarget.category === 'Team') {
        const searchValue = (
          searchTarget.teamShort ||
          searchTarget.query ||
          searchTarget.label
        )
          .trim()
          .toLowerCase()

        const normalizedSearch = searchValue.replace(/\s+/g, '')

        const matchedTeam = teams.find(
          (team) =>
            team.team_short.toLowerCase() === searchValue ||
            team.team_name.toLowerCase() === searchValue ||
            team.team_short.toLowerCase() === normalizedSearch,
        )

        if (matchedTeam) {
          setSelectedTeam(matchedTeam.team_short)
          setPlayerFilter('All')
          setSearchQuery('')
          setLastAppliedSearchKey(searchTargetKey)
        }
      } else if (searchTarget.category === 'Player') {
        const targetTeam = normalizeTeamCode(searchTarget.teamShort)

        const matchedTeam = targetTeam
          ? teams.find((team) => team.team_short.toUpperCase() === targetTeam)
          : undefined

        if (!targetTeam || matchedTeam) {
          if (matchedTeam) {
            setSelectedTeam(matchedTeam.team_short)
          }

          const tab = searchTarget.playerTab

          if (tab === 'retained') {
            setPlayerFilter('Retained')
          } else if (tab === 'released') {
            setPlayerFilter('Released')
          } else if (tab === 'traded') {
            setPlayerFilter('Traded')
          } else {
            setPlayerFilter('All')
          }

          setSearchQuery(searchTarget.query || searchTarget.label)
          setLastAppliedSearchKey(searchTargetKey)
        }
      }
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [
    searchTargetKey,
    searchTarget,
    teams,
    lastAppliedSearchKey,
    setSelectedTeam,
    setPlayerFilter,
    setSearchQuery,
    setLastAppliedSearchKey,
  ])

  // ==================================================
  // SELECTED TEAM PLAYERS
  // ==================================================

  const players = useMemo(
    () => playersQuery.data?.players ?? [],
    [playersQuery.data?.players],
  )

  const retainedPlayers = useMemo(
    () => players.filter((player) => player.player_type === 'Retained'),
    [players],
  )

  const releasedPlayers = useMemo(
    () => players.filter((player) => player.player_type === 'Released'),
    [players],
  )

  const tradedPlayers = useMemo(
    () => players.filter((player) => player.player_type === 'Traded'),
    [players],
  )

  // ==================================================
  // SQUAD COMPOSITION
  // ==================================================

  const currentSquadPlayers = useMemo(() => {
    const uniquePlayers = new Map<string, Player>()

    for (const player of [...retainedPlayers, ...tradedPlayers]) {
      const key = player.player_name.trim().toLowerCase()
      if (key && !uniquePlayers.has(key)) uniquePlayers.set(key, player)
    }

    return Array.from(uniquePlayers.values())
  }, [retainedPlayers, tradedPlayers])

  const isOverseas = (player: Player) =>
    player.status?.trim().toLowerCase() === 'overseas'

  // These categories are mutually exclusive so the donut totals correctly.
  const overseasPlayers = currentSquadPlayers.filter(isOverseas)
  const cappedPlayers = currentSquadPlayers.filter(
    (player) => !isOverseas(player) && player.status?.trim().toLowerCase() === 'capped',
  )
  const uncappedPlayers = currentSquadPlayers.filter(
    (player) => !isOverseas(player) && player.status?.trim().toLowerCase() === 'uncapped',
  )

  const availableSquadSlots = Math.max(0, 25 - currentSquadPlayers.length)
  const availableOverseasSlots = Math.max(0, 8 - overseasPlayers.length)

  const squadCompositionData: SquadCompositionItem[] = [
    {
      name: 'Capped',
      value: cappedPlayers.length,
      color: SQUAD_COLORS.capped,
    },
    {
      name: 'Uncapped',
      value: uncappedPlayers.length,
      color: SQUAD_COLORS.uncapped,
    },
    {
      name: 'Overseas',
      value: overseasPlayers.length,
      color: SQUAD_COLORS.overseas,
    },
    {
      name: 'Remaining',
      value: availableSquadSlots,
      color: SQUAD_COLORS.remaining,
    },
  ]

  // ==================================================
  // PLAYER FILTERING
  // ==================================================

  const filteredPlayers = useMemo(() => {
    return players.filter((player) => {
      const matchesType =
        playerFilter === 'All' ||
        player.player_type?.toLowerCase() === playerFilter.toLowerCase()

      const matchesSearch = (player.player_name ?? '')
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase())

      return matchesType && matchesSearch
    })
  }, [players, playerFilter, searchQuery])

  // ==================================================
  // RETAINED + TRADED SALARY DATA
  // ==================================================

  const retainedSalaryPlayers = useMemo(
    () => extractSalaryPlayers(retainedSalaryQuery.data),
    [retainedSalaryQuery.data],
  )

  const tradedSalaryPlayers = useMemo(
    () => extractSalaryPlayers(tradedSalaryQuery.data),
    [tradedSalaryQuery.data],
  )

  const retainedSalaryData = useMemo(() => {
    const retainedByTeam = new Map<string, number>()
    const tradedByTeam = new Map<string, number>()

    for (const team of teams) {
      retainedByTeam.set(team.team_short, 0)
      tradedByTeam.set(team.team_short, 0)
    }

    // ----------------------------------------------
    // RETAINED PLAYER SALARIES
    // ----------------------------------------------

    for (const player of retainedSalaryPlayers) {
      const teamCode = normalizeTeamCode(player.team_short || player.team)

      if (!retainedByTeam.has(teamCode)) continue

      const salary = Number(player.salary)
      if (!Number.isFinite(salary) || salary <= 0) continue

      retainedByTeam.set(
        teamCode,
        (retainedByTeam.get(teamCode) ?? 0) + salary,
      )
    }

    // ----------------------------------------------
    // TRADED PLAYER SALARIES
    // ----------------------------------------------

    for (const player of tradedSalaryPlayers) {
      const teamCode = normalizeTeamCode(player.team_short || player.team)

      if (!tradedByTeam.has(teamCode)) continue

      const salary = Number(player.salary ?? player.price)
      if (!Number.isFinite(salary) || salary <= 0) continue

      tradedByTeam.set(
        teamCode,
        (tradedByTeam.get(teamCode) ?? 0) + salary,
      )
    }

    // ----------------------------------------------
    // TOTAL SALARY CALCULATIONS
    // ----------------------------------------------

    const totalRetainedLakh = Array.from(
      retainedByTeam.values(),
    ).reduce((sum, value) => sum + value, 0)

    const totalTradedLakh = Array.from(
      tradedByTeam.values(),
    ).reduce((sum, value) => sum + value, 0)

    const totalSalaryLakh =
      totalRetainedLakh + totalTradedLakh

    // ----------------------------------------------
    // PREPARE TEAM-WISE CHART DATA
    // ----------------------------------------------

    return teams
      .map((team) => {
        const retainedAmount =
          (retainedByTeam.get(team.team_short) ?? 0) / 100

        const tradedAmount =
          (tradedByTeam.get(team.team_short) ?? 0) / 100

        const amount = retainedAmount + tradedAmount

        const totalSalaryCrore = totalSalaryLakh / 100

        return {
          team: team.team_short,
          teamName: team.team_name,
          retainedAmount,
          tradedAmount,
          amount,

          percentage:
            totalSalaryCrore > 0
              ? (amount / totalSalaryCrore) * 100
              : 0,

          color: getTeamColor(team.team_short),
        }
      })
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount)
  }, [
    teams,
    retainedSalaryPlayers,
    tradedSalaryPlayers,
  ])

  const totalRetainedSalary = retainedSalaryData.reduce(
    (sum, team) => sum + team.retainedAmount,
    0,
  )

  const totalTradedSalary = retainedSalaryData.reduce(
    (sum, team) => sum + team.tradedAmount,
    0,
  )

  const totalCombinedSalary =
    totalRetainedSalary + totalTradedSalary

  // ==================================================
  // OVERALL TEAM CALCULATIONS
  // ==================================================

  const totalRetained = teams.reduce(
    (sum, team) => sum + team.retained_players,
    0,
  )

  const totalReleased = teams.reduce(
    (sum, team) => sum + team.released_players,
    0,
  )

  const totalRemainingPurse = teams.reduce(
    (sum, team) =>
      sum +
      (team.financial_summary?.salary_cap_available ?? 0),
    0,
  )

  const selectedColor = getTeamColor(selectedTeam)

  // ==================================================
  // THEME STYLES
  // ==================================================

  const cardClass = isDark
    ? 'border-slate-800 bg-[#111b2c]'
    : 'border-slate-200 bg-white shadow-sm'

  const mutedText = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const primaryText = isDark
    ? 'text-white'
    : 'text-slate-900'

  const inputClass = isDark
    ? 'border-slate-700 bg-[#0b1423] text-white placeholder:text-slate-500 focus:border-blue-500'
    : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-blue-500'

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (teamsQuery.isLoading) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-blue-500"
          />

          <p className={`mt-4 text-sm ${mutedText}`}>
            Loading IPL team information...
          </p>
        </div>
      </div>
    )
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (teamsQuery.isError) {
    return (
      <div className={`rounded-2xl border p-8 text-center ${cardClass}`}>
        <p className="font-semibold text-red-500">
          Unable to load team information.
        </p>

        <p className={`mt-2 text-sm ${mutedText}`}>
          Please check whether the backend server is running.
        </p>

        <button
          onClick={() => teamsQuery.refetch()}
          className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    )
  }

  // ==================================================
  // MAIN PAGE
  // ==================================================

  return (
    <div className="space-y-7">

      {/* PAGE INTRODUCTION */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Trophy size={20} className="text-yellow-500" />

            <h2 className={`text-xl font-extrabold ${primaryText}`}>
              IPL Franchises
            </h2>
          </div>

          <p className={`mt-1 text-sm ${mutedText}`}>
            Explore all 10 teams, their retained squads, releases and
            remaining auction purses.
          </p>
        </div>

        <div
          className={`inline-flex w-fit items-center gap-2 rounded-xl border px-4 py-2 ${
            isDark
              ? 'border-slate-800 bg-[#111b2c]'
              : 'border-slate-200 bg-white'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-green-500" />

          <span className={`text-xs font-semibold ${primaryText}`}>
            IPL 2027 Season
          </span>
        </div>
      </div>

      {/* OVERALL SUMMARY */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Teams"
          value={String(teams.length)}
          subtitle="Participating IPL franchises"
          icon={ShieldCheck}
          theme={theme}
          accent="#3B82F6"
        />

        <SummaryCard
          title="Retained Players"
          value={String(totalRetained)}
          subtitle="Players retained for IPL 2027"
          icon={UserCheck}
          theme={theme}
          accent="#10B981"
        />

        <SummaryCard
          title="Released Players"
          value={String(totalReleased)}
          subtitle="Players released by franchises"
          icon={UserMinus}
          theme={theme}
          accent="#F97316"
        />

        <SummaryCard
          title="Combined Remaining Purse"
          value={formatCrore(totalRemainingPurse)}
          subtitle="Available auction purse across teams"
          icon={Wallet}
          theme={theme}
          accent="#A78BFA"
        />
      </div>

      {/* TEAM DIRECTORY */}

      <section className="space-y-4">
        <SectionTitle
          title="Team Directory"
          subtitle="Select a franchise to explore its squad and financial position."
          theme={theme}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {teams.map((team) => (
            <TeamCard
              key={team.team_short}
              team={team}
              selected={selectedTeam === team.team_short}
              onClick={() => {
                setSelectedTeam(team.team_short)
                setPlayerFilter('All')
                setSearchQuery('')
              }}
              theme={theme}
            />
          ))}
        </div>
      </section>

      {/* RETAINED + TRADED SALARY DISTRIBUTION */}

      <section className={`rounded-2xl border p-5 sm:p-6 ${cardClass}`}>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <SectionTitle
            title="Retained & Traded Players – Team-wise Salary Distribution"
            subtitle="Comparison of retained-player and traded-player contract values across all 10 IPL franchises."
            theme={theme}
          />

          <div
            className={`w-fit rounded-lg px-3 py-2 text-[10px] font-bold ${
              isDark
                ? 'bg-blue-500/10 text-blue-400'
                : 'bg-blue-50 text-blue-700'
            }`}
          >
            IPL 2027 · INR Crore
          </div>
        </div>

        {/* CHART LEGEND */}

        <div className="mb-5 flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-blue-500" />

            <span className={`text-[11px] font-semibold ${mutedText}`}>
              Retained salary · Solid ring
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-5 border-t-2 border-dashed border-blue-500" />

            <span className={`text-[11px] font-semibold ${mutedText}`}>
              Traded salary · Dashed ring
            </span>
          </div>
        </div>

        {retainedSalaryQuery.isLoading ||
        tradedSalaryQuery.isLoading ? (
          <div className="flex min-h-65 items-center justify-center">
            <div className="text-center">
              <RefreshCw
                size={25}
                className="mx-auto animate-spin text-blue-500"
              />

              <p className={`mt-3 text-xs ${mutedText}`}>
                Calculating retained and traded salaries...
              </p>
            </div>
          </div>
        ) : retainedSalaryQuery.isError ||
          tradedSalaryQuery.isError ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-red-500">
              Unable to load salary distribution data.
            </p>

            <button
              onClick={() => {
                retainedSalaryQuery.refetch()
                tradedSalaryQuery.refetch()
              }}
              className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : (
          <RetainedSalaryChart
            data={retainedSalaryData}
            total={totalCombinedSalary}
            theme={theme}
          />
        )}

        {/* TOTALS */}

        {!retainedSalaryQuery.isLoading &&
          !tradedSalaryQuery.isLoading &&
          !retainedSalaryQuery.isError &&
          !tradedSalaryQuery.isError && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div
                className={`rounded-xl border p-3 ${
                  isDark
                    ? 'border-slate-800 bg-[#0b1423]'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <p className={`text-[10px] ${mutedText}`}>
                  Total Retained Salary
                </p>

                <p className={`mt-1 text-lg font-extrabold ${primaryText}`}>
                  {formatCrore(totalRetainedSalary)}
                </p>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  isDark
                    ? 'border-slate-800 bg-[#0b1423]'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <p className={`text-[10px] ${mutedText}`}>
                  Total Traded Salary
                </p>

                <p className={`mt-1 text-lg font-extrabold ${primaryText}`}>
                  {formatCrore(totalTradedSalary)}
                </p>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  isDark
                    ? 'border-slate-800 bg-[#0b1423]'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <p className={`text-[10px] ${mutedText}`}>
                  Combined Salary
                </p>

                <p className="mt-1 text-lg font-extrabold text-blue-500">
                  {formatCrore(totalCombinedSalary)}
                </p>
              </div>
            </div>
          )}

        <div
          className={`mt-5 rounded-xl border p-3 ${
            isDark
              ? 'border-slate-800 bg-[#0b1423]'
              : 'border-slate-100 bg-slate-50'
          }`}
        >
          <p className={`text-[10px] leading-5 ${mutedText}`}>
            <span className={`font-bold ${primaryText}`}>
              Calculation:
            </span>{' '}
            Retained and traded player salaries are calculated separately
            using their respective API records. Both are originally
            recorded in INR Lakh and converted into INR Crore. Traded
            players are attributed to their receiving/current team.
            Released players are excluded. The chart represents player
            contract values and is not a replacement for the official
            team purse figures.
          </p>
        </div>
      </section>

      {/* SELECTED TEAM DETAILS */}

      {selectedTeamData && (
        <section className="space-y-5">

          {/* TEAM HEADER */}

          <div className={`overflow-hidden rounded-2xl border ${cardClass}`}>
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: selectedColor }}
            />

            <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold"
                  style={{
                    color: selectedColor,
                    backgroundColor: getTeamBackground(selectedTeam),
                  }}
                >
                  {selectedTeam}
                </div>

                <div>
                  <p
                    className={`text-[10px] font-bold uppercase tracking-widest ${mutedText}`}
                  >
                    Selected Franchise
                  </p>

                  <h2
                    className="mt-1 text-xl font-extrabold sm:text-2xl"
                    style={{ color: selectedColor }}
                  >
                    {selectedTeamData.team_name}
                  </h2>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    IPL 2027 Squad Overview
                  </p>
                </div>
              </div>

              <div
                className="rounded-xl px-4 py-3"
                style={{
                  backgroundColor: getTeamBackground(selectedTeam),
                }}
              >
                <p className={`text-[10px] font-semibold ${mutedText}`}>
                  Remaining Auction Purse
                </p>

                <p
                  className="mt-1 text-2xl font-extrabold"
                  style={{ color: selectedColor }}
                >
                  {formatCrore(
                    selectedTeamData.financial_summary?.salary_cap_available,
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* TEAM STATISTICS */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Retained Players"
              value={String(selectedTeamData.retained_players)}
              subtitle="Current retained squad"
              icon={Users}
              theme={theme}
              accent="#10B981"
            />

            <SummaryCard
              title="Released Players"
              value={String(selectedTeamData.released_players)}
              subtitle="Players released"
              icon={UserMinus}
              theme={theme}
              accent="#F97316"
            />

            <SummaryCard
              title="Total Money Spent"
              value={formatCrore(
                selectedTeamData.financial_summary?.total_money_spent,
              )}
              subtitle="Reported team expenditure"
              icon={CircleDollarSign}
              theme={theme}
              accent="#3B82F6"
            />

            <SummaryCard
              title="Retention Deduction"
              value={formatCrore(
                selectedTeamData.financial_summary?.retention_deduction,
              )}
              subtitle="Applicable retention deduction"
              icon={IndianRupee}
              theme={theme}
              accent="#A78BFA"
            />
          </div>

          {/* FINANCIAL, SQUAD AND COMPOSITION */}

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

            {/* FINANCIAL SUMMARY */}

            <div className={`rounded-2xl border p-5 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-base font-bold ${primaryText}`}>
                    Financial Overview
                  </h3>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Team purse allocation
                  </p>
                </div>

                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: getTeamBackground(selectedTeam),
                    color: selectedColor,
                  }}
                >
                  <Wallet size={19} />
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`text-xs ${mutedText}`}>
                      Money Spent
                    </span>

                    <span className={`text-sm font-bold ${primaryText}`}>
                      {formatCrore(
                        selectedTeamData.financial_summary?.total_money_spent,
                      )}
                    </span>
                  </div>

                  <div
                    className={`h-2.5 overflow-hidden rounded-full ${
                      isDark ? 'bg-slate-800' : 'bg-slate-100'
                    }`}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          ((selectedTeamData.financial_summary?.total_money_spent ??
                            0) /
                            (selectedTeamData.financial_summary?.total_budget ||
                              130)) *
                            100,
                        )}%`,
                        backgroundColor: selectedColor,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className={`text-xs ${mutedText}`}>
                    Retention Deduction
                  </span>

                  <span className={`text-sm font-bold ${primaryText}`}>
                    {formatCrore(
                      selectedTeamData.financial_summary?.retention_deduction,
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className={`text-xs ${mutedText}`}>
                    Remaining Purse
                  </span>

                  <span
                    className="text-sm font-extrabold"
                    style={{ color: selectedColor }}
                  >
                    {formatCrore(
                      selectedTeamData.financial_summary?.salary_cap_available,
                    )}
                  </span>
                </div>

                <div
                  className={`flex items-center justify-between border-t pt-4 ${
                    isDark ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <span className={`text-xs font-semibold ${mutedText}`}>
                    Total Budget
                  </span>

                  <span className={`text-base font-extrabold ${primaryText}`}>
                    {formatCrore(
                      selectedTeamData.financial_summary?.total_budget,
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* SQUAD REQUIREMENTS */}

            <div className={`rounded-2xl border p-5 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-base font-bold ${primaryText}`}>
                    Squad Requirements
                  </h3>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Estimated remaining squad capacity
                  </p>
                </div>

                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: getTeamBackground(selectedTeam),
                    color: selectedColor,
                  }}
                >
                  <Users size={19} />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div
                  className={`rounded-xl p-4 ${
                    isDark ? 'bg-[#0b1423]' : 'bg-slate-50'
                  }`}
                >
                  <p className={`text-xs ${mutedText}`}>
                    Squad Slots Available
                  </p>

                  <p className={`mt-2 text-3xl font-extrabold ${primaryText}`}>
                    {availableSquadSlots}
                  </p>

                  <p className={`mt-1 text-[10px] ${mutedText}`}>
                    Out of 25 maximum
                  </p>
                </div>

                <div
                  className={`rounded-xl p-4 ${
                    isDark ? 'bg-[#0b1423]' : 'bg-slate-50'
                  }`}
                >
                  <p className={`text-xs ${mutedText}`}>
                    Overseas Slots Available
                  </p>

                  <p className={`mt-2 text-3xl font-extrabold ${primaryText}`}>
                    {availableOverseasSlots}
                  </p>

                  <p className={`mt-1 text-[10px] ${mutedText}`}>
                    Out of 8 maximum
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={15} className={mutedText} />

                    <span className={`text-xs ${mutedText}`}>
                      Retained Squad
                    </span>
                  </div>

                  <span className={`text-xs font-bold ${primaryText}`}>
                    {currentSquadPlayers.length}/25
                  </span>
                </div>

                <div
                  className={`h-2 overflow-hidden rounded-full ${
                    isDark ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{
                      width: `${Math.min(
                        100,
                        (currentSquadPlayers.length / 25) * 100,
                      )}%`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe size={15} className={mutedText} />

                    <span className={`text-xs ${mutedText}`}>
                      Overseas Squad
                    </span>
                  </div>

                  <span className={`text-xs font-bold ${primaryText}`}>
                    {overseasPlayers.length}/8
                  </span>
                </div>

                <div
                  className={`h-2 overflow-hidden rounded-full ${
                    isDark ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-purple-500"
                    style={{
                      width: `${Math.min(
                        100,
                        (overseasPlayers.length / 8) * 100,
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <p className={`mt-4 text-[10px] leading-5 ${mutedText}`}>
                Squad capacity is estimated using a maximum squad size of
                25 players and a maximum of 8 overseas players.
              </p>
            </div>

            {/* SQUAD COMPOSITION */}

            <div className={`rounded-2xl border p-5 ${cardClass}`}>
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <h3 className={`text-base font-bold ${primaryText}`}>
                    Squad Composition
                  </h3>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Current squad composition
                  </p>
                </div>

                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: getTeamBackground(selectedTeam),
                    color: selectedColor,
                  }}
                >
                  <CircleDollarSign size={19} />
                </div>
              </div>

              <SquadCompositionChart
                data={squadCompositionData}
                retainedCount={currentSquadPlayers.length}
                theme={theme}
                teamColor={selectedColor}
                isLoading={playersQuery.isLoading}
              />
            </div>
          </div>

          {/* PLAYER DIRECTORY */}

          <div className={`overflow-hidden rounded-2xl border ${cardClass}`}>
            <div className="border-b border-inherit p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h3 className={`text-base font-bold ${primaryText}`}>
                    Player Directory
                  </h3>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Retained, released and traded players of{' '}
                    <span
                      className="font-bold"
                      style={{ color: selectedColor }}
                    >
                      {selectedTeam}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative">
                    <Search
                      size={16}
                      className={`absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />

                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(event) =>
                        setSearchQuery(event.target.value)
                      }
                      placeholder="Search player..."
                      className={`h-10 w-full rounded-xl border pl-9 pr-3 text-xs outline-none transition-colors sm:w-52 ${inputClass}`}
                    />
                  </div>

                  <div
                    className={`flex flex-wrap items-center gap-1 rounded-xl border p-1 ${
                      isDark
                        ? 'border-slate-700 bg-[#0b1423]'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {(
                      ['All', 'Retained', 'Released', 'Traded'] as const
                    ).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setPlayerFilter(filter)}
                        className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors ${
                          playerFilter === filter
                            ? 'bg-blue-600 text-white'
                            : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* PLAYER COUNTS */}

              <div className="mt-4 flex flex-wrap gap-3">
                <span
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
                    isDark
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  Retained: {retainedPlayers.length}
                </span>

                <span
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
                    isDark
                      ? 'bg-orange-500/10 text-orange-400'
                      : 'bg-orange-50 text-orange-700'
                  }`}
                >
                  Released: {releasedPlayers.length}
                </span>

                <span
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
                    isDark
                      ? 'bg-blue-500/10 text-blue-400'
                      : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  Traded: {tradedPlayers.length}
                </span>

                <span
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
                    isDark
                      ? 'bg-slate-500/10 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Total Records: {players.length}
                </span>
              </div>
            </div>

            {/* PLAYER TABLE */}

            {playersQuery.isLoading ? (
              <div className="flex min-h-55 items-center justify-center">
                <RefreshCw
                  size={24}
                  className="animate-spin text-blue-500"
                />
              </div>
            ) : playersQuery.isError ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-red-500">
                  Unable to load this team's players.
                </p>

                <button
                  onClick={() => playersQuery.refetch()}
                  className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            ) : filteredPlayers.length === 0 ? (
              <div className="p-10 text-center">
                <Users size={28} className={`mx-auto ${mutedText}`} />

                <p className={`mt-3 text-sm font-semibold ${primaryText}`}>
                  No players found
                </p>

                <p className={`mt-1 text-xs ${mutedText}`}>
                  Try changing the search or filter.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-162.5 border-collapse text-left">
                  <thead>
                    <tr
                      className={
                        isDark ? 'bg-[#0b1423]' : 'bg-slate-50'
                      }
                    >
                      {[
                        'PLAYER',
                        'STATUS',
                        'PLAYER CATEGORY',
                        'SALARY / VALUE',
                      ].map((heading) => (
                        <th
                          key={heading}
                          className={`px-5 py-4 text-[10px] font-bold tracking-wider ${mutedText}`}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredPlayers.map((player, index) => {
                      const isRetained =
                        player.player_type === 'Retained'

                      const isReleased =
                        player.player_type === 'Released'

                      const isTraded =
                        player.player_type === 'Traded'

                      return (
                        <tr
                          key={`${player.team}-${player.player_name}-${player.player_type}`}
                          className={`border-t transition-colors ${
                            isDark
                              ? 'border-slate-800 hover:bg-white/2.5'
                              : 'border-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${
                                  isDark
                                    ? 'bg-slate-800 text-slate-300'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {index + 1}
                              </div>

                              <div>
                                <p
                                  className={`text-xs font-bold ${primaryText}`}
                                >
                                  {player.player_name}
                                </p>

                                <p
                                  className="mt-1 text-[10px] font-semibold"
                                  style={{ color: selectedColor }}
                                >
                                  {isTraded && player.previous_team
                                    ? `${player.previous_team} → ${player.team}`
                                    : player.team}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                player.status === 'Overseas'
                                  ? 'bg-purple-500/10 text-purple-400'
                                  : player.status === 'Capped'
                                    ? 'bg-blue-500/10 text-blue-400'
                                    : 'bg-amber-500/10 text-amber-400'
                              }`}
                            >
                              {player.status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                isRetained
                                  ? 'bg-emerald-500/10 text-emerald-400'
                                  : isReleased
                                    ? 'bg-orange-500/10 text-orange-400'
                                    : 'bg-blue-500/10 text-blue-400'
                              }`}
                            >
                              {player.player_type}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1">
                              <span
                                className={`text-xs font-bold ${primaryText}`}
                              >
                                {formatLakh(player.salary)}
                              </span>

                              {isReleased && (
                                <ArrowUpRight
                                  size={12}
                                  className="text-orange-400"
                                />
                              )}

                              {isTraded && (
                                <ArrowLeftRight
                                  size={12}
                                  className="text-blue-400"
                                />
                              )}
                            </div>

                            {isReleased && (
                              <p className={`mt-1 text-[9px] ${mutedText}`}>
                                Previous contract value
                              </p>
                            )}

                            {isTraded && (
                              <p className={`mt-1 text-[9px] ${mutedText}`}>
                                Current contract value
                              </p>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* TABLE FOOTER */}

            <div
              className={`flex flex-col justify-between gap-2 border-t px-5 py-4 sm:flex-row sm:items-center ${
                isDark ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <p className={`text-[10px] ${mutedText}`}>
                Showing {filteredPlayers.length} of {players.length} player
                records
              </p>

              <p className={`text-[10px] ${mutedText}`}>
                Salary values are displayed in INR Lakh.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* DATA NOTE */}

      <div
        className={`rounded-xl border p-4 ${
          isDark
            ? 'border-slate-800 bg-[#111b2c]'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-start gap-3">
          <ShieldCheck
            size={17}
            className="mt-0.5 shrink-0 text-blue-500"
          />

          <div>
            <p className={`text-xs font-bold ${primaryText}`}>
              Data Information
            </p>

            <p className={`mt-1 text-[11px] leading-5 ${mutedText}`}>
              Team and player information is loaded from the IPL 2027
              datasets. Released players' salary figures represent their
              previous contract values and are not included in current
              auction expenditure. The salary distribution chart displays
              retained and traded player contract values separately.
              Traded-player salaries are attributed to their receiving
              teams. Squad slot figures are estimates based on the
              assumed maximum squad limits.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}