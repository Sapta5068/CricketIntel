import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

import Sidebar from './components/Sidebar'
import Topbar, { type GlobalSearchResult } from './components/Topbar'
import { playerAPI } from './services/api'

import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Teams from './pages/Teams'
import Players from './pages/Players'
import AuctionPool from './pages/AuctionPool'
import FinancialAnalytics from './pages/FinancialAnalytics'
import AuctionInsights from './pages/AuctionInsights'
import TeamIntelligence from './pages/TeamIntelligence'
import MakeMyOwnTeam from './pages/MakeMyOwnTeam'
import AuctionWarRoom from './pages/AuctionWarRoom'
import KnowAboutPlayers from './pages/KnowAboutPlayers'
import AuctionSummary from './pages/AuctionSummary'
import MakeYourPlaying12 from './pages/MakeYourPlaying12'

type Theme = 'dark' | 'light'

const PAGE_SEARCH_ITEMS = [
  { name: 'Dashboard', keywords: 'overview home summary' },
  { name: 'Teams', keywords: 'team analytics franchises squad' },
  { name: 'Players', keywords: 'player database retained released traded' },
  { name: 'Auction Pool', keywords: 'auction registered players pool' },
  { name: 'Financial Analytics', keywords: 'finance purse budget money salary cap' },
  { name: 'Auction Insights', keywords: 'insights strategy targets weaknesses' },
  { name: 'Team Intelligence', keywords: 'team intelligence quality strengths weaknesses' },
  { name: 'Make My Own Team', keywords: 'build your own team squad builder' },
  { name: 'Auction War Room', keywords: 'mock auction live auction simulator' },
  { name: 'Know About Players', keywords: 'player scouting profiles age strengths roles' },
  { name: 'Auction Summary', keywords: 'auction results sold unsold highest bid spending teams summary' },
  { name: 'Make Your Playing 12', keywords: 'playing xi eleven impact player twelfth player overseas indian lineup team selection' },
]

const IPL_TEAMS = [
  { short: 'CSK', name: 'Chennai Super Kings' },
  { short: 'DC', name: 'Delhi Capitals' },
  { short: 'GT', name: 'Gujarat Titans' },
  { short: 'KKR', name: 'Kolkata Knight Riders' },
  { short: 'LSG', name: 'Lucknow Super Giants' },
  { short: 'MI', name: 'Mumbai Indians' },
  { short: 'PBKS', name: 'Punjab Kings' },
  { short: 'RR', name: 'Rajasthan Royals' },
  { short: 'RCB', name: 'Royal Challengers Bengaluru' },
  { short: 'SRH', name: 'Sunrisers Hyderabad' },
]

function getPlayerName(player: Record<string, unknown>): string {
  return String(player.player_name ?? player.name ?? 'Unknown player')
}

function getPlayerTeam(player: Record<string, unknown>): string {
  return String(player.team ?? player.ipl_2026_team ?? player.previous_team ?? 'Auction Pool')
}

export default function App() {
  const [showDashboard, setShowDashboard] = useState(false)
  const [activePage, setActivePage] = useState('Dashboard')
  const [theme, setTheme] = useState<Theme>('dark')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GlobalSearchResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [selectedSearchTarget, setSelectedSearchTarget] = useState<GlobalSearchResult | null>(null)
  const [scoutingSearchQuery, setScoutingSearchQuery] = useState('')

  const isDark = theme === 'dark'

  const handleNavigation = (page: string) => {
    setActivePage(page)
    setShowDashboard(true)
    setMobileSidebarOpen(false)
    setSearchQuery('')
    setSearchResults([])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleThemeToggle = () => {
    setTheme((previousTheme) => previousTheme === 'dark' ? 'light' : 'dark')
  }

  const handleExplore = () => handleNavigation('Dashboard')

  const handleHome = () => {
    setShowDashboard(false)
    setMobileSidebarOpen(false)
    setSearchQuery('')
    setSearchResults([])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Search pages, franchise names/codes, retained/released/traded players,
  // and the separate auction pool. A short debounce avoids an API call per keystroke.
  useEffect(() => {
    const query = searchQuery.trim()
    if (query.length < 2) {
      return
    }

    let isCurrentRequest = true

    const timer = window.setTimeout(async () => {
      if (!isCurrentRequest) return
      setSearchLoading(true)

      const normalized = query.toLowerCase()
      const results: GlobalSearchResult[] = []

      PAGE_SEARCH_ITEMS
        .filter((page) => `${page.name} ${page.keywords}`.toLowerCase().includes(normalized))
        .forEach((page) => results.push({
          id: `page-${page.name}`,
          label: page.name,
          detail: 'Open section',
          category: 'Page',
          page: page.name,
        }))

      IPL_TEAMS
        .filter((team) => team.short.toLowerCase().includes(normalized) || team.name.toLowerCase().includes(normalized))
        .forEach((team) => results.push({
          id: `team-${team.short}`,
          label: team.name,
          detail: `${team.short} · IPL franchise`,
          category: 'Team',
          page: 'Teams',
          query: team.short,
        }))

      const [squadResponse, auctionResponse] = await Promise.allSettled([
        playerAPI.search(query, 'all'),
        playerAPI.getAuctionPlayers({ search: query }),
      ])

      if (!isCurrentRequest) return

      if (squadResponse.status === 'fulfilled') {
        const payload = squadResponse.value as { players?: unknown[] }
        const players = Array.isArray(payload?.players) ? payload.players : []
        players.slice(0, 8).forEach((item, index) => {
          const player = item as Record<string, unknown>
          const name = getPlayerName(player)
          results.push({
            id: `squad-player-${name}-${index}`,
            label: name,
            detail: `${getPlayerTeam(player)} · ${String(player.player_type ?? player.status ?? 'Squad player')}`,
            category: 'Player',
            page: 'Players',
            query: name,
          })
        })
      }

      if (auctionResponse.status === 'fulfilled') {
        const payload = auctionResponse.value as { players?: unknown[] }
        const players = Array.isArray(payload?.players) ? payload.players : []
        players.slice(0, 8).forEach((item, index) => {
          const player = item as Record<string, unknown>
          const name = getPlayerName(player)
          if (results.some((result) => result.category === 'Player' && result.label.toLowerCase() === name.toLowerCase())) return
          results.push({
            id: `auction-player-${name}-${index}`,
            label: name,
            detail: `${String(player.specialism ?? 'Auction player')} · Auction Pool`,
            category: 'Player',
            page: 'Auction Pool',
            query: name,
          })
        })
      }

      if (isCurrentRequest) {
        setSearchResults(results.slice(0, 14))
        setSearchLoading(false)
      }
    }, 300)

    return () => {
      isCurrentRequest = false
      window.clearTimeout(timer)
    }
  }, [searchQuery])

  const handleSelectSearchResult = (result: GlobalSearchResult) => {
    setSelectedSearchTarget(result)
    if (result.page === 'Know About Players') {
      setScoutingSearchQuery(result.query ?? result.label)
    }
    handleNavigation(result.page)
  }

  return (
    <div className={`min-h-screen w-full transition-colors duration-200 ${
      isDark ? 'bg-[#080e1a] text-slate-100' : 'bg-[#f5f7fb] text-slate-900'
    }`}>
      <Sidebar
        activePage={showDashboard ? activePage : ''}
        onNavigate={handleNavigation}
        onHomeClick={handleHome}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((previous) => !previous)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        theme={theme}
        overlay={!showDashboard}
      />

      <main className={`min-h-screen min-w-0 transition-all duration-300 ${
        showDashboard ? sidebarCollapsed ? 'lg:ml-19' : 'lg:ml-65' : ''
      }`}>
        <Topbar
          onMenuClick={() => setMobileSidebarOpen(true)}
          theme={theme}
          onToggleTheme={handleThemeToggle}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchResults={searchResults}
          searchLoading={searchQuery.trim().length >= 2 && searchLoading}
          onSelectSearchResult={handleSelectSearchResult}
          showBrand={!showDashboard}
        />

        {!showDashboard && (
          <Landing
            onExplore={handleExplore}
            onNavigate={handleNavigation}
            theme={theme}
          />
        )}

        {showDashboard && (
          <>
            <div className={`mx-auto min-h-[calc(100vh-76px)] w-full max-w-[1600px] px-4 py-5 transition-colors duration-200 sm:px-6 lg:px-8 ${
              isDark ? 'bg-[#080e1a]' : 'bg-[#f5f7fb]'
            }`}>
              <div className="mb-5">
                <button
                  type="button"
                  onClick={handleHome}
                  className={`group inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    isDark ? 'text-slate-400 hover:bg-white/5 hover:text-white' : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <ArrowLeft size={15} className="transition group-hover:-translate-x-1" />
                  Back to Homepage
                </button>
              </div>

              {activePage === 'Dashboard' && <Dashboard theme={theme} />}
              {activePage === 'Teams' && <Teams theme={theme} searchTarget={selectedSearchTarget} />}
              {activePage === 'Players' && <Players theme={theme} searchTarget={selectedSearchTarget} />}
              {activePage === 'Auction Pool' && <AuctionPool theme={theme} />}
              {activePage === 'Financial Analytics' && <FinancialAnalytics theme={theme} />}
              {activePage === 'Auction Insights' && <AuctionInsights theme={theme} />}
              {activePage === 'Team Intelligence' && <TeamIntelligence theme={theme} />}
              {activePage === 'Make My Own Team' && <MakeMyOwnTeam theme={theme} />}
              {activePage === 'Auction War Room' && <AuctionWarRoom theme={theme} />}
              {activePage === 'Know About Players' && <KnowAboutPlayers theme={theme} globalSearchQuery={scoutingSearchQuery} onGlobalSearchChange={setScoutingSearchQuery} />}
              {activePage === 'Auction Summary' && <AuctionSummary />}
              {activePage === 'Make Your Playing 12' && <MakeYourPlaying12 theme={theme} />}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
