import { useEffect, useState } from 'react'
import { ArrowLeft, LogOut, LoaderCircle, UserRound } from 'lucide-react'

import Sidebar from './components/Sidebar'
import Topbar, { type GlobalSearchResult } from './components/Topbar'
import { playerAPI } from './services/api'
import { useAuth } from './context/useAuth'

import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Teams from './pages/Teams'
import Players from './pages/Players'
import AuctionPool from './pages/AuctionPool'
import FinancialAnalytics from './pages/FinancialAnalytics'
import AuctionInsights from './pages/AuctionInsights'
import TeamIntelligence from './pages/TeamIntelligence'
import SWOTAnalysis from './pages/SWOTAnalysis'
import MakeMyOwnTeam from './pages/MakeMyOwnTeam'
import AuctionWarRoom from './pages/AuctionWarRoom'
import KnowAboutPlayers from './pages/KnowAboutPlayers'
import AuctionSummary from './pages/AuctionSummary'
import MakeYourPlaying12 from './pages/MakeYourPlaying12'

import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

type Theme = 'dark' | 'light'
type AuthView = 'login' | 'register' | 'forgot' | 'reset' | null

const PAGE_SEARCH_ITEMS = [
  { name: 'Dashboard', keywords: 'overview home summary' },
  { name: 'Teams', keywords: 'team analytics franchises squad' },
  { name: 'Players', keywords: 'player database retained released traded' },
  { name: 'Auction Pool', keywords: 'auction registered players pool' },
  { name: 'Financial Analytics', keywords: 'finance purse budget money salary cap' },
  { name: 'Auction Insights', keywords: 'insights strategy targets weaknesses' },
  { name: 'Team Intelligence', keywords: 'team intelligence quality strengths weaknesses' },
  { name: 'SWOT Analysis', keywords: 'swot strengths weaknesses opportunities threats team verdict auction impact squad analysis' },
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
  return String(
    player.team ?? player.ipl_2026_team ?? player.previous_team ?? 'Auction Pool',
  )
}

export default function App() {
  const { user, loading, signOut } = useAuth()

  const [showDashboard, setShowDashboard] = useState(false)
  const [activePage, setActivePage] = useState('Dashboard')
  const [theme, setTheme] = useState<Theme>('dark')

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GlobalSearchResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)

  const [selectedSearchTarget, setSelectedSearchTarget] =
    useState<GlobalSearchResult | null>(null)

  const [scoutingSearchQuery, setScoutingSearchQuery] = useState('')

  // Initialize password recovery directly from the URL.
  const [authView, setAuthView] = useState<AuthView>(() => {
    const params = new URLSearchParams(window.location.search)

    return params.get('auth') === 'reset' ? 'reset' : null
  })

  const [pendingPage, setPendingPage] = useState('Dashboard')
  const [logoutLoading, setLogoutLoading] = useState(false)

  const isDark = theme === 'dark'

  // Derive the current authentication screen.
  // Successful login automatically opens the dashboard.
  const currentAuthView: AuthView =
    user && authView === 'login' ? null : authView

  // Determine whether the authenticated dashboard should be visible.
  const dashboardVisible =
    showDashboard || (Boolean(user) && authView === 'login')

  // Select the page requested before login.
  const currentPage =
    user && authView === 'login' ? pendingPage : activePage

  // Navigate between dashboard pages.
  const handleNavigation = (page: string) => {
    if (!user) {
      setPendingPage(page)
      setAuthView('login')
      setShowDashboard(false)
      setMobileSidebarOpen(false)
      setSearchResults([])
      setSearchLoading(false)
      return
    }

    setActivePage(page)
    setShowDashboard(true)
    setAuthView(null)
    setMobileSidebarOpen(false)
    setSearchQuery('')
    setSearchResults([])
    setSearchLoading(false)

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Change application theme.
  const handleThemeToggle = () => {
    setTheme((previousTheme) =>
      previousTheme === 'dark' ? 'light' : 'dark',
    )
  }

  // Open dashboard from landing page.
  const handleExplore = () => {
    handleNavigation('Dashboard')
  }

  // Return to public homepage.
  const handleHome = () => {
    setShowDashboard(false)
    setAuthView(null)
    setMobileSidebarOpen(false)
    setSearchQuery('')
    setSearchResults([])
    setSearchLoading(false)

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Return to login after password recovery.
  const handleBackToLogin = async () => {
    // A password recovery session may already be authenticated.
    // Sign it out so the login screen remains visible.
    if (user) {
      try {
        await signOut()
      } catch (error) {
        console.error('Unable to end password recovery session:', error)
      }
    }

    setShowDashboard(false)
    setAuthView('login')
    setMobileSidebarOpen(false)

    const url = new URL(window.location.href)
    url.searchParams.delete('auth')

    window.history.replaceState({}, '', url.toString())
  }

  // Logout authenticated user.
  const handleLogout = async () => {
    try {
      setLogoutLoading(true)

      await signOut()

      setShowDashboard(false)
      setAuthView(null)
      setActivePage('Dashboard')
      setSearchQuery('')
      setSearchResults([])
      setSearchLoading(false)
      setSelectedSearchTarget(null)
      setMobileSidebarOpen(false)

      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      console.error('Logout failed:', error)
      window.alert('Unable to log out. Please try again.')
    } finally {
      setLogoutLoading(false)
    }
  }

  // Handle global search input.
  const handleSearchChange = (value: string) => {
    setSearchQuery(value)

    if (value.trim().length < 2) {
      setSearchResults([])
      setSearchLoading(false)
    }
  }

  // Global search: pages, teams, squad players and auction pool.
  useEffect(() => {
    const query = searchQuery.trim()

    if (
      query.length < 2 ||
      !user ||
      !dashboardVisible ||
      loading
    ) {
      return
    }

    let isCurrentRequest = true

    const timer = window.setTimeout(async () => {
      if (!isCurrentRequest) return

      setSearchLoading(true)

      const normalized = query.toLowerCase()
      const results: GlobalSearchResult[] = []

      // Search application pages.
      PAGE_SEARCH_ITEMS
        .filter((page) =>
          `${page.name} ${page.keywords}`
            .toLowerCase()
            .includes(normalized),
        )
        .forEach((page) => {
          results.push({
            id: `page-${page.name}`,
            label: page.name,
            detail: 'Open section',
            category: 'Page',
            page: page.name,
          })
        })

      // Search IPL teams.
      IPL_TEAMS
        .filter(
          (team) =>
            team.short.toLowerCase().includes(normalized) ||
            team.name.toLowerCase().includes(normalized),
        )
        .forEach((team) => {
          results.push({
            id: `team-${team.short}`,
            label: team.name,
            detail: `${team.short} · IPL franchise`,
            category: 'Team',
            page: 'Teams',
            query: team.short,
          })
        })

      // Search squad players and auction players.
      const [squadResponse, auctionResponse] = await Promise.allSettled([
        playerAPI.search(query, 'all'),
        playerAPI.getAuctionPlayers({ search: query }),
      ])

      if (!isCurrentRequest) return

      // Squad player results.
      if (squadResponse.status === 'fulfilled') {
        const payload = squadResponse.value as {
          players?: unknown[]
        }

        const players = Array.isArray(payload?.players)
          ? payload.players
          : []

        players.slice(0, 8).forEach((item, index) => {
          const player = item as Record<string, unknown>
          const name = getPlayerName(player)

          results.push({
            id: `squad-player-${name}-${index}`,
            label: name,
            detail: `${getPlayerTeam(player)} · ${String(
              player.player_type ?? player.status ?? 'Squad player',
            )}`,
            category: 'Player',
            page: 'Players',
            query: name,
          })
        })
      }

      // Auction pool player results.
      if (auctionResponse.status === 'fulfilled') {
        const payload = auctionResponse.value as {
          players?: unknown[]
        }

        const players = Array.isArray(payload?.players)
          ? payload.players
          : []

        players.slice(0, 8).forEach((item, index) => {
          const player = item as Record<string, unknown>
          const name = getPlayerName(player)

          const alreadyExists = results.some(
            (result) =>
              result.category === 'Player' &&
              result.label.toLowerCase() === name.toLowerCase(),
          )

          if (alreadyExists) return

          results.push({
            id: `auction-player-${name}-${index}`,
            label: name,
            detail: `${String(
              player.specialism ?? 'Auction player',
            )} · Auction Pool`,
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
  }, [searchQuery, user, dashboardVisible, loading])

  // Handle selected global search result.
  const handleSelectSearchResult = (result: GlobalSearchResult) => {
    setSelectedSearchTarget(result)

    if (result.page === 'Know About Players') {
      setScoutingSearchQuery(result.query ?? result.label)
    }

    handleNavigation(result.page)
  }

  // Wait for Supabase session restoration.
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e1a] text-white">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle
            size={36}
            className="animate-spin text-blue-400"
          />

          <p className="text-sm text-slate-400">
            Loading CricketIntel...
          </p>
        </div>
      </div>
    )
  }

  // Login screen.
  if (currentAuthView === 'login') {
    return (
      <Login
        theme={theme}
        onRegister={() => setAuthView('register')}
        onForgotPassword={() => setAuthView('forgot')}
        onBackToHome={handleHome}
      />
    )
  }

  // Registration screen.
  if (currentAuthView === 'register') {
    return (
      <Register
        theme={theme}
        onLogin={() => setAuthView('login')}
        onBackToHome={handleHome}
      />
    )
  }

  // Forgot password screen.
  if (currentAuthView === 'forgot') {
    return (
      <ForgotPassword
        theme={theme}
        onBackToLogin={() => setAuthView('login')}
      />
    )
  }

  // Reset password screen.
  if (currentAuthView === 'reset') {
    return (
      <ResetPassword
        theme={theme}
        onBackToLogin={handleBackToLogin}
      />
    )
  }

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-200 ${
        isDark
          ? 'bg-[#080e1a] text-slate-100'
          : 'bg-[#f5f7fb] text-slate-900'
      }`}
    >
      {/* Sidebar */}
      <Sidebar
        activePage={dashboardVisible ? currentPage : ''}
        onNavigate={handleNavigation}
        onHomeClick={handleHome}
        collapsed={sidebarCollapsed}
        onToggle={() =>
          setSidebarCollapsed((previous) => !previous)
        }
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        theme={theme}
        overlay={!dashboardVisible}
      />

      <main
        className={`min-h-screen min-w-0 transition-all duration-300 ${
          dashboardVisible
            ? sidebarCollapsed
              ? 'lg:ml-19'
              : 'lg:ml-65'
            : ''
        }`}
      >
        {/* Topbar */}
        <Topbar
        onLoginClick={() => {
  setPendingPage('Dashboard')
  setAuthView('login')
}}
          onMenuClick={() => setMobileSidebarOpen(true)}
          theme={theme}
          onToggleTheme={handleThemeToggle}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          searchResults={searchResults}
          searchLoading={
            searchQuery.trim().length >= 2 && searchLoading
          }
          onSelectSearchResult={handleSelectSearchResult}
          showBrand={!dashboardVisible}
        />

        {/* Public landing page */}
        {!dashboardVisible && (
          <Landing
            onExplore={handleExplore}
            onNavigate={handleNavigation}
            theme={theme}
          />
        )}

        {/* Authenticated dashboard */}
        {dashboardVisible && (
          <div
            className={`mx-auto min-h-[calc(100vh-76px)] w-full max-w-[1600px] px-4 py-5 transition-colors duration-200 sm:px-6 lg:px-8 ${
              isDark ? 'bg-[#080e1a]' : 'bg-[#f5f7fb]'
            }`}
          >
            {/* Dashboard header */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleHome}
                className={`group inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  isDark
                    ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                    : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <ArrowLeft
                  size={15}
                  className="transition group-hover:-translate-x-1"
                />

                Back to Homepage
              </button>

              {/* User information and logout */}
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-2 sm:flex">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      isDark ? 'bg-blue-500/15' : 'bg-blue-100'
                    }`}
                  >
                    <UserRound
                      size={15}
                      className="text-blue-500"
                    />
                  </div>

                  <span
                    className={`max-w-45 truncate text-xs font-medium ${
                      isDark
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                  >
                    {user?.email}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={logoutLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {logoutLoading ? (
                    <LoaderCircle
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <LogOut size={14} />
                  )}

                  {logoutLoading ? 'Logging out...' : 'Logout'}
                </button>
              </div>
            </div>

            {/* Dashboard pages */}
            {currentPage === 'Dashboard' && (
              <Dashboard theme={theme} />
            )}

            {currentPage === 'Teams' && (
              <Teams
                theme={theme}
                searchTarget={selectedSearchTarget}
              />
            )}

            {currentPage === 'Players' && (
              <Players
                theme={theme}
                searchTarget={selectedSearchTarget}
              />
            )}

            {currentPage === 'Auction Pool' && (
              <AuctionPool theme={theme} />
            )}

            {currentPage === 'Financial Analytics' && (
              <FinancialAnalytics theme={theme} />
            )}

            {currentPage === 'Auction Insights' && (
              <AuctionInsights theme={theme} />
            )}

            {currentPage === 'Team Intelligence' && (
              <TeamIntelligence theme={theme} />
            )}

            {currentPage === 'SWOT Analysis' && (
              <SWOTAnalysis theme={theme} />
            )}

            {currentPage === 'Make My Own Team' && (
              <MakeMyOwnTeam theme={theme} />
            )}

            {currentPage === 'Auction War Room' && (
              <AuctionWarRoom theme={theme} />
            )}

            {currentPage === 'Know About Players' && (
              <KnowAboutPlayers
                theme={theme}
                globalSearchQuery={scoutingSearchQuery}
                onGlobalSearchChange={setScoutingSearchQuery}
              />
            )}

            {currentPage === 'Auction Summary' && (
              <AuctionSummary />
            )}

            {currentPage === 'Make Your Playing 12' && (
              <MakeYourPlaying12 theme={theme} />
            )}
          </div>
        )}
      </main>
    </div>
  )
}