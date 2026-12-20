import { useMemo } from 'react'

import {
  Wallet,
  TrendingUp,
  PiggyBank,
  ReceiptText,
  IndianRupee,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

import StatCard from '../components/StatCard'
import ChartCard from '../components/ChartCard'

// ==================================================
// TYPES
// ==================================================

type Theme = 'dark' | 'light'

interface FinancialAnalyticsProps {
  theme: Theme
}

interface FinancialTeam {
  team_short: string
  team_name: string
  total_money_spent: number
  retention_deduction: number
  remaining_purse: number
  total_budget: number
}

interface FinancialChartRow {
  team: string
  spent: number
  deduction: number
  remaining: number
  budget: number
}

// ==================================================
// TEAM COLOURS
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

// ==================================================
// FINANCIAL DATA — IPL 2027
// Values are in INR Crore.
//
// These values are the page's current data source. Update this
// array when the official financial dataset is revised.
// ==================================================

const FINANCIAL_DATA: FinancialTeam[] = [
  { team_short: 'CSK', team_name: 'Chennai Super Kings', total_money_spent: 99.95, retention_deduction: 2, remaining_purse: 28.05, total_budget: 130 },
  { team_short: 'DC', team_name: 'Delhi Capitals', total_money_spent: 85, retention_deduction: 5.5, remaining_purse: 39.5, total_budget: 130 },
  { team_short: 'GT', team_name: 'Gujarat Titans', total_money_spent: 120.95, retention_deduction: 0, remaining_purse: 9.05, total_budget: 130 },
  { team_short: 'KKR', team_name: 'Kolkata Knight Riders', total_money_spent: 82.35, retention_deduction: 6, remaining_purse: 41.65, total_budget: 130 },
  { team_short: 'LSG', team_name: 'Lucknow Super Giants', total_money_spent: 82.55, retention_deduction: 0, remaining_purse: 47.45, total_budget: 130 },
  { team_short: 'MI', team_name: 'Mumbai Indians', total_money_spent: 97.4, retention_deduction: 0, remaining_purse: 32.6, total_budget: 130 },
  { team_short: 'PBKS', team_name: 'Punjab Kings', total_money_spent: 112.4, retention_deduction: 0, remaining_purse: 17.6, total_budget: 130 },
  { team_short: 'RR', team_name: 'Rajasthan Royals', total_money_spent: 102.95, retention_deduction: 0, remaining_purse: 27.05, total_budget: 130 },
  { team_short: 'RCB', team_name: 'Royal Challengers Bengaluru', total_money_spent: 115.85, retention_deduction: 0, remaining_purse: 14.15, total_budget: 130 },
  { team_short: 'SRH', team_name: 'Sunrisers Hyderabad', total_money_spent: 89.85, retention_deduction: 0, remaining_purse: 40.15, total_budget: 130 },
]

// ==================================================
// HELPERS
// ==================================================

const formatCrore = (value: number) =>
  `₹${(Number.isFinite(value) ? value : 0).toFixed(2)} Cr`

const formatPercent = (value: number) =>
  `${(Number.isFinite(value) ? value : 0).toFixed(1)}%`

const getTeamColor = (teamCode: string) =>
  TEAM_COLORS[teamCode] ?? '#64748B'

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function FinancialAnalytics({
  theme,
}: FinancialAnalyticsProps) {
  const isDark = theme === 'dark'

  const cardClass = isDark
    ? 'border-white/10 bg-[#111b2b]'
    : 'border-slate-200 bg-white'

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'
  const headingText = isDark ? 'text-white' : 'text-slate-900'
  const gridStroke = isDark ? '#263449' : '#e2e8f0'
  const tickFill = isDark ? '#94a3b8' : '#64748b'

  // The source data is a module-level constant, so calculations remain
  // stable and do not create a new dependency on every render.
  const teams = FINANCIAL_DATA

  // --------------------------------------------------
  // DATA VALIDATION + FINANCIAL STATISTICS
  // --------------------------------------------------

  const financialStats = useMemo(() => {
    const totalSpent = teams.reduce(
      (sum, team) => sum + team.total_money_spent,
      0,
    )

    const totalRemaining = teams.reduce(
      (sum, team) => sum + team.remaining_purse,
      0,
    )

    const totalDeductions = teams.reduce(
      (sum, team) => sum + team.retention_deduction,
      0,
    )

    const totalBudget = teams.reduce(
      (sum, team) => sum + team.total_budget,
      0,
    )

    const averageRemaining =
      teams.length > 0 ? totalRemaining / teams.length : 0

    const highestPurse = [...teams].sort(
      (a, b) => b.remaining_purse - a.remaining_purse,
    )[0]

    const lowestPurse = [...teams].sort(
      (a, b) => a.remaining_purse - b.remaining_purse,
    )[0]

    const invalidTeams = teams.filter((team) => {
      const values = [
        team.total_money_spent,
        team.retention_deduction,
        team.remaining_purse,
        team.total_budget,
      ]

      const hasInvalidNumber = values.some(
        (value) => !Number.isFinite(value) || value < 0,
      )

      const accountedBudget =
        team.total_money_spent +
        team.retention_deduction +
        team.remaining_purse

      return (
        hasInvalidNumber ||
        Math.abs(accountedBudget - team.total_budget) > 0.01
      )
    })

    const duplicateCodes = teams
      .map((team) => team.team_short)
      .filter(
        (code, index, allCodes) => allCodes.indexOf(code) !== index,
      )

    return {
      totalSpent,
      totalRemaining,
      totalDeductions,
      totalBudget,
      averageRemaining,
      highestPurse,
      lowestPurse,
      invalidTeams,
      duplicateCodes,
      teamCount: teams.length,
    }
  }, [teams])

  // --------------------------------------------------
  // CHART DATA
  // --------------------------------------------------

  const chartData = useMemo<FinancialChartRow[]>(
    () =>
      teams.map((team) => ({
        team: team.team_short,
        spent: team.total_money_spent,
        deduction: team.retention_deduction,
        remaining: team.remaining_purse,
        budget: team.total_budget,
      })),
    [teams],
  )

  // --------------------------------------------------
  // SORTED TEAMS
  // --------------------------------------------------

  const sortedTeams = useMemo(
    () =>
      [...teams].sort(
        (a, b) => b.remaining_purse - a.remaining_purse,
      ),
    [teams],
  )

  // ==================================================
  // MAIN PAGE
  // ==================================================

  return (
    <div className="space-y-7">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-500">
              IPL 2027 Season
            </span>

            <span className="rounded-md bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-500">
              Financial Overview
            </span>
          </div>

          <h1 className={`text-2xl font-extrabold tracking-tight ${headingText}`}>
            Financial Analytics
          </h1>

          <p className={`mt-1 max-w-2xl text-sm ${mutedText}`}>
            Compare franchise expenditure, retention deductions and
            available auction purses using the current IPL 2027 financial
            figures.
          </p>
        </div>

        <div className={`flex items-center gap-2 self-start rounded-xl border px-4 py-3 ${cardClass}`}>
          <IndianRupee size={18} className="text-blue-500" />

          <div>
            <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
              Currency
            </p>
            <p className={`text-sm font-bold ${headingText}`}>INR Crore</p>
          </div>
        </div>
      </div>

      {/* DATA QUALITY STATUS */}

      {financialStats.invalidTeams.length > 0 ||
      financialStats.duplicateCodes.length > 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-500" />
          <div>
            <p className={`text-sm font-bold ${headingText}`}>
              Financial data needs verification
            </p>
            <p className={`mt-1 text-xs leading-5 ${mutedText}`}>
              One or more team records contain invalid values, duplicate
              team codes, or figures that do not reconcile with the total
              budget. Verify the source figures before relying on the
              summary.
            </p>
            {financialStats.invalidTeams.length > 0 && (
              <p className="mt-1 text-xs font-semibold text-amber-500">
                Records to check:{' '}
                {financialStats.invalidTeams
                  .map((team) => team.team_short)
                  .join(', ')}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 ${cardClass}`}>
          <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
          <p className={`text-xs font-medium ${mutedText}`}>
            Financial checks passed: each team's spending, retention
            deduction and remaining purse reconcile with its listed budget.
          </p>
        </div>
      )}

      {/* FINANCIAL STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Amount Spent"
          value={formatCrore(financialStats.totalSpent)}
          subtitle={`Across ${financialStats.teamCount} IPL teams`}
          icon={Wallet}
          theme={theme}
          accent="blue"
        />

        <StatCard
          title="Total Remaining Purse"
          value={formatCrore(financialStats.totalRemaining)}
          subtitle="Available for the auction"
          icon={PiggyBank}
          theme={theme}
          accent="green"
        />

        <StatCard
          title="Retention Deductions"
          value={formatCrore(financialStats.totalDeductions)}
          subtitle="Recorded separately from spending"
          icon={ReceiptText}
          theme={theme}
          accent="purple"
        />

        <StatCard
          title="Average Remaining Purse"
          value={formatCrore(financialStats.averageRemaining)}
          subtitle="Average per franchise"
          icon={TrendingUp}
          theme={theme}
          accent="orange"
        />
      </div>

      {/* PURSE COMPARISON CHART */}

      <ChartCard
        title="Team-wise Purse Distribution"
        subtitle="Breakdown of each franchise's budget into amount spent, retention deduction and available purse"
        theme={theme}
        height={390}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={gridStroke}
            />

            <XAxis
              dataKey="team"
              tick={{
                fill: tickFill,
                fontSize: 12,
                fontWeight: 600,
              }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              domain={[0, 'dataMax + 10']}
              tickFormatter={(value: number) => `₹${value}`}
              tick={{
                fill: tickFill,
                fontSize: 11,
              }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              formatter={(value, name) => [
                formatCrore(Number(value ?? 0)),
                name ?? 'Value',
              ]}
              labelFormatter={(label) => `Team: ${label}`}
              contentStyle={{
                backgroundColor: isDark ? '#111b2b' : '#ffffff',
                border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                borderRadius: '12px',
                color: isDark ? '#ffffff' : '#0f172a',
                fontSize: '12px',
              }}
              itemStyle={{
                paddingTop: 2,
                paddingBottom: 2,
              }}
            />

            <Legend
              wrapperStyle={{
                fontSize: '12px',
                paddingTop: '15px',
              }}
            />

            <Bar
              dataKey="spent"
              name="Amount Spent"
              stackId="purse"
              fill="#3B82F6"
            />

            <Bar
              dataKey="deduction"
              name="Retention Deduction"
              stackId="purse"
              fill="#A78BFA"
            />

            <Bar
              dataKey="remaining"
              name="Remaining Purse"
              stackId="purse"
              fill="#10B981"
              radius={[5, 5, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* PURSE LEADERS */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* HIGHEST PURSE */}

        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>
                Highest Available Purse
              </p>
              <h3 className={`mt-1 text-lg font-bold ${headingText}`}>
                Auction Budget Leader
              </h3>
            </div>

            <div className="rounded-xl bg-emerald-500/10 p-3">
              <ArrowUpRight className="text-emerald-500" size={22} />
            </div>
          </div>

          {financialStats.highestPurse ? (
            <div className="flex items-end justify-between gap-3">
              <div>
                <p
                  className="text-3xl font-extrabold"
                  style={{
                    color: getTeamColor(
                      financialStats.highestPurse.team_short,
                    ),
                  }}
                >
                  {financialStats.highestPurse.team_short}
                </p>
                <p className={`mt-1 text-xs ${mutedText}`}>
                  {financialStats.highestPurse.team_name}
                </p>
              </div>

              <p className="text-2xl font-extrabold text-emerald-500">
                {formatCrore(financialStats.highestPurse.remaining_purse)}
              </p>
            </div>
          ) : (
            <p className={`text-sm ${mutedText}`}>No financial records available.</p>
          )}
        </div>

        {/* LOWEST PURSE */}

        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>
                Lowest Available Purse
              </p>
              <h3 className={`mt-1 text-lg font-bold ${headingText}`}>
                Least Auction Budget
              </h3>
            </div>

            <div className="rounded-xl bg-orange-500/10 p-3">
              <ArrowDownRight className="text-orange-500" size={22} />
            </div>
          </div>

          {financialStats.lowestPurse ? (
            <div className="flex items-end justify-between gap-3">
              <div>
                <p
                  className="text-3xl font-extrabold"
                  style={{
                    color: getTeamColor(
                      financialStats.lowestPurse.team_short,
                    ),
                  }}
                >
                  {financialStats.lowestPurse.team_short}
                </p>
                <p className={`mt-1 text-xs ${mutedText}`}>
                  {financialStats.lowestPurse.team_name}
                </p>
              </div>

              <p className="text-2xl font-extrabold text-orange-500">
                {formatCrore(financialStats.lowestPurse.remaining_purse)}
              </p>
            </div>
          ) : (
            <p className={`text-sm ${mutedText}`}>No financial records available.</p>
          )}
        </div>
      </div>

      {/* TEAM FINANCIAL TABLE */}

      <div className={`overflow-hidden rounded-2xl border ${cardClass}`}>
        <div className="border-b border-inherit p-5">
          <h2 className={`text-lg font-bold ${headingText}`}>
            Team Financial Breakdown
          </h2>
          <p className={`mt-1 text-xs ${mutedText}`}>
            Franchises are ranked by remaining auction purse, from highest
            to lowest.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[212.5] text-left">
            <thead className={isDark ? 'bg-white/3' : 'bg-slate-50'}>
              <tr className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                <th className="px-5 py-4">Team</th>
                <th className="px-5 py-4">Amount Spent</th>
                <th className="px-5 py-4">Retention Deduction</th>
                <th className="px-5 py-4">Remaining Purse</th>
                <th className="px-5 py-4">Total Budget</th>
                <th className="px-5 py-4">Purse Available</th>
              </tr>
            </thead>

            <tbody>
              {sortedTeams.map((team) => {
                const availablePercent =
                  team.total_budget > 0
                    ? (team.remaining_purse / team.total_budget) * 100
                    : 0

                return (
                  <tr
                    key={team.team_short}
                    className={`border-t transition ${
                      isDark
                        ? 'border-white/5 hover:bg-white/2.5'
                        : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-8 w-1 rounded-full"
                          style={{
                            backgroundColor: getTeamColor(team.team_short),
                          }}
                        />
                        <div>
                          <p
                            className="text-sm font-extrabold"
                            style={{
                              color: getTeamColor(team.team_short),
                            }}
                          >
                            {team.team_short}
                          </p>
                          <p className={`text-[10px] ${mutedText}`}>
                            {team.team_name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className={`px-5 py-4 text-sm font-semibold ${headingText}`}>
                      {formatCrore(team.total_money_spent)}
                    </td>

                    <td className={`px-5 py-4 text-sm font-semibold ${headingText}`}>
                      {formatCrore(team.retention_deduction)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-bold text-emerald-500">
                        {formatCrore(team.remaining_purse)}
                      </span>
                    </td>

                    <td className={`px-5 py-4 text-sm font-semibold ${headingText}`}>
                      {formatCrore(team.total_budget)}
                    </td>

                    <td className="min-w-36 px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-2 flex-1 overflow-hidden rounded-full ${
                            isDark ? 'bg-slate-700' : 'bg-slate-200'
                          }`}
                        >
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, availablePercent),
                              )}%`,
                            }}
                          />
                        </div>
                        <span className={`w-12 text-right text-xs font-semibold ${mutedText}`}>
                          {formatPercent(availablePercent)}
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>

            <tfoot className={isDark ? 'bg-white/3' : 'bg-slate-50'}>
              <tr className={`border-t border-inherit text-xs font-bold ${headingText}`}>
                <td className="px-5 py-4">TOTAL</td>
                <td className="px-5 py-4">
                  {formatCrore(financialStats.totalSpent)}
                </td>
                <td className="px-5 py-4">
                  {formatCrore(financialStats.totalDeductions)}
                </td>
                <td className="px-5 py-4 text-emerald-500">
                  {formatCrore(financialStats.totalRemaining)}
                </td>
                <td className="px-5 py-4">
                  {formatCrore(financialStats.totalBudget)}
                </td>
                <td className="px-5 py-4">
                  {financialStats.totalBudget > 0
                    ? formatPercent(
                        (financialStats.totalRemaining /
                          financialStats.totalBudget) *
                          100,
                      )
                    : '—'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* METHODOLOGY NOTE */}

      <div className={`rounded-xl border p-4 ${cardClass}`}>
        <div className="flex items-start gap-3">
          <ReceiptText
            size={17}
            className="mt-0.5 shrink-0 text-blue-500"
          />

          <div>
            <h3 className={`text-xs font-bold ${headingText}`}>
              Financial Data Methodology
            </h3>
            <p className={`mt-1 text-[11px] leading-6 ${mutedText}`}>
              Figures are the current IPL 2027 financial values entered in
              this page's financial data array. Amount spent, retention
              deductions and remaining purse are shown separately. The
              reconciliation check verifies that these three amounts add
              up to each team's listed total budget. All values are
              displayed in Indian Rupees (INR) Crore. These figures are
              not fetched live from the backend.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
