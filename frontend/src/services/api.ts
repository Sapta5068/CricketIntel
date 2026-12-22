import axios from 'axios'

// ==========================================
// API CONFIGURATION
// ==========================================
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// ==========================================
// API RESPONSE TYPES
// ==========================================
export interface Team {
  team_short: string
  team_name: string
  retained_count?: number
  released_count?: number
  financials?: TeamFinancials
}

export interface TeamFinancials {
  total_money_spent: number
  retention_deduction: number
  salary_cap_available: number
  total_budget: number
}

export interface Player {
  team: string
  player_name: string
  status: string
  salary: number | null
  player_type?: string
}

export interface PlayerSummary {
  total_retained: number
  total_released: number
  total_players: number
  status_distribution?: Record<string, number>
}

export interface AuctionPlayer {
  list_sr_no: number | null
  set_no: string | null
  auction_set: string | null
  player_name: string
  country: string | null
  age: number | null
  specialism: string | null
  batting_style: string | null
  bowling_style: string | null
  test_caps: number | null
  odi_caps: number | null
  t20_caps: number | null
  ipl_matches: number | null
  ipl_2026_team: string | null
  ipl_2026_matches: number | null
  player_category: string | null

  // Auction pricing
  reserve_price_lakh: number | null
  reserve_price_crore: number | null
  base_price_lakh?: number | null
  final_price_lakh?: number | null

  // Auction results
  auction_status?: string | null
  sold_to?: string | null
}

export interface AuctionPlayerResponse {
  season: number
  player_type: string
  total_players: number
  price_unit: string
  price_note?: string
  filters?: {
    search: string | null
    country: string | null
    specialism: string | null
    category: string | null
    min_price: number | null
    max_price: number | null
  }
  players: AuctionPlayer[]
}

export interface AuctionSummary {
  season: number
  total_auction_players: number
  country_distribution: Record<string, number>
  specialism_distribution: Record<string, number>
  category_distribution: Record<string, number>
  reserve_price_unit: string
}

export interface DashboardOverview {
  [key: string]: unknown
}

// ==========================================
// SWOT ANALYSIS TYPES
// ==========================================

export interface SWOTRoles {
  Batter: number
  'Wicket-Keeper': number
  'All-Rounder': number
  Bowler: number
  Other: number
}

export interface SWOTSquadComposition {
  total_players: number
  overseas_players: number
  indian_players: number

  roles: SWOTRoles

  remaining_squad_slots: number
  remaining_overseas_slots: number

  squad_limit_exceeded: boolean
  overseas_limit_exceeded: boolean

  balance_score: number
  balance_rating: string
}

export interface SWOTAcquisition {
  player_name: string
  role: string
  overseas: boolean
}

export interface SWOTCategories {
  strengths: string[]
  weaknesses: string[]
  opportunities: string[]
  threats: string[]
}

export interface SWOTTeam {
  team: string

  before_auction: SWOTSquadComposition
  after_auction: SWOTSquadComposition

  auction_purchases: number
  balance_improvement: number

  swot: SWOTCategories

  acquisitions: SWOTAcquisition[]
}

export interface SWOTRanking {
  rank: number
  team: string
  balance_score: number
  balance_rating: string
  improvement: number
}

export interface SWOTImprovement {
  team: string
  improvement: number
}

export interface SWOTOverview {
  total_teams: number
  total_players_before: number
  total_auction_purchases: number
  total_players_after: number
}

export interface SWOTMethodology {
  before_auction: string
  after_auction: string
  excluded_players: string[]
  max_squad_size: number
  max_overseas_players: number
  role_targets: Record<string, number>
  rating_note: string
}

export interface SWOTAnalysisResponse {
  season: number
  methodology: SWOTMethodology
  overview: SWOTOverview
  rankings: SWOTRanking[]
  biggest_improvements: SWOTImprovement[]
  teams: SWOTTeam[]
}

// ==========================================
// TEAM APIs
// ==========================================
export const teamAPI = {
  getAll: async () =>
    (await api.get('/api/teams/')).data,

  getById: async (teamShort: string) =>
    (await api.get(`/api/teams/${teamShort}`)).data,

  getFinancials: async (teamShort: string) =>
    (await api.get(`/api/teams/${teamShort}/financials`)).data,
}

// ==========================================
// PLAYER APIs
// ==========================================
export const playerAPI = {
  getRetained: async (params?: {
    team?: string
    status?: string
    search?: string
  }) =>
    (await api.get('/api/players/retained', { params })).data,

  getReleased: async (params?: {
    team?: string
    status?: string
    search?: string
  }) =>
    (await api.get('/api/players/released', { params })).data,

  getTraded: async (params?: {
    team?: string
    status?: string
    search?: string
  }) =>
    (await api.get('/api/players/traded', { params })).data,

  getTeamPlayers: async (teamShort: string) =>
    (await api.get(`/api/players/team/${teamShort}`)).data,

  search: async (query: string, playerType = 'all') =>
    (
      await api.get('/api/players/search', {
        params: {
          q: query,
          player_type: playerType,
        },
      })
    ).data,

  getSummary: async () =>
    (await api.get('/api/players/summary')).data,

  getAuctionPlayers: async (params?: {
    search?: string
    country?: string
    specialism?: string
    category?: string
    min_price?: number
    max_price?: number
  }): Promise<AuctionPlayerResponse> =>
    (
      await api.get<AuctionPlayerResponse>(
        '/api/players/auction',
        { params },
      )
    ).data,

  getAuctionSummary: async (): Promise<AuctionSummary> =>
    (
      await api.get<AuctionSummary>(
        '/api/players/auction/summary',
      )
    ).data,
}

// ==========================================
// ANALYTICS APIs
// ==========================================
export const analyticsAPI = {
  getOverview: async () =>
    (await api.get('/api/analytics/overview')).data,

  getTeamDistribution: async () =>
    (await api.get('/api/analytics/team-distribution')).data,

  getFinancialComparison: async () =>
    (await api.get('/api/analytics/financial-comparison')).data,

  getTeamFinancials: async (teamShort: string) =>
    (await api.get(`/api/analytics/financials/${teamShort}`)).data,

  getSquadSlots: async (teamShort: string) =>
    (await api.get(`/api/analytics/squad-slots/${teamShort}`)).data,

  // SWOT Analysis
  getSwotAnalysis: async (): Promise<SWOTAnalysisResponse> =>
    (
      await api.get<SWOTAnalysisResponse>(
        '/api/analytics/swot',
      )
    ).data,
}

// ==========================================
// PUBLIC AUCTION ROOM APIs
// ==========================================
export interface AuctionRoomCreateJoinResponse {
  message: string
  room_code: string
  participant_id: string
  participant_token: string
  is_host: boolean
  state: unknown
}

export const auctionRoomAPI = {
  createRoom: async (
    display_name: string,
  ): Promise<AuctionRoomCreateJoinResponse> =>
    (
      await api.post('/api/auction-rooms/create', {
        display_name,
      })
    ).data,

  joinRoom: async (
    roomCode: string,
    display_name: string,
  ): Promise<AuctionRoomCreateJoinResponse> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/join`,
        { display_name },
      )
    ).data,

  getRoom: async (roomCode: string): Promise<unknown> =>
    (
      await api.get<unknown>(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}`,
      )
    ).data,

  selectTeam: async (
    roomCode: string,
    participant_token: string,
    team: string,
  ): Promise<unknown> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/select-team`,
        { participant_token, team },
      )
    ).data,

  start: async (
    roomCode: string,
    participant_token: string,
  ): Promise<unknown> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/start`,
        { participant_token },
      )
    ).data,

  bid: async (
    roomCode: string,
    participant_token: string,
  ): Promise<unknown> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/bid`,
        { participant_token },
      )
    ).data,

  pause: async (
    roomCode: string,
    participant_token: string,
  ): Promise<unknown> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/pause`,
        { participant_token },
      )
    ).data,

  resume: async (
    roomCode: string,
    participant_token: string,
  ): Promise<unknown> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/resume`,
        { participant_token },
      )
    ).data,

  saveLineup: async (
    roomCode: string,
    participant_token: string,
    playing_xi: string[],
    impact_players: string[],
  ): Promise<unknown> =>
    (
      await api.post(
        `/api/auction-rooms/${encodeURIComponent(roomCode)}/lineup`,
        {
          participant_token,
          playing_xi,
          impact_players,
        },
      )
    ).data,
}

// ==========================================
// API HEALTH CHECK
// ==========================================
export const checkAPIHealth = async () => {
  try {
    return (await api.get('/api/health')).data
  } catch (error) {
    console.error('Backend connection failed:', error)
    throw error
  }
}