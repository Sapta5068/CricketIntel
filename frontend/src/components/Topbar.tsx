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
  CheckCheck,
  Trash2,
  Info,
  Sparkles,
  Clock,
  LogIn,
  LogOut,
  Activity,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'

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
  onLoginClick: () => void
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

interface NotificationItem {
  id: string
  title: string
  message: string
  createdAt: string
  read: boolean
  type: 'welcome' | 'update' | 'info'
}

// ==================================================
// NOTIFICATION CONFIGURATION
// ==================================================

const NOTIFICATIONS_STORAGE_KEY = 'cricketintel_notifications_v1'
const WELCOME_STORAGE_KEY = 'cricketintel_welcome_shown_v1'
const VERSION_STORAGE_KEY = 'cricketintel_seen_app_version_v1'

const APP_UPDATE_VERSION = '1.0.0'

// ==================================================
// NOTIFICATION STORAGE
// ==================================================

function getInitialNotifications(): NotificationItem[] {
  if (typeof window === 'undefined') return []

  try {
    const stored = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)

    let notifications: NotificationItem[] = []

    if (stored) {
      const parsed = JSON.parse(stored)

      if (Array.isArray(parsed)) {
        notifications = parsed
      }
    }

    const welcomeShown = localStorage.getItem(WELCOME_STORAGE_KEY)

    if (!welcomeShown) {
      const welcomeNotification: NotificationItem = {
        id: 'welcome-' + Date.now(),
        title: 'Welcome to CricketIntel! 🏏',
        message:
          'Welcome to CricketIntel, where Cricket meets data. Explore IPL statistics, player insights, team intelligence and auction analytics. Enjoy your experience!',
        createdAt: new Date().toISOString(),
        read: false,
        type: 'welcome',
      }

      notifications = [welcomeNotification, ...notifications]

      localStorage.setItem(WELCOME_STORAGE_KEY, 'true')
    }

    const previousVersion = localStorage.getItem(VERSION_STORAGE_KEY)

    if (previousVersion && previousVersion !== APP_UPDATE_VERSION) {
      const updateNotification: NotificationItem = {
        id: 'update-' + Date.now(),
        title: 'CricketIntel has been updated!',
        message:
          'We have released improvements and updates to CricketIntel. Explore the latest experience!',
        createdAt: new Date().toISOString(),
        read: false,
        type: 'update',
      }

      notifications = [updateNotification, ...notifications]
    }

    localStorage.setItem(VERSION_STORAGE_KEY, APP_UPDATE_VERSION)

    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(notifications),
    )

    return notifications
  } catch (error) {
    console.error('Unable to load notifications:', error)
    return []
  }
}

function formatNotificationDate(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ==================================================
// TOPBAR COMPONENT
// ==================================================

export default function Topbar({
  onMenuClick,
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
  searchResults,
  searchLoading,
  onSelectSearchResult,
  onLoginClick,
  showBrand = false,
}: TopbarProps) {
  const isDark = theme === 'dark'

  // AUTHENTICATION

  const { user, signOut } = useAuth()

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'User'

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  // UI STATES

  const [isSearchFocused, setIsSearchFocused] = useState(false)

  const [isNotificationOpen, setIsNotificationOpen] = useState(false)

  const [notifications, setNotifications] = useState<NotificationItem[]>(
    getInitialNotifications,
  )

  const searchContainerRef = useRef<HTMLDivElement>(null)
  const notificationContainerRef = useRef<HTMLDivElement>(null)

  const showResults =
    isSearchFocused && searchQuery.trim().length >= 2

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length

  // ==================================================
  // SAVE NOTIFICATIONS
  // ==================================================

  useEffect(() => {
    try {
      localStorage.setItem(
        NOTIFICATIONS_STORAGE_KEY,
        JSON.stringify(notifications),
      )
    } catch (error) {
      console.error('Unable to save notifications:', error)
    }
  }, [notifications])

  // ==================================================
  // CLOSE DROPDOWNS ON OUTSIDE CLICK
  // ==================================================

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node

      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target)
      ) {
        setIsSearchFocused(false)
      }

      if (
        notificationContainerRef.current &&
        !notificationContainerRef.current.contains(target)
      ) {
        setIsNotificationOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  // ==================================================
  // NOTIFICATION ACTIONS
  // ==================================================

  const markNotificationAsRead = (id: string) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification,
      ),
    )
  }

  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      })),
    )
  }

  const clearAllNotifications = () => {
    setNotifications([])
  }

  // ==================================================
  // NOTIFICATION ICON
  // ==================================================

  const notificationIcon = (type: NotificationItem['type']) => {
    if (type === 'welcome') {
      return <Sparkles size={17} />
    }

    if (type === 'update') {
      return <Bell size={17} />
    }

    return <Info size={17} />
  }

  // ==================================================
  // SEARCH RESULT ICON
  // ==================================================

  const resultIcon = (category: GlobalSearchResult['category']) => {
    if (category === 'Team') return <Users size={16} />

    if (category === 'Player') return <UserRound size={16} />

    return <LayoutDashboard size={16} />
  }

  // ==================================================
  // UI
  // ==================================================

  return (
    <header
      className={`sticky top-0 z-30 flex h-19 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl transition-colors duration-200 sm:px-5 md:px-8 ${
        isDark
          ? 'border-slate-800 bg-[#0b1220]/95'
          : 'border-slate-200 bg-white/95'
      }`}
    >
      {/* LEFT SECTION */}

      <div className="flex min-w-0 shrink items-center gap-3">
        {/* MENU BUTTON */}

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
            <span className="hidden text-xs font-semibold sm:inline">
              Menu
            </span>
          )}
        </button>

        {/* CRICKETINTEL BRANDING */}

        {showBrand && (
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-cyan-400 text-white shadow-lg shadow-blue-500/20 sm:h-12 sm:w-12">
              <Activity size={24} />
            </div>

            <div className="hidden min-w-0 flex-col items-start sm:flex">
              <span className="text-xl font-black tracking-tight">
                <span className="text-[#22a7ee]">Cricket</span>

                <span className={isDark ? 'text-white' : 'text-slate-900'}>
                  Intel
                </span>
              </span>

              <span className="mt-0.5 text-[10px] font-semibold tracking-[1.5px] text-[#2299ee]">
                AUCTION INTELLIGENCE
              </span>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SECTION */}

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 md:gap-3">
        {/* GLOBAL SEARCH */}

        <div ref={searchContainerRef} className="relative">
          <div
            className={`flex h-10 w-[min(34vw,180px)] items-center gap-2 rounded-xl border px-2.5 transition focus-within:border-blue-500 sm:w-56 sm:px-3 lg:w-72 ${
              isDark
                ? 'border-slate-700 bg-slate-900/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Search
              size={17}
              className={isDark ? 'shrink-0 text-slate-500' : 'shrink-0 text-slate-400'}
            />

            <input
              type="search"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setIsSearchFocused(false)
                }

                if (event.key === 'Enter' && searchResults[0]) {
                  onSelectSearchResult(searchResults[0])
                  setIsSearchFocused(false)
                }
              }}
              placeholder="Search teams, players, pages..."
              aria-label="Search all teams, players and pages"
              aria-expanded={showResults}
              className={`w-full min-w-0 bg-transparent text-xs outline-none ${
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

          {/* SEARCH RESULTS */}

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

        {/* USER PROFILE / LOGIN BUTTON */}

        {user ? (
          <div
            className={`flex h-10 items-center gap-1.5 rounded-xl border px-1.5 sm:gap-2 sm:px-3 ${
              isDark
                ? 'border-slate-700 bg-slate-900/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
              <UserRound size={15} />
            </div>

            <div className="hidden min-w-0 sm:block">
              <p
                className={`max-w-32 truncate text-xs font-semibold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {displayName}
              </p>

              <p
                className={`max-w-32 truncate text-[9px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {user.email}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className={`ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                isDark
                  ? 'text-slate-400 hover:bg-red-500/10 hover:text-red-400'
                  : 'text-slate-500 hover:bg-red-50 hover:text-red-500'
              }`}
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          showBrand && (
            <button
              type="button"
              onClick={onLoginClick}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-500 active:scale-95 sm:px-4"
              aria-label="Login to CricketIntel"
              title="Login to CricketIntel"
            >
              <LogIn size={16} />
              <span className="hidden sm:inline">Login</span>
            </button>
          )
        )}

        {/* THEME TOGGLE */}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
            isDark
              ? 'border-slate-700 bg-slate-900 text-yellow-400 hover:bg-slate-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* NOTIFICATION CENTER */}

        <div ref={notificationContainerRef} className="relative">
          <button
            type="button"
            onClick={() => setIsNotificationOpen((previous) => !previous)}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={isNotificationOpen}
            aria-controls="cricketintel-notification-panel"
            title="Notifications"
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
              isNotificationOpen
                ? 'border-blue-500 bg-blue-500/10 text-blue-500'
                : isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bell size={18} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border-2 border-[#0b1220] bg-red-500 px-1 text-[9px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* NOTIFICATION DROPDOWN */}

          {isNotificationOpen && (
            <div
              id="cricketintel-notification-panel"
              className={`absolute right-0 top-12 z-60 w-[min(92vw,390px)] overflow-hidden rounded-2xl border shadow-2xl ${
                isDark
                  ? 'border-slate-700 bg-[#101a2b]'
                  : 'border-slate-200 bg-white'
              }`}
            >
              {/* HEADER */}

              <div
                className={`flex items-center justify-between border-b px-4 py-4 ${
                  isDark ? 'border-slate-700' : 'border-slate-100'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3
                      className={`text-sm font-bold ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      Notifications
                    </h3>

                    {unreadCount > 0 && (
                      <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-500">
                        {unreadCount} new
                      </span>
                    )}
                  </div>

                  <p
                    className={`mt-1 text-[10px] ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    Your CricketIntel updates
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsNotificationOpen(false)}
                  aria-label="Close notifications"
                  className={`rounded-lg p-1.5 ${
                    isDark
                      ? 'text-slate-400 hover:bg-slate-800'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <X size={17} />
                </button>
              </div>

              {/* ACTIONS */}

              {notifications.length > 0 && (
                <div
                  className={`flex items-center justify-between border-b px-4 py-2 ${
                    isDark ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                    className={`flex items-center gap-1.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      isDark
                        ? 'text-blue-400 hover:text-blue-300'
                        : 'text-blue-600 hover:text-blue-700'
                    }`}
                  >
                    <CheckCheck size={13} />
                    Mark all as read
                  </button>

                  <button
                    type="button"
                    onClick={clearAllNotifications}
                    className={`flex items-center gap-1.5 text-[10px] font-semibold transition ${
                      isDark
                        ? 'text-red-400 hover:text-red-300'
                        : 'text-red-500 hover:text-red-600'
                    }`}
                  >
                    <Trash2 size={13} />
                    Clear all
                  </button>
                </div>
              )}

              {/* NOTIFICATION LIST */}

              <div className="max-h-[min(65vh,420px)] overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <button
                      type="button"
                      key={notification.id}
                      onClick={() =>
                        markNotificationAsRead(notification.id)
                      }
                      className={`flex w-full gap-3 border-b px-4 py-4 text-left transition last:border-b-0 ${
                        isDark
                          ? `border-slate-800 hover:bg-slate-800/70 ${
                              !notification.read ? 'bg-blue-500/6' : ''
                            }`
                          : `border-slate-100 hover:bg-slate-50 ${
                              !notification.read ? 'bg-blue-50/60' : ''
                            }`
                      }`}
                    >
                      {/* ICON */}

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          notification.type === 'welcome'
                            ? 'bg-purple-500/15 text-purple-500'
                            : notification.type === 'update'
                              ? 'bg-blue-500/15 text-blue-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                        }`}
                      >
                        {notificationIcon(notification.type)}
                      </span>

                      {/* CONTENT */}

                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              isDark ? 'text-slate-100' : 'text-slate-900'
                            }`}
                          >
                            {notification.title}
                          </span>

                          {!notification.read && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                          )}
                        </span>

                        <span
                          className={`mt-1.5 block text-[11px] leading-relaxed ${
                            isDark ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {notification.message}
                        </span>

                        <span
                          className={`mt-2 flex items-center gap-1 text-[9px] ${
                            isDark ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          <Clock size={11} />

                          {formatNotificationDate(notification.createdAt)}

                          {notification.read && (
                            <span className="ml-1 text-emerald-500">
                              • Read
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="px-5 py-12 text-center">
                    <span
                      className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
                        isDark
                          ? 'bg-slate-800 text-slate-500'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <Bell size={21} />
                    </span>

                    <p
                      className={`mt-3 text-sm font-semibold ${
                        isDark ? 'text-slate-200' : 'text-slate-700'
                      }`}
                    >
                      You're all caught up!
                    </p>

                    <p
                      className={`mt-1 text-[11px] ${
                        isDark ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      New CricketIntel notifications will appear here.
                    </p>
                  </div>
                )}
              </div>

              {/* FOOTER */}

              <div
                className={`border-t px-4 py-3 text-center ${
                  isDark ? 'border-slate-700' : 'border-slate-100'
                }`}
              >
                <p
                  className={`text-[9px] font-semibold tracking-wide ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  CRICKETINTEL • IPL 2027
                </p>
              </div>
            </div>
          )}
        </div>

        {/* IPL 2027 INDICATOR */}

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