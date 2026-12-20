import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useMemo, useState } from 'react'
import {
  RefreshCw,
  AlertCircle,
  UserCheck,
  UserMinus,
  Wallet,
  TrendingUp,
  IndianRupee,
} from 'lucide-react'

// ==================================================
// API CONFIGURATION
// ==================================================

const API_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

// ==================================================
// TYPES
// ==================================================

interface ResultPlayer {
  player_name: string
  role: string
  country: string
  status: 'sold' | 'unsold'
  set_name: string
  base_price_crore: number | null
  final_price_crore: number | null
  team: string
  team_name: string
}

interface TeamSummary {
  team: string
  team_name: string
  players_bought: number
  overseas_bought: number
  spent_crore: number
  purse_before_crore: number
  purse_remaining_crore: number
  players: ResultPlayer[]
}

interface Summary {
  total_players: number
  sold_count: number
  unsold_count: number
  total_spent_crore: number
  average_price_crore: number
  top_buys: ResultPlayer[]
  teams: TeamSummary[]
  unsold: ResultPlayer[]
}

interface AuctionSummaryProps {
  theme?: 'dark' | 'light'
}

interface SummaryStat {
  label: string
  value: string | number
}

// ==================================================
// HELPERS
// ==================================================

function safeNumber(value: unknown): number {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : 0
}

function formatCount(value: unknown): string {
  return safeNumber(value).toLocaleString('en-IN')
}

function fmt(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return '—'
  }

  return `₹${value.toFixed(2)} Cr`
}

function getPlayerKey(player: ResultPlayer, index: number): string {
  return [
    player.player_name,
    player.team,
    player.set_name,
    index,
  ].join('-')
}

// ==================================================
// COMPONENT
// ==================================================

export default function AuctionSummary({
  theme = 'dark',
}: AuctionSummaryProps) {
  const isDark = theme === 'dark'

  const [team, setTeam] = useState<string>('ALL')

  // --------------------------------------------------
  // THEME STYLES
  // --------------------------------------------------

  const textPrimary = isDark
    ? 'text-white'
    : 'text-slate-900'

  const textSecondary = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const cardClass = isDark
    ? 'border-slate-800 bg-[#101a2b]'
    : 'border-slate-200 bg-white shadow-sm'

  const buttonClass = isDark
    ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'

  const selectedButtonClass = isDark
    ? 'border-blue-500 bg-blue-500/15 text-blue-400'
    : 'border-blue-500 bg-blue-50 text-blue-700'

  // --------------------------------------------------
  // AUCTION SUMMARY QUERY
  // --------------------------------------------------

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery<Summary>({
    queryKey: ['auction-results-summary'],

    queryFn: async () => {
      const response = await axios.get<Summary>(
        `${API_URL}/api/auction-results/summary`,
      )

      return response.data
    },

    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  // --------------------------------------------------
  // SAFE API DATA
  // --------------------------------------------------

  const teams = useMemo<TeamSummary[]>(
  () => data?.teams ?? [],
  [data?.teams],
)
  const apiTopBuys = data?.top_buys
const apiUnsoldPlayers = data?.unsold

const topBuys = useMemo<ResultPlayer[]>(
  () => apiTopBuys ?? [],
  [apiTopBuys],
)

const unsoldPlayers = useMemo<ResultPlayer[]>(
  () => apiUnsoldPlayers ?? [],
  [apiUnsoldPlayers],
)

  // --------------------------------------------------
  // SELECTED TEAM
  // --------------------------------------------------

  const selected = useMemo(
    () => teams.find((item) => item.team === team) ?? null,
    [teams, team],
  )

  // --------------------------------------------------
  // SUMMARY STATISTICS
  // --------------------------------------------------

  const stats: SummaryStat[] = [
    {
      label: 'Players Sold',
      value: formatCount(data?.sold_count),
    },
    {
      label: 'Unsold Players',
      value: formatCount(data?.unsold_count),
    },
    {
      label: 'Total Spent',
      value: fmt(data?.total_spent_crore),
    },
    {
      label: 'Average Price',
      value: fmt(data?.average_price_crore),
    },
  ]

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (isLoading) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />

          <p className={`mt-4 text-sm font-medium ${textSecondary}`}>
            Loading auction results...
          </p>
        </div>
      </div>
    )
  }

  // --------------------------------------------------
  // ERROR STATE
  // --------------------------------------------------

  if (isError || !data) {
    return (
      <div
        className={`rounded-2xl border p-8 text-center ${cardClass}`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10">
          <AlertCircle
            size={26}
            className="text-red-500"
          />
        </div>

        <h2 className={`mt-4 text-lg font-bold ${textPrimary}`}>
          Unable to load auction results
        </h2>

        <p className={`mt-2 text-sm ${textSecondary}`}>
          Check whether the FastAPI backend is running and
          the auction results endpoint is available.
        </p>

        <button
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={15}
            className={isFetching ? 'animate-spin' : ''}
          />

          Retry
        </button>
      </div>
    )
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      {/* ==============================================
          PAGE HEADER
      ============================================== */}

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500" />

            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-green-500">
              Auction Results Available
            </span>

            {isFetching && (
              <RefreshCw
                size={13}
                className={`animate-spin ${textSecondary}`}
              />
            )}
          </div>

          <h1 className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${textPrimary}`}>
            Auction Summary
          </h1>

          <p className={`mt-2 text-sm ${textSecondary}`}>
            Complete overview of sold players, unsold players,
            team purchases and auction expenditure.
          </p>
        </div>

        <button
          onClick={() => void refetch()}
          disabled={isFetching}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonClass}`}
        >
          <RefreshCw
            size={15}
            className={isFetching ? 'animate-spin' : ''}
          />

          Refresh
        </button>
      </section>

      {/* ==============================================
          HEADLINE STATISTICS
      ============================================== */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat, index) => {
          const icons = [
            UserCheck,
            UserMinus,
            Wallet,
            TrendingUp,
          ]

          const Icon = icons[index]

          const accents = [
            'text-green-500 bg-green-500/10',
            'text-purple-500 bg-purple-500/10',
            'text-blue-500 bg-blue-500/10',
            'text-orange-500 bg-orange-500/10',
          ]

          return (
            <div
              key={stat.label}
              className={`rounded-xl border p-5 transition hover:-translate-y-0.5 ${cardClass}`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-sm font-medium ${textSecondary}`}>
                  {stat.label}
                </p>

                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accents[index]}`}>
                  <Icon size={19} />
                </div>
              </div>

              <p className={`mt-4 text-2xl font-bold ${textPrimary}`}>
                {stat.value}
              </p>
            </div>
          )
        })}

      </section>

      {/* ==============================================
          TOP BUYS
      ============================================== */}

      <section className={`rounded-2xl border p-5 ${cardClass}`}>

        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              Top Buys
            </h2>

            <p className={`mt-1 text-xs ${textSecondary}`}>
              Highest-priced players in the auction
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 text-green-500">
            <IndianRupee size={19} />
          </div>
        </div>

        {topBuys.length > 0 ? (
          <ul className="divide-y divide-slate-500/20">
            {topBuys.map((player, index) => (
              <li
                key={getPlayerKey(player, index)}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className={`font-semibold ${textPrimary}`}>
                    {player.player_name}
                  </p>

                  <p className={`mt-1 text-xs ${textSecondary}`}>
                    {player.role}
                    {' · '}
                    {player.country}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-bold text-green-500">
                    {fmt(player.final_price_crore)}
                  </p>

                  <p className={`mt-1 text-xs ${textSecondary}`}>
                    {player.team}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className={`py-8 text-center text-sm ${textSecondary}`}>
            No auction purchases available.
          </div>
        )}

      </section>

      {/* ==============================================
          TEAM SELECTION
      ============================================== */}

      <section className="space-y-4">

        <div>
          <h2 className={`text-lg font-bold ${textPrimary}`}>
            Team-wise Auction Summary
          </h2>

          <p className={`mt-1 text-xs ${textSecondary}`}>
            Select a franchise to view its auction purchases
            and remaining purse.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            onClick={() => setTeam('ALL')}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
              team === 'ALL'
                ? selectedButtonClass
                : buttonClass
            }`}
          >
            All Teams
          </button>

          {teams.map((item) => (
            <button
              key={item.team}
              onClick={() => setTeam(item.team)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                team === item.team
                  ? selectedButtonClass
                  : buttonClass
              }`}
            >
              {item.team}
            </button>
          ))}

        </div>

        {/* ============================================
            SELECTED TEAM DETAILS
        ============================================ */}

        {selected ? (

          <div className={`rounded-2xl border p-5 ${cardClass}`}>

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className={`text-xl font-bold ${textPrimary}`}>
                  {selected.team_name}
                </h3>

                <p className={`mt-1 text-xs ${textSecondary}`}>
                  {selected.team} Auction Performance
                </p>
              </div>

              <div className="rounded-lg bg-blue-500/10 px-3 py-2 text-sm font-bold text-blue-500">
                {formatCount(selected.players_bought)} Players Bought
              </div>
            </div>

            {/* TEAM STATISTICS */}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

              <div className={`rounded-xl border p-4 ${isDark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                <p className={`text-xs ${textSecondary}`}>
                  Players Bought
                </p>

                <p className={`mt-2 text-xl font-bold ${textPrimary}`}>
                  {formatCount(selected.players_bought)}
                </p>
              </div>

              <div className={`rounded-xl border p-4 ${isDark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                <p className={`text-xs ${textSecondary}`}>
                  Overseas Players
                </p>

                <p className={`mt-2 text-xl font-bold ${textPrimary}`}>
                  {formatCount(selected.overseas_bought)}
                </p>
              </div>

              <div className={`rounded-xl border p-4 ${isDark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                <p className={`text-xs ${textSecondary}`}>
                  Total Spent
                </p>

                <p className="mt-2 text-xl font-bold text-blue-500">
                  {fmt(selected.spent_crore)}
                </p>
              </div>

              <div className={`rounded-xl border p-4 ${isDark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                <p className={`text-xs ${textSecondary}`}>
                  Remaining Purse
                </p>

                <p className="mt-2 text-xl font-bold text-green-500">
                  {fmt(selected.purse_remaining_crore)}
                </p>
              </div>

            </div>

            {/* PURSE INFORMATION */}

            <div className={`mt-4 rounded-xl p-4 ${isDark ? 'bg-slate-900/60' : 'bg-slate-50'}`}>
              <p className={`text-xs ${textSecondary}`}>
                Initial Auction Purse
              </p>

              <p className={`mt-1 text-lg font-bold ${textPrimary}`}>
                {fmt(selected.purse_before_crore)}
              </p>
            </div>

            {/* BOUGHT PLAYERS */}

            <div className="mt-6">
              <h4 className={`mb-3 font-semibold ${textPrimary}`}>
                Purchased Players
              </h4>

              {selected.players?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-125 text-left text-sm">

                    <thead className={isDark ? 'bg-slate-800/60 text-slate-400' : 'bg-slate-100 text-slate-500'}>
                      <tr>
                        <th className="px-4 py-3 font-semibold">
                          Player
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Role
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Country
                        </th>

                        <th className="px-4 py-3 text-right font-semibold">
                          Price
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {selected.players.map((player, index) => (
                        <tr
                          key={getPlayerKey(player, index)}
                          className={`border-t ${
                            isDark
                              ? 'border-slate-800 hover:bg-slate-800/30'
                              : 'border-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <td className={`px-4 py-3 font-medium ${textPrimary}`}>
                            {player.player_name}
                          </td>

                          <td className={`px-4 py-3 ${textSecondary}`}>
                            {player.role}
                          </td>

                          <td className={`px-4 py-3 ${textSecondary}`}>
                            {player.country}
                          </td>

                          <td className="px-4 py-3 text-right font-semibold text-green-500">
                            {fmt(player.final_price_crore)}
                          </td>
                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>
              ) : (
                <p className={`py-6 text-center text-sm ${textSecondary}`}>
                  No purchased players available for this team.
                </p>
              )}

            </div>

          </div>

        ) : (

          /* ==========================================
             ALL TEAMS TABLE
          ========================================== */

          <div className={`overflow-hidden rounded-2xl border ${cardClass}`}>

            <div className="overflow-x-auto">
              <table className="w-full min-w-175 text-left text-sm">

                <thead className={isDark ? 'bg-slate-800/60 text-slate-400' : 'bg-slate-50 text-slate-500'}>
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Team
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Bought
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Overseas
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Spent
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Purse Left
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {teams.map((item) => (
                    <tr
                      key={item.team}
                      className={`border-t ${
                        isDark
                          ? 'border-slate-800 hover:bg-slate-800/30'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <td className={`px-5 py-4 font-semibold ${textPrimary}`}>
                        {item.team_name}
                      </td>

                      <td className={`px-5 py-4 ${textSecondary}`}>
                        {formatCount(item.players_bought)}
                      </td>

                      <td className={`px-5 py-4 ${textSecondary}`}>
                        {formatCount(item.overseas_bought)}
                      </td>

                      <td className="px-5 py-4 font-semibold text-blue-500">
                        {fmt(item.spent_crore)}
                      </td>

                      <td className="px-5 py-4 font-bold text-green-500">
                        {fmt(item.purse_remaining_crore)}
                      </td>
                    </tr>
                  ))}

                  {teams.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className={`px-5 py-8 text-center ${textSecondary}`}
                      >
                        No team auction records available.
                      </td>
                    </tr>
                  )}

                </tbody>
              </table>
            </div>

          </div>

        )}

      </section>

      {/* ==============================================
          UNSOLD PLAYERS
      ============================================== */}

      <section className={`rounded-2xl border p-5 ${cardClass}`}>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              Unsold Players
            </h2>

            <p className={`mt-1 text-xs ${textSecondary}`}>
              Players who remained unsold during the auction
            </p>
          </div>

          <span className="rounded-lg bg-red-500/10 px-3 py-2 text-sm font-bold text-red-500">
            {formatCount(data.unsold_count)} Unsold
          </span>
        </div>

        {unsoldPlayers.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {unsoldPlayers.map((player, index) => (
              <span
                key={getPlayerKey(player, index)}
                className={`rounded-full border px-3 py-2 text-sm ${isDark ? 'border-slate-700 bg-slate-900/50 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}
              >
                {player.player_name}

                <span className="ml-2 font-semibold text-red-500">
                  {fmt(player.base_price_crore)}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <div className={`py-8 text-center text-sm ${textSecondary}`}>
            No unsold players available.
          </div>
        )}

      </section>

      {/* ==============================================
          FOOTER
      ============================================== */}

      <div className={`flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'} ${textSecondary}`}>
        <p>
          Auction Intelligence
        </p>

        <p>
          {formatCount(data.total_players)} Total Player Records Analysed
        </p>
      </div>

    </div>
  )
}