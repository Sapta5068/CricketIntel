import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  Users,
  UserCheck,
  UserMinus,
  Wallet,
  IndianRupee,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

import { analyticsAPI } from '../services/api'
import StatCard from '../components/StatCard'
import ChartCard from '../components/ChartCard'

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface DashboardOverview {
  season: number
  total_teams: number
  total_retained: number
  total_released: number
  total_player_records: number
  retained_status_distribution: {
    capped: number
    uncapped: number
    overseas: number
  }
}

interface TeamDistribution {
  team_short: string
  team_name: string
  retained_players: number
  released_players: number
  overseas_retained: number
}

interface FinancialTeam {
  team_short: string
  team_name: string
  total_money_spent: number
  retention_deduction: number
  remaining_purse: number
  total_budget: number
}

interface TeamDistributionResponse {
  season: number
  teams: TeamDistribution[]
}

interface FinancialComparisonResponse {
  season: number
  currency: string
  teams: FinancialTeam[]
}

interface DashboardProps {
  theme: 'dark' | 'light'
}

// --------------------------------------------------
// CONSTANTS AND HELPERS
// --------------------------------------------------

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

const CATEGORY_COLORS = {
  capped: '#EF4444',
  uncapped: '#22C55E',
  overseas: '#EAB308',
}

function safeNumber(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatCount(value: unknown): string {
  return safeNumber(value).toLocaleString('en-IN')
}

function formatCrore(value: unknown): string {
  return `₹${safeNumber(value).toFixed(2)} Cr`
}

function hasValidTeamCode(value: string): boolean {
  return Boolean(value && value.trim())
}

// --------------------------------------------------
// DASHBOARD COMPONENT
// --------------------------------------------------

export default function Dashboard({ theme }: DashboardProps) {
  const isDark = theme === 'dark'

  const overviewQuery = useQuery<DashboardOverview>({
    queryKey: ['dashboard-overview'],
    queryFn: analyticsAPI.getOverview,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const distributionQuery = useQuery<TeamDistributionResponse>({
    queryKey: ['team-distribution'],
    queryFn: analyticsAPI.getTeamDistribution,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const financialQuery = useQuery<FinancialComparisonResponse>({
    queryKey: ['financial-comparison'],
    queryFn: analyticsAPI.getFinancialComparison,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const overview = overviewQuery.data
  const distribution = (distributionQuery.data?.teams ?? []).filter(
    (team) => hasValidTeamCode(team.team_short),
  )
  const financials = (financialQuery.data?.teams ?? []).filter(
    (team) => hasValidTeamCode(team.team_short),
  )

  const isRefreshing =
    overviewQuery.isFetching ||
    distributionQuery.isFetching ||
    financialQuery.isFetching

  const totalRemainingPurse = financials.reduce(
    (total, team) => total + safeNumber(team.remaining_purse),
    0,
  )

  const averageRetainedPlayers =
    distribution.length > 0
      ? (
          distribution.reduce(
            (total, team) => total + safeNumber(team.retained_players),
            0,
          ) / distribution.length
        ).toFixed(1)
      : '—'

  // Overseas is a separate attribute and can overlap with capped/uncapped.
  // Therefore, only capped and uncapped are used in the pie chart.
 // Capped, Uncapped and Overseas are treated as
// mutually exclusive player categories.
const statusData = overview
  ? [
      {
        name: 'Capped',
        value: safeNumber(overview.retained_status_distribution?.capped),
        color: CATEGORY_COLORS.capped,
      },
      {
        name: 'Uncapped',
        value: safeNumber(overview.retained_status_distribution?.uncapped),
        color: CATEGORY_COLORS.uncapped,
      },
      {
        name: 'Overseas',
        value: safeNumber(overview.retained_status_distribution?.overseas),
        color: CATEGORY_COLORS.overseas,
      },
    ].filter((item) => item.value > 0)
  : []

  const textPrimary = isDark ? 'text-white' : 'text-slate-900'
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500'

  const sectionClass = isDark
    ? 'border-slate-800 bg-[#101a2b]'
    : 'border-slate-200 bg-white shadow-sm'

  const chartTextColor = isDark ? '#94A3B8' : '#64748B'
  const chartGridColor = isDark ? '#253247' : '#E2E8F0'
  const tooltipStyle = {
    backgroundColor: isDark ? '#101a2b' : '#FFFFFF',
    border: `1px solid ${isDark ? '#334155' : '#E2E8F0'}`,
    borderRadius: '10px',
    color: isDark ? '#FFFFFF' : '#0F172A',
  }

  const retryAll = () => {
    void overviewQuery.refetch()
    void distributionQuery.refetch()
    void financialQuery.refetch()
  }

  // The overview is essential to identify the season and headline figures.
  if (overviewQuery.isLoading && !overview) {
    return (
      <div className="flex min-h-125 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          <p className={`mt-4 text-sm font-medium ${textSecondary}`}>
            Loading IPL analytics...
          </p>
        </div>
      </div>
    )
  }

  if (overviewQuery.isError || !overview) {
    return (
      <div className={`rounded-2xl border p-8 text-center ${sectionClass}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10">
          <AlertCircle className="text-red-500" size={26} />
        </div>
        <h2 className={`mt-4 text-lg font-bold ${textPrimary}`}>
          Unable to load dashboard overview
        </h2>
        <p className={`mt-2 text-sm ${textSecondary}`}>
          Check that the FastAPI backend is running and the analytics endpoint is available.
        </p>
        <button
          onClick={retryAll}
          disabled={isRefreshing}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
          Retry
        </button>
      </div>
    )
  }

  const cappedCount = safeNumber(overview.retained_status_distribution?.capped)
  const uncappedCount = safeNumber(overview.retained_status_distribution?.uncapped)
  const overseasCount = safeNumber(overview.retained_status_distribution?.overseas)

  return (
    <div className="space-y-7">
      {/* WELCOME SECTION */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${overviewQuery.isError ? 'bg-amber-500' : 'bg-green-500'}`} />
            <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${overviewQuery.isError ? 'text-amber-500' : 'text-green-500'}`}>
              Analytics API Connected
            </span>
            {isRefreshing && (
              <RefreshCw size={13} className={`animate-spin ${textSecondary}`} />
            )}
          </div>
          <h1 className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${textPrimary}`}>
            IPL {overview.season} Dashboard
          </h1>
          <p className={`mt-2 text-sm ${textSecondary}`}>
            Retention, squad distribution and team financial overview.
          </p>
        </div>

        <div className={`rounded-xl border px-4 py-3 ${sectionClass}`}>
          <p className={`text-xs ${textSecondary}`}>Average retained players</p>
          <p className={`mt-1 text-xl font-bold ${textPrimary}`}>
            {averageRetainedPlayers}
            <span className={`ml-1 text-sm font-normal ${textSecondary}`}>/ team</span>
          </p>
        </div>
      </section>

      {/* HEADLINE STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Teams"
          value={formatCount(overview.total_teams)}
          subtitle="Participating IPL franchises"
          icon={Users}
          theme={theme}
          accent="blue"
        />
        <StatCard
          title="Retained Players"
          value={formatCount(overview.total_retained)}
          subtitle="Players retained for this season"
          icon={UserCheck}
          theme={theme}
          accent="green"
        />
        <StatCard
          title="Released Players"
          value={formatCount(overview.total_released)}
          subtitle="Players released by franchises"
          icon={UserMinus}
          theme={theme}
          accent="purple"
        />
        <StatCard
          title="Remaining Purse"
          value={formatCrore(totalRemainingPurse)}
          subtitle="Combined available team purse"
          icon={Wallet}
          theme={theme}
          accent="orange"
        />
      </section>

      {/* TEAM PLAYER DISTRIBUTION AND RETAINED CATEGORIES */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard
            title="Team-wise Player Distribution"
            subtitle="Comparison of retained and released players"
            theme={theme}
            height={340}
          >
            {distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={distribution}
                  margin={{ top: 5, right: 10, left: -15, bottom: 5 }}
                  barGap={5}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                  <XAxis dataKey="team_short" tick={{ fill: chartTextColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: chartTextColor, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: isDark ? '#1E293B' : '#F1F5F9' }} contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                  <Bar dataKey="retained_players" name="Retained" fill="#3B82F6" radius={[5, 5, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="released_players" name="Released" fill="#A78BFA" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className={`flex h-full items-center justify-center text-sm ${textSecondary}`}>
                {distributionQuery.isError ? 'Unable to load team distribution.' : 'No team distribution data available.'}
              </div>
            )}
          </ChartCard>
          {distributionQuery.isError && (
            <button onClick={() => void distributionQuery.refetch()} className="mt-2 text-xs font-semibold text-blue-500 hover:text-blue-400">
              Retry team distribution
            </button>
          )}
        </div>

        <ChartCard
          title="Retained Player Categories"
          subtitle="Capped and uncapped classification"
          theme={theme}
          height={340}
        >
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={65}
                  outerRadius={100}
                  paddingAngle={4}
                  stroke="none"
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className={`flex h-full items-center justify-center text-sm ${textSecondary}`}>
              No retained category data available.
            </div>
          )}
          <div className={`-mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs ${textSecondary}`}>
            <span>Overseas retained: <strong className={textPrimary}>{formatCount(overseasCount)}</strong></span>
            <span>Capped + uncapped: <strong className={textPrimary}>{formatCount(cappedCount + uncappedCount)}</strong></span>
          </div>
        </ChartCard>
      </section>

      {/* TEAM PURSE COMPARISON */}
      <ChartCard
        title="Team Purse Comparison"
        subtitle="Auction expenditure, retention deduction and remaining purse (₹ Crore)"
        theme={theme}
        height={360}
      >
        {financials.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={financials} margin={{ top: 5, right: 10, left: -10, bottom: 5 }} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
              <XAxis dataKey="team_short" tick={{ fill: chartTextColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: chartTextColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `₹${value}`} />
              <Tooltip
                formatter={(value) => [`₹${safeNumber(value).toFixed(2)} Cr`]}
                contentStyle={tooltipStyle}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
              
<Bar
  dataKey="total_money_spent"
  name="Money Spent"
  stackId="purse"
  fill="#6366F1"
/>

<Bar
  dataKey="retention_deduction"
  name="Retention Deduction"
  stackId="purse"
  fill="	#EF4444"
/>

<Bar
  dataKey="remaining_purse"
  name="Remaining Purse"
  stackId="purse"
  fill="#22C55E"
  radius={[5, 5, 0, 0]}
/>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className={`flex h-full items-center justify-center text-sm ${textSecondary}`}>
            {financialQuery.isError ? 'Unable to load financial comparison.' : 'No financial data available.'}
          </div>
        )}
      </ChartCard>
      {financialQuery.isError && (
        <button onClick={() => void financialQuery.refetch()} className="-mt-5 text-xs font-semibold text-blue-500 hover:text-blue-400">
          Retry financial data
        </button>
      )}

      {/* TEAM FINANCIAL TABLE */}
      <section className={`overflow-hidden rounded-2xl border ${sectionClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/20 px-5 py-5">
          <div>
            <h2 className={`text-base font-bold ${textPrimary}`}>Team Financial Overview</h2>
            <p className={`mt-1 text-xs ${textSecondary}`}>
              Available purse and expenditure for all franchises
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-green-500/10 px-3 py-2 text-xs font-semibold text-green-500">
            <IndianRupee size={14} /> INR Crore
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-175 text-left text-sm">
            <thead className={isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-500'}>
              <tr>
                <th className="px-5 py-4 font-semibold">Team</th>
                <th className="px-5 py-4 font-semibold">Spent</th>
                <th className="px-5 py-4 font-semibold">Deduction</th>
                <th className="px-5 py-4 font-semibold">Remaining</th>
                <th className="px-5 py-4 font-semibold">Total Budget</th>
              </tr>
            </thead>
            <tbody>
              {financials.map((team) => {
                const teamColor = TEAM_COLORS[team.team_short] ?? '#3B82F6'
                return (
                  <tr
                    key={team.team_short}
                    className={`border-t transition-colors ${
                      isDark
                        ? 'border-slate-800 hover:bg-slate-800/30'
                        : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-extrabold transition-transform hover:scale-105"
                          style={{
                            backgroundColor: `${teamColor}20`,
                            color: teamColor,
                            border: `1px solid ${teamColor}55`,
                          }}
                        >
                          {team.team_short}
                        </div>
                        <span className={`font-semibold ${textPrimary}`}>{team.team_name}</span>
                      </div>
                    </td>
                    <td className={`px-5 py-4 font-medium ${textPrimary}`}>₹{safeNumber(team.total_money_spent).toFixed(2)}</td>
                    <td className={`px-5 py-4 ${textSecondary}`}>₹{safeNumber(team.retention_deduction).toFixed(2)}</td>
                    <td className="px-5 py-4 font-bold text-green-500">₹{safeNumber(team.remaining_purse).toFixed(2)}</td>
                    <td className={`px-5 py-4 font-medium ${textPrimary}`}>₹{safeNumber(team.total_budget).toFixed(2)}</td>
                  </tr>
                )
              })}
              {financials.length > 0 && (
                <tr className={`border-t font-bold ${isDark ? 'border-slate-700 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                  <td className={`px-5 py-4 ${textPrimary}`}>Combined total</td>
                  <td className={`px-5 py-4 ${textPrimary}`}>₹{financials.reduce((sum, team) => sum + safeNumber(team.total_money_spent), 0).toFixed(2)}</td>
                  <td className={`px-5 py-4 ${textPrimary}`}>₹{financials.reduce((sum, team) => sum + safeNumber(team.retention_deduction), 0).toFixed(2)}</td>
                  <td className="px-5 py-4 text-green-500">₹{totalRemainingPurse.toFixed(2)}</td>
                  <td className={`px-5 py-4 ${textPrimary}`}>₹{financials.reduce((sum, team) => sum + safeNumber(team.total_budget), 0).toFixed(2)}</td>
                </tr>
              )}
            </tbody>
          </table>
          {financials.length === 0 && (
            <div className={`px-5 py-8 text-center text-sm ${textSecondary}`}>
              {financialQuery.isError ? 'Financial data could not be loaded.' : 'No financial records available.'}
            </div>
          )}
        </div>
      </section>

      {/* FOOTER INFORMATION */}
      <div className={`flex flex-wrap items-center justify-between gap-3 pb-3 text-xs ${textSecondary}`}>
        <p>IPL {overview.season} Auction Intelligence</p>
        <p>{formatCount(overview.total_player_records)} player records analysed</p>
      </div>
    </div>
  )
}
