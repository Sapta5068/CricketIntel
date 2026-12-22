import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Users,
  Globe,
  RefreshCw,
  IndianRupee,
  X,
  CircleUserRound,
  Gavel,
} from 'lucide-react'

import {
  playerAPI,
  type AuctionPlayerResponse,
} from '../services/api'

type Theme = 'dark' | 'light'

type AuctionPoolProps = {
  theme: Theme
}

type SortOrder = 'name' | 'price-high' | 'price-low'

export default function AuctionPool({ theme }: AuctionPoolProps) {
  const isDark = theme === 'dark'

  // FILTER STATES

  const [search, setSearch] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('All Countries')
  const [selectedSpecialism, setSelectedSpecialism] =
    useState('All Specialisms')
  const [selectedCategory, setSelectedCategory] =
    useState('All Categories')

  const [sortOrder, setSortOrder] = useState<SortOrder>('name')

  // FETCH AUCTION PLAYERS

  const auctionQuery = useQuery<AuctionPlayerResponse>({
    queryKey: ['auction-players'],
    queryFn: () => playerAPI.getAuctionPlayers(),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  // NORMALIZE DATA

  const auctionPlayers = useMemo(
    () => auctionQuery.data?.players ?? [],
    [auctionQuery.data?.players],
  )

  const totalAuction = Number.isFinite(Number(auctionQuery.data?.total_players))
    ? Number(auctionQuery.data?.total_players)
    : auctionPlayers.length

  // FILTER OPTIONS

  const countries = useMemo(
    () =>
      Array.from(
        new Set(
          auctionPlayers
            .map((player) => player.country?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [auctionPlayers],
  )

  const specialisms = useMemo(
    () =>
      Array.from(
        new Set(
          auctionPlayers
            .map((player) => player.specialism?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [auctionPlayers],
  )

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          auctionPlayers
            .map((player) => player.player_category?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [auctionPlayers],
  )

  // FILTER AUCTION PLAYERS

  const filteredPlayers = useMemo(() => {
    let result = [...auctionPlayers]

    if (selectedCountry !== 'All Countries') {
      result = result.filter(
        (player) => (player.country ?? '').trim() === selectedCountry,
      )
    }

    if (selectedSpecialism !== 'All Specialisms') {
      result = result.filter(
        (player) => (player.specialism ?? '').trim() === selectedSpecialism,
      )
    }

    if (selectedCategory !== 'All Categories') {
      result = result.filter(
        (player) => (player.player_category ?? '').trim() === selectedCategory,
      )
    }

    if (search.trim()) {
      const query = search.trim().toLocaleLowerCase()

      result = result.filter((player) => {
        const searchableFields = [
  player.player_name,
  player.country,
  player.specialism,
  player.player_category,
  player.ipl_2026_team,
  player.auction_set,
  player.auction_status,
  player.sold_to,
]

        return searchableFields.some((value) =>
          String(value ?? '').toLocaleLowerCase().includes(query),
        )
      })
    }

    result.sort((a, b) => {
      const nameComparison = (a.player_name ?? '').localeCompare(
        b.player_name ?? '',
      )

      if (sortOrder === 'name') return nameComparison

      const priceA = Number(a.reserve_price_lakh ?? 0)
      const priceB = Number(b.reserve_price_lakh ?? 0)
      const priceComparison = sortOrder === 'price-high'
        ? priceB - priceA
        : priceA - priceB

      return priceComparison || nameComparison
    })

    return result
  }, [
    auctionPlayers,
    selectedCountry,
    selectedSpecialism,
    selectedCategory,
    search,
    sortOrder,
  ])

  // RESET FILTERS

  const resetFilters = () => {
    setSearch('')
    setSelectedCountry('All Countries')
    setSelectedSpecialism('All Specialisms')
    setSelectedCategory('All Categories')
    setSortOrder('name')
  }

  // THEME CLASSES

  const cardClass = isDark
    ? 'border-white/[0.07] bg-[#111B2D]'
    : 'border-slate-200 bg-white'

  const headingClass = isDark ? 'text-white' : 'text-slate-900'
  const mutedClass = isDark ? 'text-slate-400' : 'text-slate-500'

  const inputClass = isDark
    ? 'border-white/10 bg-[#0B1424] text-white placeholder:text-slate-500'
    : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'

  const selectClass = isDark
    ? 'border-white/10 bg-[#0B1424] text-white'
    : 'border-slate-200 bg-slate-50 text-slate-800'

  // LOADING SCREEN

  if (auctionQuery.isLoading) {
    return (
      <div className="flex min-h-112.5 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="animate-spin text-purple-500" size={30} />
          <p className={mutedClass}>Loading IPL auction registrations...</p>
        </div>
      </div>
    )
  }

  // ERROR SCREEN

  if (auctionQuery.isError) {
    return (
      <div className={`rounded-2xl border p-8 text-center ${cardClass}`}>
        <Gavel className="mx-auto mb-4 text-red-400" size={32} />

        <h2 className={`text-lg font-bold ${headingClass}`}>
          Unable to load auction pool
        </h2>

        <p className={`mt-2 text-sm ${mutedClass}`}>
          Please check whether your FastAPI backend is running
          and the auction dataset is available.
        </p>

        <button
          onClick={() => auctionQuery.refetch()}
          className="mt-5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-500"
        >
          Retry
        </button>
      </div>
    )
  }

  // MAIN UI

  return (
    <div className="space-y-8 pb-8">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-purple-500" />

            <span className="text-xs font-bold uppercase tracking-[0.18em] text-purple-500">
              IPL 2027 Database
            </span>
          </div>

          <h1 className={`text-2xl font-extrabold tracking-tight sm:text-3xl ${headingClass}`}>
            Auction Pool
          </h1>

          <p className={`mt-2 text-sm ${mutedClass}`}>
            Explore players registered for the IPL 2027 auction.
          </p>
        </div>

        <div className={`flex items-center gap-4 rounded-xl border px-4 py-3 ${cardClass}`}>
          <Users size={20} className="text-purple-500" />

          <div>
            <p className={`text-xs ${mutedClass}`}>
              Auction Registrations
            </p>

            <p className={`text-lg font-extrabold ${headingClass}`}>
              {totalAuction.toLocaleString('en-IN')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => auctionQuery.refetch()}
            disabled={auctionQuery.isFetching}
            aria-label="Refresh auction player list"
            title="Refresh auction player list"
            className={`ml-2 rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isDark
                ? 'border-white/10 text-slate-300 hover:bg-white/5'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <RefreshCw size={16} className={auctionQuery.isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* AUCTION SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-xs font-medium ${mutedClass}`}>
                Total Registrations
              </p>

              <h3 className={`mt-2 text-2xl font-extrabold ${headingClass}`}>
                {totalAuction}
              </h3>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
              <Users size={22} />
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-xs font-medium ${mutedClass}`}>
                Countries Represented
              </p>

              <h3 className={`mt-2 text-2xl font-extrabold ${headingClass}`}>
                {countries.length}
              </h3>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Globe size={22} />
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-xs font-medium ${mutedClass}`}>
                Player Specialisms
              </p>

              <h3 className={`mt-2 text-2xl font-extrabold ${headingClass}`}>
                {specialisms.length}
              </h3>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <Gavel size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* AUCTION PLAYER DIRECTORY */}

      <section className={`overflow-hidden rounded-2xl border ${cardClass}`}>

        {/* SECTION HEADER */}

        <div className="border-b border-inherit p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
                <Gavel size={22} />
              </div>

              <div>
                <h2 className={`text-lg font-bold ${headingClass}`}>
                  Registered Players
                </h2>

                <p className={`mt-1 text-xs ${mutedClass}`}>
                  Search and analyse the complete auction registration list.
                </p>
              </div>
            </div>

            <span className="w-fit rounded-lg bg-purple-500/10 px-3 py-2 text-xs font-semibold text-purple-500">
              {totalAuction} Players
            </span>
          </div>
        </div>

        {/* SEARCH AND FILTERS */}

        <div className="space-y-4 border-b border-inherit p-5">

          <div className="relative">
            <Search
              size={18}
              className={`absolute left-4 top-1/2 -translate-y-1/2 ${mutedClass}`}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player, country, specialism or category..."
              className={`w-full rounded-xl border py-3 pl-11 pr-11 text-sm outline-none transition focus:border-purple-500 ${inputClass}`}
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                className={`absolute right-4 top-1/2 -translate-y-1/2 ${mutedClass}`}
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className={`w-full rounded-xl border px-3 py-3 text-sm outline-none focus:border-purple-500 ${selectClass}`}
            >
              <option value="All Countries">All Countries</option>

              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>

            <select
              value={selectedSpecialism}
              onChange={(e) => setSelectedSpecialism(e.target.value)}
              className={`w-full rounded-xl border px-3 py-3 text-sm outline-none focus:border-purple-500 ${selectClass}`}
            >
              <option value="All Specialisms">All Specialisms</option>

              {specialisms.map((specialism) => (
                <option key={specialism} value={specialism}>
                  {specialism}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={`w-full rounded-xl border px-3 py-3 text-sm outline-none focus:border-purple-500 ${selectClass}`}
            >
              <option value="All Categories">All Categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className={`w-full rounded-xl border px-3 py-3 text-sm outline-none focus:border-purple-500 ${selectClass}`}
            >
              <option value="name">Sort: Player Name</option>
              <option value="price-high">Reserve Price: High to Low</option>
              <option value="price-low">Reserve Price: Low to High</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-xs ${mutedClass}`}>
              Showing {filteredPlayers.length.toLocaleString('en-IN')} of {totalAuction.toLocaleString('en-IN')} auction players
            </p>

            <button
              onClick={resetFilters}
              className="flex items-center gap-2 text-xs font-semibold text-purple-500 transition hover:text-purple-400"
            >
              <RefreshCw size={13} />
              Reset Filters
            </button>
          </div>
        </div>

        {/* AUCTION TABLE */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-300 text-left">
            <thead className={isDark ? 'bg-white/2.5' : 'bg-slate-50'}>
              <tr className={`text-[11px] font-bold uppercase tracking-wider ${mutedClass}`}>
  <th className="px-6 py-4">Player</th>
  <th className="px-6 py-4">Country</th>
  <th className="px-6 py-4">Specialism</th>
  <th className="px-6 py-4">Category / Experience</th>
  <th className="px-6 py-4">Previous IPL Team</th>
  <th className="px-6 py-4 text-right">Reserve Price</th>
  <th className="px-6 py-4 text-right">Final Price</th>
  <th className="px-6 py-4 text-center">Auction Status</th>
  <th className="px-6 py-4">Purchased By</th>
</tr>
            </thead>

            <tbody className="divide-y divide-inherit">
              {filteredPlayers.map((player, index) => (
                <tr
                  key={`auction-${player.list_sr_no ?? index}-${player.player_name}`}
                  className={`transition ${
                    isDark ? 'hover:bg-white/2.5' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
                        <CircleUserRound size={21} />
                      </div>

                      <div>
                        <p className={`text-sm font-bold ${headingClass}`}>
                          {player.player_name}
                        </p>

                        <p className={`mt-0.5 text-[11px] ${mutedClass}`}>
                          {player.age != null
                            ? `${player.age} years`
                            : 'Age not listed'}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Globe size={15} className="text-purple-500" />

                      <span className={`text-xs font-semibold ${headingClass}`}>
                        {player.country || 'Not listed'}
                      </span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className="inline-flex rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-[11px] font-semibold text-purple-500">
                      {player.specialism || 'Not specified'}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div>
                      <span className={`text-xs font-semibold ${headingClass}`}>
                        {player.player_category || 'Not listed'}
                      </span>

                      <p className={`mt-1 text-[10px] ${mutedClass}`}>
                        {player.ipl_matches ?? 0} IPL matches
                      </p>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className={`text-xs font-semibold ${headingClass}`}>
                      {player.ipl_2026_team || 'No recorded team'}
                    </span>
                    {player.ipl_2026_matches != null && (
                      <p className={`mt-1 text-[10px] ${mutedClass}`}>
                        {player.ipl_2026_matches} matches in 2026
                      </p>
                    )}
                  </td>

                  {/* RESERVE PRICE */}

<td className="px-6 py-4 text-right">
  <div className="inline-flex items-center justify-end gap-1 text-sm font-extrabold text-purple-500">
    <IndianRupee size={14} />

    {player.reserve_price_lakh != null
      ? player.reserve_price_lakh.toLocaleString('en-IN')
      : 'N/A'}
  </div>

  <p className={`mt-0.5 text-[10px] ${mutedClass}`}>
    Reserve · Lakh
  </p>
</td>

{/* FINAL AUCTION PRICE */}

<td className="px-6 py-4 text-right">
  {player.final_price_lakh != null ? (
    <>
      <div className="inline-flex items-center justify-end gap-1 text-sm font-extrabold text-emerald-500">
        <IndianRupee size={14} />

        {Number(player.final_price_lakh).toLocaleString('en-IN')}
      </div>

      <p className={`mt-0.5 text-[10px] ${mutedClass}`}>
        Selling price · Lakh
      </p>
    </>
  ) : (
    <span className={`text-xs ${mutedClass}`}>
      N/A
    </span>
  )}
</td>

{/* AUCTION STATUS */}

<td className="px-6 py-4 text-center">
  {player.auction_status ? (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1 text-[11px] font-bold ${
        player.auction_status.toLowerCase().includes('sold')
          ? 'bg-emerald-500/10 text-emerald-500'
          : player.auction_status.toLowerCase().includes('unsold')
            ? 'bg-red-500/10 text-red-400'
            : 'bg-amber-500/10 text-amber-500'
      }`}
    >
      {player.auction_status}
    </span>
  ) : (
    <span className={`text-xs ${mutedClass}`}>
      Not available
    </span>
  )}
</td>

{/* PURCHASING TEAM */}

<td className="px-6 py-4">
  <span className={`text-xs font-bold ${headingClass}`}>
    {player.sold_to || '—'}
  </span>
</td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredPlayers.length === 0 && (
            <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
              <Gavel size={32} className={mutedClass} />

              <h3 className={`mt-4 text-base font-bold ${headingClass}`}>
                No auction players found
              </h3>

              <p className={`mt-2 text-sm ${mutedClass}`}>
                Try changing your search or filters.
              </p>

              <button
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className={`border-t border-inherit px-5 py-4 ${isDark ? 'bg-white/1.5' : 'bg-slate-50'}`}>
          <p className={`text-[11px] leading-relaxed ${mutedClass}`}>
            <strong>Data note:</strong> Reserve prices are displayed in INR Lakh and are not final auction prices. Previous IPL team and match information is historical context only; it does not indicate a player's 2027 franchise. Auction registrations remain separate from franchise squad records until a player is officially assigned.
          </p>
        </div>
      </section>
    </div>
  )
}