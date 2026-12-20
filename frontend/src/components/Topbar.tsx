import { useEffect, useRef, useState } from 'react'
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  Users,
  UserRound,
  LayoutDashboard,
  LoaderCircle,
} from 'lucide-react'

export interface GlobalSearchResult {
  id: string
  label: string
  detail: string
  category: 'Page' | 'Team' | 'Player'
  page: string
  query?: string
  playerTab?: 'retained' | 'released' | 'traded' | 'auction'
  teamShort?: string
}

interface TopbarProps {
  onMenuClick: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  searchQuery: string
  onSearchChange: (value: string) => void
  searchResults: GlobalSearchResult[]
  searchLoading: boolean
  onSelectSearchResult: (result: GlobalSearchResult) => void
  showBrand?: boolean
}

export default function Topbar({
  onMenuClick,
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
  searchResults,
  searchLoading,
  onSelectSearchResult,
  showBrand = false,
}: TopbarProps) {
  const isDark = theme === 'dark'
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const showResults = isSearchFocused && searchQuery.trim().length >= 2

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchFocused(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const resultIcon = (category: GlobalSearchResult['category']) => {
    if (category === 'Team') return <Users size={16} />
    if (category === 'Player') return <UserRound size={16} />
    return <LayoutDashboard size={16} />
  }

  return (
    <header
      className={`sticky top-0 z-30 flex h-19 items-center justify-between gap-4 border-b px-5 backdrop-blur-xl transition-colors duration-200 md:px-8 ${
        isDark
          ? 'border-slate-800 bg-[#0b1220]/95'
          : 'border-slate-200 bg-white/95'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 transition-all ${
            showBrand
              ? isDark
                ? 'border-slate-700 bg-slate-800/70 text-slate-100 hover:border-blue-500 hover:bg-slate-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:bg-blue-50'
              : `border-transparent p-2 lg:hidden ${
                  isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`
          }`}
          aria-label="Open sidebar navigation menu"
          aria-controls="main-sidebar-navigation"
          aria-expanded={false}
          title="Open navigation menu"
        >
          <Menu size={21} />
          {showBrand && (
            <span className="text-xs font-semibold sm:inline">Menu</span>
          )}
        </button>

        {showBrand && (
          <button
            type="button"
            onClick={() =>
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
            className="hidden flex-col items-start sm:flex"
            aria-label="CricketIntel home"
          >
            <span className="text-xl font-black tracking-tight">
              <span className="text-[#22a7ee]">Cricket</span>
              <span className={isDark ? 'text-white' : 'text-slate-900'}>
                Intel
              </span>
            </span>

            <span className="mt-0.5 text-[10px] font-semibold tracking-[1.5px] text-[#2299ee]">
              AUCTION INTELLIGENCE
            </span>
          </button>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 md:gap-3">
        <div ref={searchContainerRef} className="relative">
          <div
            className={`flex h-10 w-[min(46vw,220px)] items-center gap-2 rounded-xl border px-3 transition focus-within:border-blue-500 sm:w-56 lg:w-72 ${
              isDark
                ? 'border-slate-700 bg-slate-900/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Search
              size={17}
              className={isDark ? 'text-slate-500' : 'text-slate-400'}
            />

            <input
              type="search"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setIsSearchFocused(false)

                if (event.key === 'Enter' && searchResults[0]) {
                  onSelectSearchResult(searchResults[0])
                  setIsSearchFocused(false)
                }
              }}
              placeholder="Search teams, players, pages..."
              aria-label="Search all teams, players and pages"
              aria-expanded={showResults}
              className={`w-full bg-transparent text-xs outline-none ${
                isDark
                  ? 'text-white placeholder:text-slate-500'
                  : 'text-slate-900 placeholder:text-slate-400'
              }`}
            />

            {searchLoading ? (
              <LoaderCircle
                size={15}
                className="animate-spin text-blue-500"
              />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className={isDark ? 'text-slate-400' : 'text-slate-500'}
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          {showResults && (
            <div
              className={`absolute right-0 top-12 z-50 max-h-[min(70vh,460px)] w-[min(90vw,390px)] overflow-y-auto rounded-2xl border p-2 shadow-2xl ${
                isDark
                  ? 'border-slate-700 bg-[#101a2b]'
                  : 'border-slate-200 bg-white'
              }`}
            >
              {searchResults.length > 0 ? (
                <>
                  <p
                    className={`px-3 py-2 text-[10px] font-bold uppercase tracking-widest ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    Search results
                  </p>

                  {searchResults.map((result) => (
                    <button
                      type="button"
                      key={result.id}
                      onClick={() => {
                        onSelectSearchResult(result)
                        setIsSearchFocused(false)
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        isDark
                          ? 'text-slate-200 hover:bg-slate-800'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isDark
                            ? 'bg-blue-500/15 text-blue-400'
                            : 'bg-blue-50 text-blue-600'
                        }`}
                      >
                        {resultIcon(result.category)}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {result.label}
                        </span>

                        <span
                          className={`block truncate text-[11px] ${
                            isDark ? 'text-slate-500' : 'text-slate-500'
                          }`}
                        >
                          {result.detail}
                        </span>
                      </span>

                      <span
                        className={`rounded-md px-2 py-1 text-[9px] font-bold uppercase ${
                          isDark
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {result.category}
                      </span>
                    </button>
                  ))}
                </>
              ) : (
                <p
                  className={`px-3 py-5 text-center text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {searchLoading
                    ? 'Searching teams, players and pages...'
                    : 'No matching teams, players or pages found.'}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
            isDark
              ? 'border-slate-700 bg-slate-900 text-yellow-400 hover:bg-slate-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
            isDark
              ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Bell size={18} />

          <span
            className={`absolute right-2.5 top-2 h-2 w-2 rounded-full border-2 ${
              isDark ? 'border-[#0b1220]' : 'border-white'
            } bg-blue-500`}
          />
        </button>

        <div
          className={`hidden items-center gap-2 rounded-xl border px-3 py-2 xl:flex ${
            isDark
              ? 'border-slate-700 bg-slate-900/70'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />

          <span
            className={`text-xs font-semibold ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            IPL 2027
          </span>

          <ChevronDown
            size={14}
            className={isDark ? 'text-slate-500' : 'text-slate-400'}
          />
        </div>
      </div>
    </header>
  )
}