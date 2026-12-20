import {
  LayoutDashboard,
  Users,
  UserRound,
  Wallet,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  X,
  Gavel,
  Target,
  UsersRound,
  Swords,
  BookOpen,
  BarChart3,
  ShieldCheck,
} from 'lucide-react'

interface SidebarProps {
  activePage: string
  onNavigate: (page: string) => void
  onHomeClick: () => void
  collapsed: boolean
  onToggle: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  theme: 'dark' | 'light'
  overlay?: boolean
}

const navigationItems = [
  { name: 'Dashboard', icon: LayoutDashboard, description: 'Overview' },
  { name: 'Teams', icon: Users, description: 'Franchises' },
  { name: 'Players', icon: UserRound, description: 'Retained & released' },
  { name: 'Auction Pool', icon: Gavel, description: 'Registered players' },
  {
    name: 'Auction Summary',
    icon: BarChart3,
    description: 'Auction results & spending',
  },
  {
    name: 'Financial Analytics',
    icon: Wallet,
    description: 'Purse analysis',
  },
  {
    name: 'Auction Insights',
    icon: Lightbulb,
    description: 'Team strategy',
  },
  {
    name: 'Team Intelligence',
    icon: Target,
    description: 'Squad quality & targets',
  },
  {
    name: 'Make My Own Team',
    icon: UsersRound,
    description: 'Build your ideal squad',
  },
  {
    name: 'Make Your Playing 12',
    icon: ShieldCheck,
    description: 'Playing XI & Impact Player',
  },
  {
    name: 'Auction War Room',
    icon: Swords,
    description: 'Live auction simulator',
  },
  {
    name: 'Know About Players',
    icon: BookOpen,
    description: 'Player scouting profiles',
  },
]

export default function Sidebar({
  activePage,
  onNavigate,
  onHomeClick,
  collapsed,
  onToggle,
  mobileOpen,
  onCloseMobile,
  theme,
  overlay = false,
}: SidebarProps) {
  const isCollapsed = collapsed && !overlay
  const isDark = theme === 'dark'

  const handleNavigation = (page: string) => {
    onNavigate(page)
    onCloseMobile()
  }

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation backdrop"
          className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm ${
            overlay ? '' : 'lg:hidden'
          }`}
          onClick={onCloseMobile}
        />
      )}

      <aside
        id="main-sidebar-navigation"
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r transition-all duration-300 ${
          isDark
            ? 'border-slate-800 bg-[#0b1220] text-slate-100'
            : 'border-slate-200 bg-white text-slate-900 shadow-xl shadow-slate-200/50'
        } ${isCollapsed ? 'w-20' : 'w-64'} ${
          mobileOpen
            ? 'translate-x-0'
            : overlay
              ? '-translate-x-full'
              : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* HEADER */}
        <div
          className={`flex h-19 shrink-0 items-center justify-between border-b px-5 ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onHomeClick()
              onCloseMobile()
            }}
            aria-label="Go to CricketIntel homepage"
            title="Go to homepage"
            className="rounded-lg text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {isCollapsed ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-lg font-black text-white shadow-lg shadow-blue-600/20">
                C
              </span>
            ) : (
              <span className="flex flex-col items-start whitespace-nowrap">
                <span className="text-xl font-black tracking-tight">
                  <span className="text-[#22a7ee]">Cricket</span>
                  <span className={isDark ? 'text-white' : 'text-slate-900'}>
                    Intel
                  </span>
                </span>
                <span className="mt-0.5 text-[10px] font-semibold tracking-[1.5px] text-[#2299ee]">
                  AUCTION INTELLIGENCE
                </span>
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className={`rounded-lg p-2 transition ${
              overlay ? '' : 'lg:hidden'
            } ${
              isDark
                ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <X size={19} />
          </button>
        </div>

        {/* SEASON INFORMATION */}
        {!isCollapsed && (
          <div className="px-5 pb-2 pt-7">
            <div
              className={`rounded-xl border px-4 py-3 ${
                isDark
                  ? 'border-blue-500/20 bg-blue-500/10'
                  : 'border-blue-200 bg-blue-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-[1.5px] text-blue-500">
                  CURRENT SEASON
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              </div>

              <h3
                className={`mt-1.5 text-lg font-bold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                IPL 2027
              </h3>

              <p
                className={`mt-0.5 text-[11px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Auction Analysis
              </p>
            </div>
          </div>
        )}

        {/* NAVIGATION */}
        <nav
          aria-label="Main menu"
          className="flex-1 space-y-2 overflow-y-auto px-3 py-6"
        >
          {!isCollapsed && (
            <p
              className={`mb-4 px-3 text-[10px] font-bold tracking-[1.8px] ${
                isDark ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              MAIN MENU
            </p>
          )}

          {navigationItems.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.name

            return (
              <button
                type="button"
                key={item.name}
                onClick={() => handleNavigation(item.name)}
                title={isCollapsed ? item.name : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/15'
                    : isDark
                      ? 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                } ${isCollapsed ? 'justify-center' : ''}`}
              >
                <Icon
                  size={19}
                  strokeWidth={isActive ? 2.3 : 1.8}
                  className="shrink-0"
                />

                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold">
                      {item.name}
                    </p>

                    <p
                      className={`mt-0.5 text-[10px] ${
                        isActive
                          ? 'text-blue-100'
                          : isDark
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                )}

                {!isCollapsed && isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </button>
            )
          })}
        </nav>

        {/* FOOTER */}
        <div
          className={`shrink-0 border-t p-3 ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <div
            className={`mb-3 flex items-center gap-3 rounded-xl p-3 ${
              isDark ? 'bg-slate-800/50' : 'bg-slate-100'
            } ${isCollapsed ? 'justify-center' : ''}`}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />

            {!isCollapsed && (
              <p
                className={`text-xs font-semibold ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                IPL 2027 Edition
              </p>
            )}
          </div>

          {!overlay && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={
                isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
              }
              className={`hidden w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-medium transition lg:flex ${
                isDark
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {isCollapsed ? (
                <ChevronRight size={17} />
              ) : (
                <>
                  <ChevronLeft size={17} />
                  Collapse Sidebar
                </>
              )}
            </button>
          )}
        </div>
      </aside>
    </>
  )
}