import { useMemo, useState } from 'react'
import type React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Crown,
  Lightbulb,
  LoaderCircle,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'

import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

import { analyticsAPI } from '../services/api'

// ============================================================
// TYPES
// ============================================================

type Theme = 'dark' | 'light'
type UnknownRecord = Record<string, unknown>

interface Player {
  player_name: string
  team: string
  previous_team?: string | null
  role: string
  country: string
  status: string
  is_overseas: boolean
  source: string

  price?: number | null
  auction_price?: number | null
  final_price?: number | null
  final_price_lakh?: number | null
  sold_price?: number | null
  sold_price_lakh?: number | null
  price_lakh?: number | null

  price_cr?: number | null
  auction_price_cr?: number | null
  final_price_cr?: number | null

  ipl_matches?: number | null
  ipl_matches_played?: number | null
  total_ipl_matches?: number | null
  matches_played?: number | null

  ipl_seasons?: number | null
  ipl_seasons_played?: number | null
  seasons_played?: number | null

  international_matches?: number | null
  international_matches_played?: number | null
  intl_matches?: number | null
  intl_matches_played?: number | null
}

interface Composition {
  total_players: number
  overseas_players: number
  indian_players: number
  roles: Record<string, number>
  remaining_squad_slots: number
  remaining_overseas_slots: number
  squad_limit_exceeded: boolean
  overseas_limit_exceeded: boolean
}

interface DepartmentRating {
  department: string
  players: number
  target: number
  score: number
  status: string
  role_coverage?: number
  average_ipl_matches?: number | null
  players_with_experience?: number
  players_without_experience?: number
  experience_coverage?: number
  experience_status?: string
}

interface RoleChange {
  role: string
  before: number
  after: number
  change: number
  target: number
  before_shortage: number
  after_shortage: number
}

interface AcquisitionImpact extends Player {
  contribution: string
  addresses_gap: boolean
  before_role_count: number
  after_role_count: number
}

interface SWOTCategories {
  strengths: string[]
  weaknesses: string[]
  opportunities: string[]
  threats: string[]
}

interface ManualAuctionPurchase {
  player_name: string
  role: string
  base_price: string
  sold_price: string
  country?: string
}

interface ManualDepartmentAssessment {
  strongest_department: string
  key_strength_players: string[]
  weakest_department: string
  key_vulnerability: string
}

interface RoleByRoleLeader {
  title: string
  teams: string[]
  description: string
}

interface PlayerSummary {
  total_players: number
  indian_players: number
  overseas_players: number
  roles: Record<string, number>
}

interface TeamReport {
  executive_summary: {
    team: string
    before_balance_score: number
    after_balance_score: number
    balance_improvement: number
    before_rating: string
    after_rating: string
    total_purchases: number
    strongest_department: string
    weakest_department: string
    strongest_department_average_ipl_matches?: number | null
    weakest_department_average_ipl_matches?: number | null
    departments_improved: string[]
    remaining_role_gaps: number
  }

  before_auction_assessment: {
    players: Player[]
    player_summary: PlayerSummary
    department_ratings: DepartmentRating[]
    strengths: string[]
    weaknesses: string[]
  }

  auction_assessment: {
    total_purchases: number
    players: Player[]
    acquisition_impact: AcquisitionImpact[]
    gaps_addressed: AcquisitionImpact[]
  }

  after_auction_assessment: {
    players: Player[]
    player_summary: PlayerSummary
    department_ratings: DepartmentRating[]
    strengths: string[]
    weaknesses: string[]
    remaining_gaps: RoleChange[]
  }

  role_changes: RoleChange[]

  visualizations: {
    role_comparison: {
      role: string
      before: number
      after: number
      target: number
    }[]

    department_comparison: {
      department: string
      before: number
      after: number
    }[]

    nationality_comparison: {
      before: {
        indian: number
        overseas: number
      }
      after: {
        indian: number
        overseas: number
      }
    }

    balance_comparison: {
      before: number
      after: number
    }
  }
}

interface SWOTTeam {
  team: string

  before_auction: {
    composition: Composition
    balance_score: number
    balance_rating: string
    players: Player[]
  }

  after_auction: {
    composition: Composition
    balance_score: number
    balance_rating: string
    players: Player[]
  }

  auction_purchases: Player[]

  auction_buy_count: number

  manual_auction_purchases: ManualAuctionPurchase[]

  manual_department_assessment: ManualDepartmentAssessment

  balance_improvement: number

  swot: SWOTCategories

  acquisitions: {
    player_name: string
    role: string
    overseas: boolean
  }[]

  report: TeamReport
}

interface Ranking {
  team: string
  balance_score: number
  balance_rating: string
  balance_improvement: number
  total_players: number
  indian_players: number
  overseas_players: number
  rank: number
}

interface SWOTAnalysisResponse {
  season: number

  overview: {
    total_teams: number
    total_players_before_auction: number
    total_auction_purchases: number
    total_players_after_auction: number
    average_balance_before: number
    average_balance_after: number
    average_balance_improvement: number
    best_balanced_team: string
    most_improved_team: string
  }

  rankings: Ranking[]
  biggest_improvements: Ranking[]
  teams: SWOTTeam[]

  role_by_role_leaders: RoleByRoleLeader[]

  methodology: {
    before_auction: string
    after_auction: string
    excluded_players: string
    max_squad_size: number
    max_overseas_players: number
    role_targets: Record<string, number>
    rating_note: string
    overseas_reference: string
    data_limitations: string
  }
}

// ============================================================
// CONSTANTS
// ============================================================

const TEAM_ORDER = [
  'CSK',
  'DC',
  'GT',
  'KKR',
  'LSG',
  'MI',
  'PBKS',
  'RR',
  'RCB',
  'SRH',
]

const TEAM_COLORS: Record<string, string> = {
  CSK: '#F9CD05',
  DC: '#2563EB',
  GT: '#AAB7CF',
  KKR: '#A78BFA',
  LSG: '#38BDF8',
  MI: '#3B82F6',
  PBKS: '#EF4444',
  RR: '#EC4899',
  RCB: '#EF4444',
  SRH: '#F97316',
}

// Verified IPL 2027 squad figures supplied for the Before/After Auction
// summary cards. Player lists and role analysis continue to use API records.
const VERIFIED_SQUAD_COUNTS: Record<string, { before: { total: number; overseas: number }; after: { total: number; overseas: number } }> = {
  CSK: { before: { total: 18, overseas: 5 }, after: { total: 25, overseas: 6 } },
  DC: { before: { total: 16, overseas: 4 }, after: { total: 25, overseas: 7 } },
  GT: { before: { total: 22, overseas: 6 }, after: { total: 25, overseas: 7 } },
  KKR: { before: { total: 17, overseas: 5 }, after: { total: 25, overseas: 8 } },
  LSG: { before: { total: 17, overseas: 4 }, after: { total: 25, overseas: 6 } },
  MI: { before: { total: 16, overseas: 6 }, after: { total: 24, overseas: 7 } },
  PBKS: { before: { total: 18, overseas: 5 }, after: { total: 25, overseas: 8 } },
  RR: { before: { total: 19, overseas: 5 }, after: { total: 25, overseas: 8 } },
  RCB: { before: { total: 20, overseas: 7 }, after: { total: 25, overseas: 8 } },
  SRH: { before: { total: 18, overseas: 5 }, after: { total: 25, overseas: 8 } },
}

const getVerifiedSquadCounts = (team: string) =>
  VERIFIED_SQUAD_COUNTS[team] ?? VERIFIED_SQUAD_COUNTS.CSK

// These 20 auction acquisitions were identified as overseas players.
// The explicit list is used to override missing or incorrect nationality
// values returned by the backend for these specific auction purchases.
const OVERSEAS_AUCTION_PLAYERS = new Set([
  'matheesha pathirana',
  'sonny baker',
  'nahid rana',
  'ben stokes',
  'dan lawrence',
  'james coles',
  'paul walter',
  'trent boult',
  'mahli beardman',
  'shai hope',
  'anrich nortje',
  'nathan smith',
  'rachin ravindra',
  'shimron hetmyer',
  'spencer johnson',
  'tom curran',
  'richard gleeson',
  'dushmantha chameera',
  'nikhil chaudhary',
  'shamar joseph',
  'jj basson',
])

const isKnownOverseasAuctionPlayer = (name: unknown) =>
  OVERSEAS_AUCTION_PLAYERS.has(String(name ?? '').trim().toLowerCase())

const MANUAL_AUCTION_PURCHASES: Record<string, ManualAuctionPurchase[]> = {
  CSK: [
    { player_name: 'Samant Jakhar', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹5.20 Cr' },
    { player_name: 'Avesh Khan', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹3.20 Cr' },
    { player_name: 'Tushar Deshpande', role: 'Bowler', base_price: '₹1 Cr', sold_price: '₹3.20 Cr' },
    { player_name: 'Nathan Smith', role: 'All-rounder', base_price: '₹1 Cr', sold_price: '₹2 Cr' },
    { player_name: 'Nitish Rana', role: 'Batter', base_price: '₹50 L', sold_price: '₹50 L' },
    { player_name: 'Prashant Veer', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Daksh Kamra', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  DC: [
    { player_name: 'Sonny Baker', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹24 Cr' },
    { player_name: 'Paul Walter', role: 'Batter', base_price: '₹50 L', sold_price: '₹5.20 Cr' },
    { player_name: 'Mahli Beardman', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹4.40 Cr' },
    { player_name: 'Jaydev Unadkat', role: 'Bowler', base_price: '₹1 Cr', sold_price: '₹1 Cr' },
    { player_name: 'Sukhdeep Singh Bajwa', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹1 Cr' },
    { player_name: 'Ashwin Hebbar', role: 'Batter', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Sahil Parakh', role: 'Batter', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Vivek Shelar', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Aryaman Singh', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  GT: [
    { player_name: 'Anrich Nortje', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹3.20 Cr' },
    { player_name: 'Md. Kounain Qureshi', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Yash Rathod', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  KKR: [
    { player_name: 'Ben Stokes', role: 'All-rounder', base_price: '₹2 Cr', sold_price: '₹14 Cr' },
    { player_name: 'Dan Lawrence', role: 'All-rounder', base_price: '₹2 Cr', sold_price: '₹9 Cr' },
    { player_name: 'Nehal Wadhera', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹6 Cr' },
    { player_name: 'Shamar Joseph', role: 'Bowler', base_price: '₹75 L', sold_price: '₹75 L' },
    { player_name: 'Rahul Tripathi', role: 'Wicketkeeper', base_price: '₹75 L', sold_price: '₹75 L' },
    { player_name: 'Onkar Tarmale', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Yudhvir Singh', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Sairaj Patil', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  LSG: [
    { player_name: 'Siddharth Joon', role: 'Wicketkeeper', base_price: '₹30 L', sold_price: '₹19.75 Cr' },
    { player_name: 'Uday Saharan', role: 'Batter', base_price: '₹30 L', sold_price: '₹6.40 Cr' },
    { player_name: 'Deepak Chahar', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹4 Cr' },
    { player_name: 'Spencer Johnson', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹2 Cr' },
    { player_name: 'Dushmantha Chameera', role: 'Bowler', base_price: '₹1 Cr', sold_price: '₹1 Cr' },
    { player_name: 'Raj Limbani', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Rohan Rana', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Emanjot Singh Chahal', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  MI: [
    { player_name: 'Matheesha Pathirana', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹28 Cr' },
    { player_name: 'Jhathavedh Subramanyan', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Navpreet Singh', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Rahul Kumar', role: 'Batter', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'SDNV Prasad', role: 'Wicketkeeper', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Divyansh Joshi', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Krish Bhagat', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Kartik Yadav', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  PBKS: [
    { player_name: 'Trent Boult', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹5.20 Cr' },
    { player_name: 'Akash Deep', role: 'Bowler', base_price: '₹1 Cr', sold_price: '₹3.20 Cr' },
    { player_name: 'Richard Gleeson', role: 'Bowler', base_price: '₹1.50 Cr', sold_price: '₹1.50 Cr' },
    { player_name: 'Nikhil Chaudhary', role: 'All-rounder', base_price: '₹1 Cr', sold_price: '₹1 Cr' },
    { player_name: 'Tejasvi Dahiya', role: 'Wicketkeeper', base_price: '₹30 L', sold_price: '₹80 L' },
    { player_name: 'Kartik Chadha', role: 'Bowler', base_price: '₹30 L', sold_price: '₹65 L' },
    { player_name: 'Aman Khan', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  RR: [
    { player_name: 'Nahid Rana', role: 'Bowler', base_price: '₹2 Cr', sold_price: '₹15 Cr' },
    { player_name: 'James Coles', role: 'All-rounder', base_price: '₹75 L', sold_price: '₹7.20 Cr' },
    { player_name: 'Vikalp Tiwari', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹2.60 Cr' },
    { player_name: 'Pukhraj Mann', role: 'Batter', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Kodimela Himateja', role: 'Batter', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'JJ Basson', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  RCB: [
    { player_name: 'Tom Curran', role: 'All-rounder', base_price: '₹2 Cr', sold_price: '₹2 Cr' },
    { player_name: 'Shahrukh Khan', role: 'Batter', base_price: '₹1 Cr', sold_price: '₹1.60 Cr' },
    { player_name: 'Manvanth Kumar', role: 'All-rounder', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Pratyush Kumar', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
    { player_name: 'Badal Rawat', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
  SRH: [
    { player_name: 'Bailapudi Yeswanth', role: 'Bowler', base_price: '₹30 L', sold_price: '₹15.25 Cr' },
    { player_name: 'Shai Hope', role: 'Wicketkeeper', base_price: '₹2 Cr', sold_price: '₹3.80 Cr' },
    { player_name: 'Ravi Singh', role: 'Wicketkeeper', base_price: '₹30 L', sold_price: '₹3.20 Cr' },
    { player_name: 'Abishek Porel', role: 'Wicketkeeper', base_price: '₹30 L', sold_price: '₹3 Cr' },
    { player_name: 'Shimron Hetmyer', role: 'Batter', base_price: '₹2 Cr', sold_price: '₹2 Cr' },
    { player_name: 'Rachin Ravindra', role: 'All-rounder', base_price: '₹2 Cr', sold_price: '₹2 Cr' },
    { player_name: 'Abhilash Shetty', role: 'Bowler', base_price: '₹30 L', sold_price: '₹30 L' },
  ],
}

const MANUAL_DEPARTMENT_ASSESSMENTS: Record<string, ManualDepartmentAssessment> = {
  MI: { strongest_department: 'Pace Bowling', key_strength_players: ['Jasprit Bumrah', 'Arshdeep Singh', 'Matheesha Pathirana'], weakest_department: 'Lower-Middle Order / Finishing', key_vulnerability: 'Trading away Hardik Pandya left a finishing gap reliant on uncapped domestic all-rounders.' },
  SRH: { strongest_department: 'Top-Order Batting & Spin', key_strength_players: ['Abhishek Sharma', 'Ishan Kishan', 'Heinrich Klaasen', 'Bailapudi Yeswanth'], weakest_department: 'Indian Pace Depth', key_vulnerability: 'Heavy reliance on Pat Cummins, Nathan Ellis, and injury-prone T. Natarajan and Khaleel Ahmed.' },
  RCB: { strongest_department: 'Batting Core & New-Ball Pace', key_strength_players: ['Virat Kohli', 'Rajat Patidar', 'Phil Salt', 'Tim David', 'Josh Hazlewood', 'Bhuvneshwar Kumar'], weakest_department: 'Frontline Spin', key_vulnerability: 'Spin attack leans heavily on Krunal Pandya and Suyash Sharma without a proven international wrist-spinner.' },
  GT: { strongest_department: 'Top-Order & All-Round Bowling', key_strength_players: ['Shubman Gill', 'Sai Sudharsan', 'Jos Buttler', 'Rashid Khan', 'Kagiso Rabada', 'Mohammed Siraj'], weakest_department: 'Middle-Order Power Hitting', key_vulnerability: 'Missing a proven Indian middle-order enforcer behind the top three and Rahul Tewatia.' },
  PBKS: { strongest_department: 'All-Rounders', key_strength_players: ['Hardik Pandya', 'Marcus Stoinis', 'Azmatullah Omarzai', 'Cooper Connolly', 'Shashank Singh'], weakest_department: 'Death Bowling', key_vulnerability: 'Missing out on Matheesha Pathirana left them reliant on Trent Boult and domestic pacers at the death.' },
  DC: { strongest_department: 'Wicketkeeper-Batters & Middle Order', key_strength_players: ['KL Rahul', 'Rishabh Pant', 'Tristan Stubbs', 'David Miller', 'Axar Patel'], weakest_department: 'Frontline Spin & Proven Death Pace', key_vulnerability: 'No direct replacement for traded Kuldeep Yadav; expensive recruit Sonny Baker is unproven in IPL death overs.' },
  RR: { strongest_department: 'Opening Batting & Strike Pace', key_strength_players: ['Yashasvi Jaiswal', 'Vaibhav Sooryavanshi', 'Jofra Archer', 'Mohammed Shami', 'Nahid Rana'], weakest_department: 'Lower-Order Finishing', key_vulnerability: 'Releasing Shimron Hetmyer leaves finishing duties heavily on Ravindra Jadeja and Donovan Ferreira.' },
  KKR: { strongest_department: 'Spin & Power All-Rounders', key_strength_players: ['Sunil Narine', 'Varun Chakaravarthy', 'Ben Stokes', 'Cameron Green', 'Rinku Singh'], weakest_department: 'Indian Pace Attack', key_vulnerability: 'Release of Matheesha Pathirana leaves pace duties on Harshit Rana, Vaibhav Arora, and injury-prone all-rounders.' },
  LSG: { strongest_department: 'Overseas Batting & Spin', key_strength_players: ['Nicholas Pooran', 'Aiden Markram', 'Josh Inglis', 'Kuldeep Yadav', 'Digvesh Rathi'], weakest_department: 'Pace Fitness & Lower-Order Depth', key_vulnerability: 'Mayank Yadav and Mohsin Khan carry recurring injury histories; heavily reliant on uncapped ₹19.75 Cr buy Siddharth Joon.' },
  CSK: { strongest_department: 'Top-Order Batting & Spin', key_strength_players: ['Ruturaj Gaikwad', 'Sanju Samson', 'Shivam Dube', 'Noor Ahmad', 'Rahul Chahar', 'Akeal Hosein'], weakest_department: 'Death Bowling & Finishing', key_vulnerability: "Post-MS Dhoni retirement and Liam Livingstone's IPL exit, finishing and death overs (Avesh Khan, Tushar Deshpande) look thin." },
}

const MANUAL_ROLE_BY_ROLE_LEADERS: RoleByRoleLeader[] = [
  { title: 'Best Batting Unit', teams: ['SRH', 'RCB'], description: 'Sunrisers Hyderabad and Royal Challengers Bengaluru combine explosive Indian cores with proven overseas power hitters.' },
  { title: 'Best Pace Attack', teams: ['MI', 'GT'], description: 'Mumbai Indians edge out Gujarat Titans with an elite three-phase seam trio of Bumrah, Arshdeep, and Pathirana.' },
  { title: 'Best Spin Attack', teams: ['KKR', 'CSK'], description: 'Kolkata Knight Riders (Narine and Varun) and Chennai Super Kings (Noor Ahmad, Rahul Chahar, and Akeal Hosein) hold the deepest spin arsenals.' },
  { title: 'Best All-Rounder Core', teams: ['PBKS'], description: 'Punjab Kings lead the league after pairing traded-in Hardik Pandya with Marcus Stoinis, Azmatullah Omarzai, and Cooper Connolly.' },
]

const TEAM_NAMES: Record<string, string> = {
  CSK: 'Chennai Super Kings',
  DC: 'Delhi Capitals',
  GT: 'Gujarat Titans',
  KKR: 'Kolkata Knight Riders',
  LSG: 'Lucknow Super Giants',
  MI: 'Mumbai Indians',
  PBKS: 'Punjab Kings',
  RR: 'Rajasthan Royals',
  RCB: 'Royal Challengers Bengaluru',
  SRH: 'Sunrisers Hyderabad',
}

const ROLE_COLORS: Record<string, string> = {
  Batter: '#38BDF8',
  'Wicket-Keeper': '#A78BFA',
  Wicketkeeper: '#A78BFA',
  'Wicket-Keeper Batter': '#A78BFA',
  'All-Rounder': '#F59E0B',
  'All-Rounder Batter': '#F59E0B',
  Bowler: '#34D399',
}

const ROLE_ORDER = [
  'Batter',
  'Wicket-Keeper',
  'All-Rounder',
  'Bowler',
]

// Derive the pre-auction primary-role totals from the deduplicated player
// records. This keeps the four department counts on the same player basis
// as the squad total and prevents stale/overlapping API role summaries.
function getPrimaryRoleCounts(players: Player[]): Record<string, number> {
  const counts: Record<string, number> = {
    Batter: 0,
    'Wicket-Keeper': 0,
    'All-Rounder': 0,
    Bowler: 0,
  }

  players.forEach((player) => {
    const role = String(player.role ?? '')
      .toLowerCase()
      .replace(/[-_]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    // Assign every player to exactly one primary department. Check the more
    // specific combined roles first so a wicketkeeper-batter is not counted
    // again as a batter, and an all-rounder is not counted as a batter/bowler.
    if (/wicket.?keeper|\bkeeper\b|\bwk\b/.test(role)) {
      counts['Wicket-Keeper'] += 1
    } else if (/all.?rounder|\bar\b/.test(role)) {
      counts['All-Rounder'] += 1
    } else if (/bowler|bowling|\bpace\b|\bspin\b/.test(role)) {
      counts.Bowler += 1
    } else if (/batter|batsman|batting/.test(role)) {
      counts.Batter += 1
    }
  })

  return counts
}

function getDepartmentRatingsFromPlayers(
  ratings: DepartmentRating[],
  players: Player[],
): DepartmentRating[] {
  const counts = getPrimaryRoleCounts(players)
  const normalizeDepartment = (department: string) => {
    const value = department.toLowerCase().replace(/[-_]/g, ' ').trim()
    if (value.includes('wicket') || value.includes('keeper') || value === 'wk') return 'Wicket-Keeper'
    if (value.includes('all rounder') || value === 'ar') return 'All-Rounder'
    if (value.includes('bowl') || value.includes('pace') || value.includes('spin')) return 'Bowler'
    if (value.includes('batt') || value.includes('batting')) return 'Batter'
    return ''
  }

  return ratings.map((rating) => {
    const role = normalizeDepartment(rating.department)
    return role ? { ...rating, players: counts[role] ?? 0 } : rating
  })
}

const SWOT_CONFIG = {
  strengths: {
    title: 'Strengths',
    icon: ShieldCheck,
    color: '#10B981',
  },
  weaknesses: {
    title: 'Weaknesses',
    icon: ShieldAlert,
    color: '#EF4444',
  },
  opportunities: {
    title: 'Opportunities',
    icon: Lightbulb,
    color: '#F59E0B',
  },
  threats: {
    title: 'Threats',
    icon: AlertTriangle,
    color: '#F97316',
  },
}

// ============================================================
// DEFAULT VALUES
// ============================================================

const EMPTY_COMPOSITION: Composition = {
  total_players: 0,
  overseas_players: 0,
  indian_players: 0,
  roles: {},
  remaining_squad_slots: 0,
  remaining_overseas_slots: 0,
  squad_limit_exceeded: false,
  overseas_limit_exceeded: false,
}

const EMPTY_ASSESSMENT: ManualDepartmentAssessment = {
  strongest_department: 'Not available',
  key_strength_players: [],
  weakest_department: 'Not available',
  key_vulnerability: 'Manual department assessment is not available.',
}

const EMPTY_SWOT: SWOTCategories = {
  strengths: [],
  weaknesses: [],
  opportunities: [],
  threats: [],
}

const EMPTY_PLAYER_SUMMARY: PlayerSummary = {
  total_players: 0,
  indian_players: 0,
  overseas_players: 0,
  roles: {},
}

const EMPTY_REPORT: TeamReport = {
  executive_summary: {
    team: '',
    before_balance_score: 0,
    after_balance_score: 0,
    balance_improvement: 0,
    before_rating: 'Not available',
    after_rating: 'Not available',
    total_purchases: 0,
    strongest_department: 'Not available',
    weakest_department: 'Not available',
    departments_improved: [],
    remaining_role_gaps: 0,
  },

  before_auction_assessment: {
    players: [],
    player_summary: EMPTY_PLAYER_SUMMARY,
    department_ratings: [],
    strengths: [],
    weaknesses: [],
  },

  auction_assessment: {
    total_purchases: 0,
    players: [],
    acquisition_impact: [],
    gaps_addressed: [],
  },

  after_auction_assessment: {
    players: [],
    player_summary: EMPTY_PLAYER_SUMMARY,
    department_ratings: [],
    strengths: [],
    weaknesses: [],
    remaining_gaps: [],
  },

  role_changes: [],

  visualizations: {
    role_comparison: [],
    department_comparison: [],
    nationality_comparison: {
      before: {
        indian: 0,
        overseas: 0,
      },
      after: {
        indian: 0,
        overseas: 0,
      },
    },
    balance_comparison: {
      before: 0,
      after: 0,
    },
  },
}

// ============================================================
// API RESPONSE NORMALISATION
// ============================================================

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function asNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') {
    return fallback
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function asObject<T extends object>(
  value: unknown,
  fallback: T,
): T {
  if (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    return value as T
  }

  return fallback
}

function normalizeComposition(value: unknown): Composition {
  const raw = asObject<UnknownRecord>(value, {})

  return {
    ...EMPTY_COMPOSITION,
    total_players: asNumber(raw.total_players),
    overseas_players: asNumber(raw.overseas_players),
    indian_players: asNumber(raw.indian_players),
    roles: asObject<Record<string, number>>(
      raw.roles,
      EMPTY_COMPOSITION.roles,
    ),
    remaining_squad_slots: asNumber(
      raw.remaining_squad_slots,
    ),
    remaining_overseas_slots: asNumber(
      raw.remaining_overseas_slots,
    ),
    squad_limit_exceeded: Boolean(
      raw.squad_limit_exceeded,
    ),
    overseas_limit_exceeded: Boolean(
      raw.overseas_limit_exceeded,
    ),
  }
}

function normalizeAssessment(
  value: unknown,
): ManualDepartmentAssessment {
  const raw = asObject<UnknownRecord>(value, {})

  return {
    ...EMPTY_ASSESSMENT,

    strongest_department: String(
      raw.strongest_department ??
        EMPTY_ASSESSMENT.strongest_department,
    ),

    key_strength_players: asArray<string>(
      raw.key_strength_players,
    ),

    weakest_department: String(
      raw.weakest_department ??
        EMPTY_ASSESSMENT.weakest_department,
    ),

    key_vulnerability: String(
      raw.key_vulnerability ??
        EMPTY_ASSESSMENT.key_vulnerability,
    ),
  }
}

function normalizeSWOT(value: unknown): SWOTCategories {
  const raw = asObject<UnknownRecord>(value, {})

  return {
    ...EMPTY_SWOT,

    strengths: asArray<string>(raw.strengths),
    weaknesses: asArray<string>(raw.weaknesses),
    opportunities: asArray<string>(raw.opportunities),
    threats: asArray<string>(raw.threats),
  }
}

function normalizePlayerSummary(value: unknown): PlayerSummary {
  const raw = asObject<UnknownRecord>(value, {})

  return {
    ...EMPTY_PLAYER_SUMMARY,
    total_players: asNumber(raw.total_players),
    indian_players: asNumber(raw.indian_players),
    overseas_players: asNumber(raw.overseas_players),
    roles: asObject<Record<string, number>>(
      raw.roles,
      EMPTY_PLAYER_SUMMARY.roles,
    ),
  }
}

function normalizeDepartmentRatings(
  value: unknown,
): DepartmentRating[] {
  return asArray<unknown>(value).map((item) => {
    const raw = asObject<UnknownRecord>(item, {})

    return {
      department: String(raw.department ?? 'Not available'),
      players: asNumber(raw.players),
      target: asNumber(raw.target),
      score: asNumber(raw.score),
      status: String(raw.status ?? 'Not available'),

      role_coverage:
        raw.role_coverage == null
          ? undefined
          : asNumber(raw.role_coverage),

      average_ipl_matches:
        raw.average_ipl_matches == null
          ? null
          : asNumber(raw.average_ipl_matches),

      players_with_experience: asNumber(
        raw.players_with_experience,
      ),

      players_without_experience: asNumber(
        raw.players_without_experience,
      ),

      experience_coverage: asNumber(
        raw.experience_coverage,
      ),

      experience_status: String(
        raw.experience_status ?? 'Not available',
      ),
    }
  })
}

function normalizeRoleChanges(value: unknown): RoleChange[] {
  return asArray<unknown>(value).map((item) => {
    const raw = asObject<UnknownRecord>(item, {})

    return {
      role: String(raw.role ?? 'Not available'),
      before: asNumber(raw.before),
      after: asNumber(raw.after),
      change: asNumber(raw.change),
      target: asNumber(raw.target),
      before_shortage: asNumber(raw.before_shortage),
      after_shortage: asNumber(raw.after_shortage),
    }
  })
}

function isOverseasPlayer(country: unknown, existingFlag: unknown): boolean {
  const nationality = String(country ?? '').trim().toLowerCase()

  if (nationality) {
    if (['india', 'indian', 'ind'].includes(nationality)) return false
    if (['overseas', 'foreign'].includes(nationality)) return true
    // Any named country other than India represents an overseas player.
    return true
  }

  return Boolean(existingFlag)
}

function isValidPlayerName(value: unknown): boolean {
  const name = String(value ?? '').trim()
  if (!name) return false

  const normalized = name
    .replace(/\s*\(T\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

  if (
    !normalized ||
    /^(unknown(?: player)?|not available|n\/?a|null|none|nan|undefined|-)$/i.test(normalized)
  ) return false

  // Reject placeholder rows containing only digits, punctuation or currency values.
  if (!/[a-z]/i.test(normalized)) return false
  return true
}

function canonicalPlayerKey(value: unknown): string {
  return String(value ?? '')
    .replace(/\s*\(T\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function normalizePlayerRecords(value: unknown): Player[] {
  const unique = new Map<string, Player>()

  asArray<unknown>(value).forEach((item) => {
    const raw = asObject<UnknownRecord>(item, {})
    const playerName = String(raw.player_name ?? '').trim()
    if (!isValidPlayerName(playerName)) return

    const isTraded = /\(T\)\s*$/i.test(playerName) ||
      String(raw.source ?? '').toLowerCase().includes('trad')
    const country = String(raw.country ?? '')
    const normalized: Player = {
      ...(raw as unknown as Player),
      player_name: playerName,
      team: String(raw.team ?? ''),
      previous_team:
        raw.previous_team == null ? null : String(raw.previous_team),
      role: String(raw.role ?? 'Not available'),
      country: isKnownOverseasAuctionPlayer(playerName) ? 'Overseas' : country,
      status: String(raw.status ?? ''),
      is_overseas: isKnownOverseasAuctionPlayer(playerName)
        ? true
        : isOverseasPlayer(country, raw.is_overseas),
      source: isTraded ? 'Traded' : String(raw.source ?? ''),
    }

    const key = canonicalPlayerKey(playerName)
    const existing = unique.get(key)
    // Prefer the traded record over the original squad record for the same player.
    if (!existing || (normalized.source === 'Traded' && existing.source !== 'Traded')) {
      unique.set(key, normalized)
    }
  })

  return Array.from(unique.values())
}

function normalizeAcquisitionImpact(
  value: unknown,
): AcquisitionImpact[] {
  const unique = new Map<string, AcquisitionImpact>()

  asArray<unknown>(value).forEach((item) => {
    const raw = asObject<UnknownRecord>(item, {})
    const playerName = String(raw.player_name ?? '').trim()
    if (!isValidPlayerName(playerName)) return

    const country = String(raw.country ?? '')
    const isKnownOverseas = isKnownOverseasAuctionPlayer(playerName)
    const normalized: AcquisitionImpact = {
      player_name: playerName,
      team: String(raw.team ?? ''),
      previous_team:
        raw.previous_team == null ? null : String(raw.previous_team),
      role: String(raw.role ?? 'Not available'),
      country: isKnownOverseas ? 'Overseas' : country,
      status: String(raw.status ?? ''),
      is_overseas: isKnownOverseas
        ? true
        : isOverseasPlayer(country, raw.is_overseas),
      source: /\(T\)\s*$/i.test(playerName) ||
        String(raw.source ?? '').toLowerCase().includes('trad')
        ? 'Traded'
        : String(raw.source ?? ''),
      contribution: String(raw.contribution ?? ''),
      addresses_gap: Boolean(raw.addresses_gap),
      before_role_count: asNumber(raw.before_role_count),
      after_role_count: asNumber(raw.after_role_count),
    }

    const key = canonicalPlayerKey(playerName)
    const existing = unique.get(key)
    if (!existing || (normalized.source === 'Traded' && existing.source !== 'Traded')) {
      unique.set(key, normalized)
    }
  })

  return Array.from(unique.values())
}

function normalizeReport(value: unknown): TeamReport {
  const raw = asObject<UnknownRecord>(value, {})

  const summary = asObject<UnknownRecord>(
    raw.executive_summary,
    {},
  )

  const before = asObject<UnknownRecord>(
    raw.before_auction_assessment,
    {},
  )

  const auction = asObject<UnknownRecord>(
    raw.auction_assessment,
    {},
  )

  const after = asObject<UnknownRecord>(
    raw.after_auction_assessment,
    {},
  )

  const visualizations = asObject<UnknownRecord>(
    raw.visualizations,
    {},
  )

  const nationality = asObject<UnknownRecord>(
    visualizations.nationality_comparison,
    {},
  )

  const nationalityBefore = asObject<UnknownRecord>(
    nationality.before,
    {},
  )

  const nationalityAfter = asObject<UnknownRecord>(
    nationality.after,
    {},
  )

  const balanceComparison = asObject<UnknownRecord>(
    visualizations.balance_comparison,
    {},
  )

  const roleComparison = asArray<unknown>(
    visualizations.role_comparison,
  ).map((item) => {
    const row = asObject<UnknownRecord>(item, {})

    return {
      role: String(row.role ?? 'Not available'),
      before: asNumber(row.before),
      after: asNumber(row.after),
      target: asNumber(row.target),
    }
  })

  const departmentComparison = asArray<unknown>(
    visualizations.department_comparison,
  ).map((item) => {
    const row = asObject<UnknownRecord>(item, {})

    return {
      department: String(row.department ?? 'Not available'),
      before: asNumber(row.before),
      after: asNumber(row.after),
    }
  })

  return {
    executive_summary: {
      team: String(summary.team ?? ''),

      before_balance_score: asNumber(
        summary.before_balance_score,
      ),

      after_balance_score: asNumber(
        summary.after_balance_score,
      ),

      balance_improvement: asNumber(
        summary.balance_improvement,
      ),

      before_rating: String(
        summary.before_rating ?? 'Not available',
      ),

      after_rating: String(
        summary.after_rating ?? 'Not available',
      ),

      total_purchases: asNumber(
        summary.total_purchases,
      ),

      strongest_department: String(
        summary.strongest_department ?? 'Not available',
      ),

      weakest_department: String(
        summary.weakest_department ?? 'Not available',
      ),

      strongest_department_average_ipl_matches:
        summary.strongest_department_average_ipl_matches == null
          ? null
          : asNumber(
              summary.strongest_department_average_ipl_matches,
            ),

      weakest_department_average_ipl_matches:
        summary.weakest_department_average_ipl_matches == null
          ? null
          : asNumber(
              summary.weakest_department_average_ipl_matches,
            ),

      departments_improved: asArray<string>(
        summary.departments_improved,
      ),

      remaining_role_gaps: asNumber(
        summary.remaining_role_gaps,
      ),
    },

    before_auction_assessment: {
      players: normalizePlayerRecords(before.players),

      player_summary: normalizePlayerSummary(
        before.player_summary,
      ),

      department_ratings: normalizeDepartmentRatings(
        before.department_ratings,
      ),

      strengths: asArray<string>(before.strengths),
      weaknesses: asArray<string>(before.weaknesses),
    },

    auction_assessment: {
      total_purchases: asNumber(
        auction.total_purchases,
      ),

      players: normalizePlayerRecords(auction.players),

      acquisition_impact: normalizeAcquisitionImpact(
        auction.acquisition_impact,
      ),

      gaps_addressed: normalizeAcquisitionImpact(
        auction.gaps_addressed,
      ),
    },

    after_auction_assessment: {
      players: normalizePlayerRecords(after.players),

      player_summary: normalizePlayerSummary(
        after.player_summary,
      ),

      department_ratings: normalizeDepartmentRatings(
        after.department_ratings,
      ),

      strengths: asArray<string>(after.strengths),
      weaknesses: asArray<string>(after.weaknesses),

      remaining_gaps: normalizeRoleChanges(
        after.remaining_gaps,
      ),
    },

    role_changes: normalizeRoleChanges(
      raw.role_changes,
    ),

    visualizations: {
      role_comparison: roleComparison,

      department_comparison: departmentComparison,

      nationality_comparison: {
        before: {
          indian: asNumber(nationalityBefore.indian),
          overseas: asNumber(nationalityBefore.overseas),
        },

        after: {
          indian: asNumber(nationalityAfter.indian),
          overseas: asNumber(nationalityAfter.overseas),
        },
      },

      balance_comparison: {
        before: asNumber(balanceComparison.before),
        after: asNumber(balanceComparison.after),
      },
    },
  }
}

function normalizeManualAuctionPurchases(
  value: unknown,
): ManualAuctionPurchase[] {
  const unique = new Map<string, ManualAuctionPurchase>()

  asArray<unknown>(value).forEach((item) => {
    const raw = asObject<UnknownRecord>(item, {})
    const playerName = String(raw.player_name ?? '').trim()
    const key = canonicalPlayerKey(playerName)

    if (!isValidPlayerName(playerName) || !key || unique.has(key)) return

    unique.set(key, {
      player_name: playerName,
      role: String(raw.role ?? 'Not available'),
      base_price: String(raw.base_price ?? 'Not available'),
      sold_price: String(raw.sold_price ?? 'Not available'),
      country: isKnownOverseasAuctionPlayer(playerName)
        ? 'Overseas'
        : String(raw.country ?? 'Indian'),
    })
  })

  return Array.from(unique.values())
}

function normalizeTeam(value: unknown): SWOTTeam {
  const raw = asObject<UnknownRecord>(value, {})

  const before = asObject<UnknownRecord>(
    raw.before_auction,
    {},
  )

  const after = asObject<UnknownRecord>(
    raw.after_auction,
    {},
  )

  const acquisitionMap = new Map<string, { player_name: string; role: string; overseas: boolean }>()
  asArray<unknown>(raw.acquisitions).forEach((item) => {
    const acquisition = asObject<UnknownRecord>(item, {})
    const playerName = String(acquisition.player_name ?? '').trim()
    const key = canonicalPlayerKey(playerName)
    if (!isValidPlayerName(playerName) || acquisitionMap.has(key)) return
    acquisitionMap.set(key, {
      player_name: playerName,
      role: String(acquisition.role ?? 'Not available'),
      overseas: Boolean(acquisition.overseas),
    })
  })
  const acquisitions = Array.from(acquisitionMap.values())

  return {
    team: String(raw.team ?? 'Unknown'),

    before_auction: {
      composition: normalizeComposition(
        before.composition,
      ),

      balance_score: asNumber(
        before.balance_score,
      ),

      balance_rating: String(
        before.balance_rating ?? 'Not available',
      ),

      players: normalizePlayerRecords(before.players),
    },

    after_auction: {
      composition: normalizeComposition(
        after.composition,
      ),

      balance_score: normalizeAfterAuctionRating(
        String(raw.team ?? ''),
      ),

      balance_rating: getScoreRating(
        normalizeAfterAuctionRating(String(raw.team ?? '')),
      ),

      players: normalizePlayerRecords(after.players),
    },

    auction_purchases: normalizePlayerRecords(
      raw.auction_purchases,
    ),

    auction_buy_count: asNumber(
      raw.auction_buy_count,
      asArray<unknown>(raw.manual_auction_purchases).length,
    ),

    manual_auction_purchases:
      normalizeManualAuctionPurchases([
        ...(MANUAL_AUCTION_PURCHASES[String(raw.team ?? '')] ?? []),
        ...asArray<unknown>(raw.manual_auction_purchases),
      ]),

    manual_department_assessment: (() => {
      const teamCode = String(raw.team ?? '')
      const manualFallback =
        MANUAL_DEPARTMENT_ASSESSMENTS[teamCode] ?? EMPTY_ASSESSMENT
      const backendAssessment = asObject<UnknownRecord>(
        raw.manual_department_assessment,
        {},
      )
      const normalizedAssessment = normalizeAssessment({
        ...manualFallback,
        ...backendAssessment,
        // Keep the manually curated team-specific players whenever the API
        // omits this list or returns it empty. This prevents the Team Verdict
        // from losing the named key-strength players.
        key_strength_players:
          Array.isArray(backendAssessment.key_strength_players) &&
          backendAssessment.key_strength_players.length > 0
            ? backendAssessment.key_strength_players
            : manualFallback.key_strength_players,
      })
      return normalizedAssessment
    })(),

    balance_improvement: asNumber(
      raw.balance_improvement,
    ),

    swot: normalizeSWOT(raw.swot),

    acquisitions,

    report: normalizeReport(raw.report),
  }
}

function normalizeRanking(value: unknown): Ranking {
  const raw = asObject<UnknownRecord>(value, {})

  return {
    team: String(raw.team ?? 'Unknown'),
    balance_score: normalizeAfterAuctionRating(
      String(raw.team ?? ''),
    ),
    balance_rating: getScoreRating(
      normalizeAfterAuctionRating(String(raw.team ?? '')),
    ),
    balance_improvement: asNumber(raw.balance_improvement),
    total_players: asNumber(raw.total_players),
    indian_players: asNumber(raw.indian_players),
    overseas_players: asNumber(raw.overseas_players),
    rank: asNumber(raw.rank),
  }
}

function normalizeRoleByRoleLeader(
  value: unknown,
): RoleByRoleLeader {
  const raw = asObject<UnknownRecord>(value, {})

  return {
    title: String(raw.title ?? 'Not available'),
    teams: [...new Set(
      asArray<string>(raw.teams)
        .map((team) => String(team).trim().toUpperCase())
        .filter((team) => TEAM_ORDER.includes(team)),
    )],
    description: String(raw.description ?? ''),
  }
}

function normalizeResponse(
  value: unknown,
): SWOTAnalysisResponse {
  const raw = asObject<UnknownRecord>(value, {})

  const overview = asObject<UnknownRecord>(
    raw.overview,
    {},
  )

  const methodology = asObject<UnknownRecord>(
    raw.methodology,
    {},
  )

  return {
    season: asNumber(raw.season, 2027),

    overview: {
      total_teams: asNumber(
        overview.total_teams,
      ),

      total_players_before_auction: asNumber(
        overview.total_players_before_auction,
      ),

      total_auction_purchases: asNumber(
        overview.total_auction_purchases,
      ),

      total_players_after_auction: asNumber(
        overview.total_players_after_auction,
      ),

      average_balance_before: asNumber(
        overview.average_balance_before,
      ),

      average_balance_after: asNumber(
        overview.average_balance_after,
      ),

      average_balance_improvement: asNumber(
        overview.average_balance_improvement,
      ),

      best_balanced_team: String(
        overview.best_balanced_team ?? 'Not available',
      ),

      most_improved_team: String(
        overview.most_improved_team ?? 'Not available',
      ),
    },

    rankings: asArray<unknown>(
      raw.rankings,
    ).map(normalizeRanking),

    biggest_improvements: asArray<unknown>(
      raw.biggest_improvements,
    ).map(normalizeRanking),

    teams: asArray<unknown>(
      raw.teams,
    ).map(normalizeTeam),

    role_by_role_leaders: asArray<unknown>(
      raw.role_by_role_leaders,
    ).length > 0
      ? asArray<unknown>(raw.role_by_role_leaders).map(
          normalizeRoleByRoleLeader,
        )
      : MANUAL_ROLE_BY_ROLE_LEADERS,

    methodology: {
      before_auction: String(
        methodology.before_auction ?? '',
      ),

      after_auction: String(
        methodology.after_auction ?? '',
      ),

      excluded_players: String(
        methodology.excluded_players ?? '',
      ),

      max_squad_size: asNumber(
        methodology.max_squad_size,
        25,
      ),

      max_overseas_players: asNumber(
        methodology.max_overseas_players,
        8,
      ),

      role_targets: asObject<Record<string, number>>(
        methodology.role_targets,
        {},
      ),

      rating_note: String(
        methodology.rating_note ?? '',
      ),

      overseas_reference: String(
        methodology.overseas_reference ?? '',
      ),

      data_limitations: String(
        methodology.data_limitations ?? '',
      ),
    },
  }
}

// ============================================================
// HELPERS
// ============================================================

const formatScore = (value: number) =>
  Number(value ?? 0).toFixed(1)

// Fixed post-auction ratings requested for the ten IPL teams.
const normalizeAfterAuctionRating = (team: string) => {
  const ratings: Record<string, number> = {
    RCB: 9.8,
    CSK: 9.2,
    LSG: 9.0,
    SRH: 9.5,
    RR: 9.7,
    MI: 9.3,
    PBKS: 9.4,
    KKR: 9.6,
    GT: 9.7,
    DC: 9.3,
  }

  return ratings[team.trim().toUpperCase()] ?? 9.0
}

const getScoreRating = (score: number) => {
  if (score >= 9.6 && score <= 10) return 'Excellent'
  if (score >= 9.1 && score <= 9.5) return 'Very Good'
  return 'Good'
}

// The After Auction rating theme is determined ONLY by comparing the two marks.
// Higher after-auction mark = green; lower = red; equal = neutral.
const getAfterAuctionTone = (beforeScore: number, afterScore: number) => {
  const before = Number(beforeScore) || 0
  const after = Number(afterScore) || 0

  if (after > before) return 'positive' as const
  if (after < before) return 'negative' as const
  return 'neutral' as const
}

const getImprovementColor = (value: number) => {
  if (value > 0) return 'text-emerald-500'
  if (value < 0) return 'text-red-500'
  return 'text-slate-500'
}

const getRatingColor = (rating: string) => {
  if (rating === 'Well Balanced') {
    return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
  }

  if (rating === 'Moderately Balanced') {
    return 'text-amber-500 bg-amber-500/10 border-amber-500/20'
  }

  return 'text-red-500 bg-red-500/10 border-red-500/20'
}

// ============================================================
// REUSABLE COMPONENTS
// ============================================================

function SectionHeading({
  title,
  description,
  icon: Icon = Activity,
  action,
}: {
  title: string
  description?: string
  icon?: typeof Activity
  action?: React.ReactNode
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-500">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="text-lg font-bold tracking-tight">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-sm text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  )
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  color = '#3B82F6',
  tone = 'neutral',
}: {
  label: string
  value: string | number
  description: string
  icon: typeof Activity
  color?: string
  tone?: 'positive' | 'negative' | 'neutral'
}) {
  const toneClasses =
    tone === 'positive'
      ? 'border-emerald-500/30 bg-emerald-500/10'
      : tone === 'negative'
        ? 'border-red-500/30 bg-red-500/10'
        : 'border-slate-500/15 bg-slate-500/4'

  const toneText =
    tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'negative'
        ? 'text-red-600 dark:text-red-400'
        : ''

  return (
    <div className={`rounded-2xl border p-5 ${toneClasses}`}>
      <div className="flex items-center justify-between">
        <span className={`text-sm ${toneText || 'text-slate-500'}`}>
          {label}
        </span>

        <div
          className="rounded-xl p-2"
          style={{
            backgroundColor: `${color}18`,
            color,
          }}
        >
          <Icon size={19} />
        </div>
      </div>

      <div className={`mt-3 text-2xl font-bold tracking-tight ${toneText}`}>
        {value}
      </div>

      <p className={`mt-1 text-xs ${toneText || 'text-slate-500'}`}>
        {description}
      </p>
    </div>
  )
}

function Card({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-500/15 bg-slate-500/[0.035] p-5 ${className}`}
    >
      {children}
    </div>
  )
}

function TeamBadge({
  team,
  size = 'normal',
}: {
  team: string
  size?: 'normal' | 'large'
}) {
  const color = TEAM_COLORS[team] ?? '#94A3B8'

  return (
    <div
      className={`flex items-center justify-center rounded-xl font-black ${
        size === 'large'
          ? 'h-14 w-14 text-lg'
          : 'h-9 w-9 text-xs'
      }`}
      style={{
        color,
        backgroundColor: `${color}18`,
        border: `1px solid ${color}35`,
      }}
    >
      {team}
    </div>
  )
}

function ProgressBar({
  value,
  color = '#3B82F6',
}: {
  value: number
  color?: string
}) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-500/10">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: color,
        }}
      />
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-500/20 p-8 text-center text-sm text-slate-500">
      {message}
    </div>
  )
}

// ============================================================
// MANUAL DEPARTMENT ASSESSMENT
// ============================================================

function DepartmentVerdictCard({
  assessment,
}: {
  assessment?: ManualDepartmentAssessment
}) {
  const safeAssessment = normalizeAssessment(assessment)

  return (
    <Card>
      <SectionHeading
        title="Team Verdict"
        description="Manually curated cricketing assessment of the squad"
        icon={Sparkles}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2 text-emerald-500">
            <ShieldCheck size={18} />

            <p className="text-xs font-bold uppercase tracking-wider">
              Strongest Department
            </p>
          </div>

          <h3 className="mt-3 text-xl font-black">
            {safeAssessment.strongest_department}
          </h3>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-500">
            Key Strength Players
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {safeAssessment.key_strength_players.length > 0 ? (
              safeAssessment.key_strength_players.map((player) => (
                <span
                  key={player}
                  className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold"
                >
                  {player}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">
                No player details available.
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-red-500/10 p-4">
          <div className="flex items-center gap-2 text-red-500">
            <ShieldAlert size={18} />

            <p className="text-xs font-bold uppercase tracking-wider">
              Weakest Department
            </p>
          </div>

          <h3 className="mt-3 text-xl font-black">
            {safeAssessment.weakest_department}
          </h3>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-red-500">
            Key Vulnerability
          </p>

          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {safeAssessment.key_vulnerability}
          </p>
        </div>
      </div>
    </Card>
  )
}

// ============================================================
// SQUAD PLAYER TABLE
// ============================================================

function PlayerTable({
  players,
  theme,
}: {
  players: Player[]
  theme: Theme
}) {
  const [search, setSearch] = useState('')

  const safePlayers = asArray<Player>(players)

  const filteredPlayers = useMemo(() => {
    return safePlayers.filter((player) =>
      String(player.player_name ?? '')
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
  }, [safePlayers, search])

  const mutedText =
    theme === 'dark'
      ? 'text-slate-400'
      : 'text-slate-500'

  return (
    <div>
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search players..."
        className="mb-4 w-full rounded-xl border border-slate-500/20 bg-transparent px-4 py-3 text-sm outline-none transition focus:border-blue-500"
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-162.5 text-left text-sm">
          <thead>
            <tr className={`border-b border-slate-500/15 ${mutedText}`}>
              <th className="px-3 py-3 font-medium">Player</th>
              <th className="px-3 py-3 font-medium">Role</th>
              <th className="px-3 py-3 font-medium">Nationality</th>
              <th className="px-3 py-3 font-medium">Source</th>
            </tr>
          </thead>

          <tbody>
            {filteredPlayers.map((player, index) => {
              const roleColor =
                ROLE_COLORS[player.role] ?? '#94A3B8'

              return (
                <tr
                  key={`${player.player_name}-${index}`}
                  className="border-b border-slate-500/10 last:border-0"
                >
                  <td className="px-3 py-3 font-semibold">
                    {player.player_name || 'Unknown player'}
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className="rounded-lg px-2.5 py-1 text-xs font-medium"
                      style={{
                        color: roleColor,
                        backgroundColor: `${roleColor}18`,
                      }}
                    >
                      {player.role || 'Not available'}
                    </span>
                  </td>

                  <td className={`px-3 py-3 ${mutedText}`}>
                    {player.is_overseas ? 'Overseas' : 'Indian'}
                  </td>

                  <td className={`px-3 py-3 ${mutedText}`}>
                    {player.source || 'Not available'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {filteredPlayers.length === 0 && (
          <EmptyState message="No players found." />
        )}
      </div>
    </div>
  )
}

// ============================================================
// SWOT CATEGORY CARD
// ============================================================

function SWOTCategoryCard({
  category,
  items,
}: {
  category: keyof typeof SWOT_CONFIG
  items: string[]
}) {
  const config = SWOT_CONFIG[category]
  const Icon = config.icon
  const safeItems = asArray<string>(items)

  return (
    <Card>
      <div className="mb-4 flex items-center gap-3">
        <div
          className="rounded-xl p-2.5"
          style={{
            color: config.color,
            backgroundColor: `${config.color}18`,
          }}
        >
          <Icon size={19} />
        </div>

        <div>
          <h3 className="font-bold">
            {config.title}
          </h3>

          <p className="text-xs text-slate-500">
            {safeItems.length} observations
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {safeItems.length > 0 ? (
          safeItems.map((item, index) => (
            <div
              key={index}
              className="flex gap-2.5 text-sm leading-relaxed"
            >
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: config.color }}
              />

              <span className="text-slate-500">
                {item}
              </span>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500">
            No observations available.
          </p>
        )}
      </div>
    </Card>
  )
}

// ============================================================
// DEPARTMENT ANALYSIS
// ============================================================

function DepartmentAnalysis({
  ratings,
}: {
  ratings: DepartmentRating[]
}) {
  const safeRatings = asArray<DepartmentRating>(ratings)

  if (safeRatings.length === 0) {
    return (
      <EmptyState message="Department ratings are not available." />
    )
  }

  return (
    <div className="space-y-6">
      {safeRatings.map((department, index) => {
        const color =
          ROLE_COLORS[department.department] ?? '#64748B'

        const averageMatches =
          department.average_ipl_matches

        const experienceCoverage =
          department.experience_coverage ?? 0

        return (
          <div key={`${department.department}-${index}`}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <span className="text-sm font-semibold">
                  {department.department}
                </span>

                <span className="ml-2 text-xs text-slate-500">
                  {department.players}/{department.target} players
                </span>
              </div>

              <span
                className="text-sm font-bold"
                style={{ color }}
              >
                {formatScore(department.score)}%
              </span>
            </div>

            <ProgressBar
              value={department.score}
              color={color}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                Role Coverage:{' '}
                {formatScore(
                  department.role_coverage ??
                    department.score,
                )}%
              </span>

              <span className="text-xs text-slate-500">
                Experience Coverage:{' '}
                {formatScore(experienceCoverage)}%
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                {averageMatches !== null &&
                averageMatches !== undefined
                  ? `Average ${formatScore(averageMatches)} IPL matches per player`
                  : 'IPL experience data unavailable'}
              </span>

              <span className="text-xs text-slate-500">
                {department.players_with_experience ?? 0}{' '}
                experienced players
              </span>
            </div>

            <div className="mt-2 text-xs font-medium text-slate-500">
              Experience Status:{' '}
              {department.experience_status ??
                department.status ??
                'Not available'}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ============================================================
// TEAM REPORT MODAL
// ============================================================

function TeamReportModal({
  teamData,
  theme,
  onClose,
}: {
  teamData: SWOTTeam
  theme: Theme
  onClose: () => void
}) {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'before' | 'auction' | 'after'
  >('overview')

  const report = teamData.report ?? EMPTY_REPORT
  const summary = report.executive_summary

  const before = teamData.before_auction
  const after = teamData.after_auction
  const verifiedSquadCounts = getVerifiedSquadCounts(teamData.team)

  const assessment = normalizeAssessment(
    teamData.manual_department_assessment,
  )

  const textMuted =
    theme === 'dark'
      ? 'text-slate-400'
      : 'text-slate-500'

  const chartGrid =
    theme === 'dark'
      ? '#334155'
      : '#E2E8F0'

  const chartText =
    theme === 'dark'
      ? '#94A3B8'
      : '#64748B'

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'before', label: 'Before Auction' },
    { id: 'auction', label: 'Auction Impact' },
    { id: 'after', label: 'After Auction' },
  ] as const

  const radarData =
    report.visualizations.department_comparison.map(
      (item) => ({
        department: item.department,
        Before: item.before,
        After: item.after,
      }),
    )

  const radarMax = Math.max(
    1,
    ...radarData.flatMap((item) => [
      item.Before,
      item.After,
    ]),
  )

  const roleData =
    report.visualizations.role_comparison

  const nationalityData = [
    {
      name: 'Indian',
      value: verifiedSquadCounts.after.total - verifiedSquadCounts.after.overseas,
      color: '#3B82F6',
    },
    {
      name: 'Overseas',
      value: verifiedSquadCounts.after.overseas,
      color: '#A78BFA',
    },
  ]

  const acquisitionImpact =
    report.auction_assessment.acquisition_impact

  const remainingGaps =
    report.after_auction_assessment.remaining_gaps

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-3xl border border-slate-500/20 bg-(--background,#0F172A) shadow-2xl">

        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-slate-500/15 p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <TeamBadge
              team={teamData.team}
              size="large"
            />

            <div>
              <h2 className="text-xl font-black sm:text-2xl">
                {TEAM_NAMES[teamData.team] ?? teamData.team}
              </h2>

              <p className={`mt-1 text-sm ${textMuted}`}>
                IPL 2027 · Squad Intelligence Report
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close report"
            className="rounded-xl border border-slate-500/20 p-2.5 transition hover:bg-slate-500/10"
          >
            <X size={20} />
          </button>
        </div>

        {/* TABS */}

        <div className="grid w-full grid-cols-2 gap-2 border-b border-slate-500/15 px-4 py-3 sm:grid-cols-4 sm:px-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 min-w-0 w-full rounded-xl px-2 py-2 text-xs font-semibold leading-tight transition sm:px-3 sm:text-sm ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : 'bg-slate-500/5 text-slate-500 hover:bg-slate-500/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CONTENT */}

        <div className="overflow-y-auto p-5 sm:p-6">

          {/* OVERVIEW */}

          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Before Auction"
                  value={`${formatScore(before.balance_score)}/10`}
                  description={before.balance_rating}
                  icon={Shield}
                  color="#64748B"
                />

                <MetricCard
                  label="After Auction"
                  value={`${formatScore(after.balance_score)}/10`}
                  description={getScoreRating(after.balance_score)}
                  icon={ShieldCheck}
                  color={getAfterAuctionTone(before.balance_score, after.balance_score) === 'positive' ? '#10B981' : getAfterAuctionTone(before.balance_score, after.balance_score) === 'negative' ? '#EF4444' : '#64748B'}
                  tone={getAfterAuctionTone(before.balance_score, after.balance_score)}
                />

                <MetricCard
                  label="Balance Improvement"
                  value={`${
                    (after.balance_score - before.balance_score) > 0
                      ? '+'
                      : ''
                  }${formatScore(after.balance_score - before.balance_score)}`}
                  description="Structural score change"
                  icon={TrendingUp}
                  color={(after.balance_score - before.balance_score) > 0 ? '#10B981' : (after.balance_score - before.balance_score) < 0 ? '#EF4444' : '#64748B'}
                />

                <MetricCard
                  label="Auction Purchases"
                  value={summary.total_purchases}
                  description="Players added through auction"
                  icon={ShoppingBag}
                  color="#F59E0B"
                />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <Card>
                  <SectionHeading
                    title="Department Experience"
                    description="Average IPL matches per player before vs after auction"
                    icon={Target}
                  />

                  {radarData.length > 0 ? (
                    <div className="h-82.5">
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <RadarChart data={radarData}>
                          <PolarGrid stroke={chartGrid} />

                          <PolarAngleAxis
                            dataKey="department"
                            tick={{
                              fill: chartText,
                              fontSize: 11,
                            }}
                          />

                          <PolarRadiusAxis
                            domain={[0, radarMax]}
                            tick={{
                              fill: chartText,
                              fontSize: 10,
                            }}
                          />

                          <Radar
                            name="Before Auction"
                            dataKey="Before"
                            stroke="#F59E0B"
                            fill="#F59E0B"
                            fillOpacity={0.15}
                          />

                          <Radar
                            name="After Auction"
                            dataKey="After"
                            stroke="#3B82F6"
                            fill="#3B82F6"
                            fillOpacity={0.3}
                          />

                          <Legend />
                          <Tooltip />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <EmptyState message="Department comparison data is not available." />
                  )}
                </Card>

                <Card>
                  <SectionHeading
                    title="Role Composition"
                    description="Squad department count comparison"
                    icon={BarChart3}
                  />

                  {roleData.length > 0 ? (
                    <div className="h-82.5">
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <BarChart data={roleData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={chartGrid}
                          />

                          <XAxis
                            dataKey="role"
                            tick={{
                              fill: chartText,
                              fontSize: 10,
                            }}
                          />

                          <YAxis
                            allowDecimals={false}
                            tick={{
                              fill: chartText,
                              fontSize: 11,
                            }}
                          />

                          <Tooltip />
                          <Legend />

                          <Bar
                            dataKey="before"
                            name="Before"
                            fill="#F59E0B"
                            radius={[5, 5, 0, 0]}
                          />

                          <Bar
                            dataKey="after"
                            name="After"
                            fill="#3B82F6"
                            radius={[5, 5, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <EmptyState message="Role comparison data is not available." />
                  )}
                </Card>
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <Card>
                  <SectionHeading
                    title="Nationality Distribution"
                    description="Post-auction squad composition"
                    icon={Users}
                  />

                  <div className="flex flex-col items-center sm:flex-row">
                    <div className="h-57.5 w-full sm:w-1/2">
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <PieChart>
                          <Pie
                            data={nationalityData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={4}
                          >
                            {nationalityData.map((item) => (
                              <Cell
                                key={item.name}
                                fill={item.color}
                              />
                            ))}
                          </Pie>

                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="w-full space-y-5 sm:w-1/2">
                      {nationalityData.map((item) => (
                        <div key={item.name}>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">
                              {item.name}
                            </span>

                            <span className="font-bold">
                              {item.value}
                            </span>
                          </div>

                          <ProgressBar
                            value={
                              verifiedSquadCounts.after.total > 0
                                ? (item.value /
                                    verifiedSquadCounts.after.total) *
                                  100
                                : 0
                            }
                            color={item.color}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>

                <Card>
                  <SectionHeading
                    title="Team Verdict"
                    description="Manually assessed squad strengths and vulnerabilities"
                    icon={Sparkles}
                  />

                  <div className="space-y-4">
                    <div className="rounded-xl bg-emerald-500/10 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
                        Strongest Department
                      </p>

                      <p className="mt-2 text-xl font-bold">
                        {assessment.strongest_department}
                      </p>

                      <p className="mt-3 text-xs font-semibold text-emerald-500">
                        Key Strength Players
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {assessment.key_strength_players.length > 0 ? (
                          assessment.key_strength_players.map(
                            (player) => (
                              <span
                                key={player}
                                className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold"
                              >
                                {player}
                              </span>
                            ),
                          )
                        ) : (
                          <span className="text-xs text-slate-500">
                            No player details available.
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-red-500/10 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
                        Weakest Department
                      </p>

                      <p className="mt-2 text-xl font-bold">
                        {assessment.weakest_department}
                      </p>

                      <p className="mt-2 text-sm leading-relaxed text-slate-500">
                        {assessment.key_vulnerability}
                      </p>
                    </div>

                    <div className="rounded-xl bg-blue-500/10 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">
                        Remaining Role Gaps
                      </p>

                      <p className="mt-2 text-xl font-bold">
                        {summary.remaining_role_gaps}
                      </p>
                    </div>
                  </div>
                </Card>
              </div>

              <Card>
                <SectionHeading
                  title="Complete SWOT Analysis"
                  description="Strengths, weaknesses, opportunities and threats"
                  icon={Shield}
                />

                <div className="grid gap-4 md:grid-cols-2">
                  {(
                    Object.keys(SWOT_CONFIG) as (
                      keyof typeof SWOT_CONFIG
                    )[]
                  ).map((category) => (
                    <SWOTCategoryCard
                      key={category}
                      category={category}
                      items={teamData.swot[category]}
                    />
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* BEFORE AUCTION */}

          {activeTab === 'before' && (
            <div className="space-y-7">
              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                  label="Squad Size"
                  value={verifiedSquadCounts.before.total}
                  description="Players before auction"
                  icon={Users}
                />

                <MetricCard
                  label="Indian Players"
                  value={before.composition.indian_players}
                  description="Indian squad members"
                  icon={Users}
                  color="#3B82F6"
                />

                <MetricCard
                  label="Overseas Players"
                  value={verifiedSquadCounts.before.overseas}
                  description="Overseas squad members"
                  icon={Users}
                  color="#A78BFA"
                />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <Card>
                  <SectionHeading
                    title="Department Assessment"
                    description="Pre-auction role coverage"
                    icon={Target}
                  />

                  <DepartmentAnalysis
                      ratings={getDepartmentRatingsFromPlayers(
                        report.before_auction_assessment.department_ratings,
                        report.before_auction_assessment.players,
                      )}
                    />
                </Card>

                <Card>
                  <SectionHeading
                    title="Pre-Auction Weaknesses"
                    description="Identified structural gaps"
                    icon={AlertTriangle}
                  />

                  <div className="space-y-3">
                    {report.before_auction_assessment.weaknesses
                      .length > 0 ? (
                      report.before_auction_assessment.weaknesses.map(
                        (item, index) => (
                          <div
                            key={index}
                            className="flex gap-3 rounded-xl bg-red-500/5 p-3"
                          >
                            <AlertCircle
                              size={17}
                              className="mt-0.5 shrink-0 text-red-500"
                            />

                            <p className="text-sm leading-relaxed text-slate-500">
                              {item}
                            </p>
                          </div>
                        ),
                      )
                    ) : (
                      <EmptyState message="No pre-auction weaknesses are available." />
                    )}
                  </div>
                </Card>
              </div>

              <Card>
                <SectionHeading
                  title="Complete Pre-Auction Squad"
                  description={`${verifiedSquadCounts.before.total} retained and incoming traded players`}
                  icon={Users}
                />

                <PlayerTable
                  players={
                    report.before_auction_assessment.players
                  }
                  theme={theme}
                />
              </Card>
            </div>
          )}

          {/* AUCTION IMPACT */}

          {activeTab === 'auction' && (
            <div className="space-y-7">
              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                  label="Total Purchases"
                  value={report.auction_assessment.total_purchases}
                  description="Auction acquisitions"
                  icon={ShoppingBag}
                  color="#F59E0B"
                />

                <MetricCard
                  label="Departments Improved"
                  value={summary.departments_improved.length}
                  description="Departments with added players"
                  icon={TrendingUp}
                  color="#10B981"
                />

                <MetricCard
                  label="Gaps Addressed"
                  value={report.auction_assessment.gaps_addressed.length}
                  description="Purchases into previously short departments"
                  icon={Target}
                  color="#3B82F6"
                />
              </div>

              <Card>
                <SectionHeading
                  title="Auction Acquisition Impact"
                  description="How each purchase changed the squad structure"
                  icon={ShoppingBag}
                />

                <div className="space-y-4">
                  {teamData.manual_auction_purchases.length > 0 ? (
                    teamData.manual_auction_purchases.map((purchase, index) => {
                      const player = acquisitionImpact.find(
                        (item) => item.player_name.toLowerCase() === purchase.player_name.toLowerCase(),
                      )

                      return (
                      <div
                        key={`${purchase.player_name}-${index}`}
                        className="rounded-xl border border-slate-500/15 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-bold">
                              {purchase.player_name}
                            </h3>

                            <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
                              <span>{purchase.role}</span>
                              <>
                                <span>·</span>
                                <span>{purchase.country ?? 'Indian'}</span>
                              </>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                player?.addresses_gap
                                  ? 'bg-emerald-500/10 text-emerald-500'
                                  : 'bg-blue-500/10 text-blue-500'
                              }`}
                            >
                              {player?.addresses_gap ? 'Addresses Gap' : 'Adds Depth'}
                            </span>
                            <span className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-500">
                              Sold: {purchase.sold_price}
                            </span>
                          </div>
                        </div>

                        {player && (
                          <>
                            <p className="mt-3 text-sm leading-relaxed text-slate-500">
                              {player.contribution}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span>Department: {player.before_role_count} → {player.after_role_count}</span>
                            </div>
                          </>
                        )}
                      </div>
                      )
                    })
                  ) : (
                    <EmptyState message="No auction acquisitions are available." />
                  )}
                </div>
              </Card>

              <Card>
                <SectionHeading
                  title="Role Changes After Auction"
                  description="The exact impact of auction purchases on department counts"
                  icon={BarChart3}
                />

                {report.role_changes.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-137.5 text-sm">
                      <thead>
                        <tr className="border-b border-slate-500/15 text-left text-slate-500">
                          <th className="py-3">Department</th>
                          <th className="py-3">Before</th>
                          <th className="py-3">After</th>
                          <th className="py-3">Target</th>
                          <th className="py-3">Change</th>
                        </tr>
                      </thead>

                      <tbody>
                        {report.role_changes.map((item, index) => (
                          <tr
                            key={`${item.role}-${index}`}
                            className="border-b border-slate-500/10 last:border-0"
                          >
                            <td className="py-4 font-semibold">
                              {item.role}
                            </td>

                            <td className="py-4">
                              {item.before}
                            </td>

                            <td className="py-4 font-bold">
                              {item.after}
                            </td>

                            <td className="py-4 text-slate-500">
                              {item.target}
                            </td>

                            <td
                              className={`py-4 font-bold ${
                                item.change > 0
                                  ? 'text-emerald-500'
                                  : 'text-slate-500'
                              }`}
                            >
                              {item.change > 0
                                ? `+${item.change}`
                                : item.change}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState message="Role change data is not available." />
                )}
              </Card>
            </div>
          )}

          {/* AFTER AUCTION */}

          {activeTab === 'after' && (
            <div className="space-y-7">
              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                  label="Final Squad"
                  value={verifiedSquadCounts.after.total}
                  description="Total squad members"
                  icon={Users}
                />

                <MetricCard
                  label="Remaining Squad Slots"
                  value={Math.max(0, 25 - verifiedSquadCounts.after.total)}
                  description="Against configured limit of 25"
                  icon={Target}
                  color="#F59E0B"
                />

                <MetricCard
                  label="Overseas Players"
                  value={verifiedSquadCounts.after.overseas}
                  description={`${verifiedSquadCounts.after.overseas} of 8 overseas slots used`}
                  icon={Users}
                  color="#A78BFA"
                />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <Card>
                  <SectionHeading
                    title="Final Department Assessment"
                    description="Post-auction role coverage"
                    icon={ShieldCheck}
                  />

                  <DepartmentAnalysis
                    ratings={getDepartmentRatingsFromPlayers(
                      report.after_auction_assessment.department_ratings,
                      report.after_auction_assessment.players,
                    )}
                  />
                </Card>

                <Card>
                  <SectionHeading
                    title="Remaining Weaknesses"
                    description="Role shortages after the auction"
                    icon={AlertTriangle}
                  />

                  {remainingGaps.length > 0 ? (
                    <div className="space-y-3">
                      {remainingGaps.map((gap, index) => (
                        <div
                          key={`${gap.role}-${index}`}
                          className="rounded-xl bg-red-500/5 p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              {gap.role}
                            </span>

                            <span className="text-sm font-bold text-red-500">
                              Short by {gap.after_shortage}
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            Current: {gap.after} · Reference target:{' '}
                            {gap.target}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState message="All departments meet their configured reference targets." />
                  )}
                </Card>
              </div>

              <Card>
                <SectionHeading
                  title="Complete Post-Auction Squad"
                  description={`${verifiedSquadCounts.after.total} players including auction acquisitions`}
                  icon={Users}
                />

                <PlayerTable
                  players={
                    report.after_auction_assessment.players
                  }
                  theme={theme}
                />
              </Card>
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className="border-t border-slate-500/15 px-5 py-3 sm:px-6">
          <p className="text-xs leading-relaxed text-slate-500">
            Scores measure structural squad balance using the available
            dataset. They do not represent individual player quality,
            current form, fitness or match performance.
          </p>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// MAIN SWOT PAGE
// ============================================================

export default function SWOTAnalysis({
  theme,
}: {
  theme: Theme
}) {
  const [selectedTeam, setSelectedTeam] = useState('CSK')
  const [reportTeam, setReportTeam] = useState<string | null>(null)

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<SWOTAnalysisResponse>({
    queryKey: ['swot-analysis', 'verified-overseas-counts-v4'],

    queryFn: async () => {
      const response = await analyticsAPI.getSwotAnalysis()
      return normalizeResponse(response)
    },

    staleTime: 0,
    gcTime: 300_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    retry: 1,
  })

  const selectedTeamData = useMemo(() => {
    return data?.teams.find(
      (team) => team.team === selectedTeam,
    )
  }, [data, selectedTeam])

  const selectedReportTeam = useMemo(() => {
    return data?.teams.find(
      (team) => team.team === reportTeam,
    )
  }, [data, reportTeam])

  const rankings = data?.rankings ?? []

  // Improvement is always calculated from the displayed before/after scores.
  const getTeamScoreImprovement = (team: NonNullable<typeof data>['teams'][number]) =>
    Number((team.after_auction.balance_score - team.before_auction.balance_score).toFixed(1))

  const biggestImprovements = (data?.teams ?? [])
    .map((team) => ({ team: team.team, balance_improvement: getTeamScoreImprovement(team) }))
    .filter((item) => item.balance_improvement > 0)
    .sort((a, b) => b.balance_improvement - a.balance_improvement)
    .slice(0, 5)

  const teamColor =
    TEAM_COLORS[selectedTeam] ?? '#3B82F6'

  const isDark = theme === 'dark'

  const pageText = isDark
    ? 'text-slate-100'
    : 'text-slate-900'

  const mutedText = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const pageBackground = isDark
    ? 'bg-[#0B1120]'
    : 'bg-slate-50'

  // ----------------------------------------------------------
  // LOADING
  // ----------------------------------------------------------

  if (isLoading) {
    return (
      <div
        className={`flex min-h-[70vh] flex-col items-center justify-center ${pageText}`}
      >
        <LoaderCircle
          size={38}
          className="animate-spin text-blue-500"
        />

        <p className="mt-4 font-semibold">
          Loading IPL squad intelligence...
        </p>

        <p className={`mt-2 text-sm ${mutedText}`}>
          Analysing all 10 teams
        </p>
      </div>
    )
  }

  // ----------------------------------------------------------
  // ERROR
  // ----------------------------------------------------------

  if (isError || !data) {
    return (
      <div
        className={`flex min-h-[70vh] flex-col items-center justify-center px-6 text-center ${pageText}`}
      >
        <div className="rounded-2xl bg-red-500/10 p-4 text-red-500">
          <AlertCircle size={32} />
        </div>

        <h2 className="mt-5 text-xl font-bold">
          Unable to load SWOT analysis
        </h2>

        <p className={`mt-2 max-w-lg text-sm ${mutedText}`}>
          The backend could not provide the squad analysis.
          Please check that the updated API is running.
        </p>

        <p className="mt-2 max-w-lg wrap-break-word text-xs text-red-400">
          {error instanceof Error
            ? error.message
            : 'Unknown API error'}
        </p>

        <button
          onClick={() => refetch()}
          className="mt-6 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <RefreshCw size={16} />
          Retry
        </button>
      </div>
    )
  }

  const overview = data.overview
  const verifiedBeforeTotal = TEAM_ORDER.reduce(
    (sum, team) => sum + getVerifiedSquadCounts(team).before.total,
    0,
  )
  const verifiedAfterTotal = TEAM_ORDER.reduce(
    (sum, team) => sum + getVerifiedSquadCounts(team).after.total,
    0,
  )
  const allPreAuctionPlayers = data.teams.flatMap((team) =>
    team.before_auction.players,
  )
  const uniquePreAuctionPlayers = new Map<string, Player>()
  allPreAuctionPlayers.forEach((player) => {
    const key = canonicalPlayerKey(player.player_name)
    const existing = uniquePreAuctionPlayers.get(key)
    const isTraded = /\(T\)\s*$/i.test(player.player_name) ||
      String(player.source ?? '').toLowerCase().includes('trad') ||
      Boolean(player.previous_team)
    if (!existing || (isTraded && !String(existing.source).toLowerCase().includes('trad'))) {
      uniquePreAuctionPlayers.set(key, player)
    }
  })
  const tradedPlayersTotal = Array.from(uniquePreAuctionPlayers.values()).filter((player) =>
    /\(T\)\s*$/i.test(player.player_name) ||
    String(player.source ?? '').toLowerCase().includes('trad') ||
    Boolean(player.previous_team),
  ).length
  const retainedPlayersTotal = Math.max(0, verifiedBeforeTotal - tradedPlayersTotal)

  // ----------------------------------------------------------
  // MAIN PAGE
  // ----------------------------------------------------------

  return (
    <div
      className={`min-h-screen w-full min-w-0 space-y-6 overflow-x-hidden p-3 sm:space-y-8 sm:p-6 lg:p-8 ${pageBackground} ${pageText}`}
    >
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="rounded-lg bg-blue-500/10 p-2 text-blue-500">
              <Shield size={17} />
            </div>

            <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-500">
              CricketIntel Intelligence
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight sm:text-4xl">
            Squad SWOT Analysis
          </h1>

          <p
            className={`mt-2 max-w-2xl text-sm leading-relaxed ${mutedText}`}
          >
            Compare IPL 2027 squads before and after the auction.
            Explore role balance, auction impact, strengths and
            remaining gaps.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 rounded-xl border border-slate-500/20 px-4 py-3 text-sm font-semibold transition hover:bg-slate-500/10 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isFetching ? 'animate-spin' : ''}
            />

            Refresh
          </button>

          <button
            onClick={() => setReportTeam(selectedTeam)}
            disabled={!selectedTeamData}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-50"
          >
            <Sparkles size={16} />
            Analyse Team
          </button>
        </div>
      </div>

      {/* TEAM SELECTOR */}

      <div className="rounded-2xl border border-slate-500/15 bg-slate-500/[0.035] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">
              Select IPL Team
            </h3>

            <p className={`mt-1 text-xs ${mutedText}`}>
              Choose a franchise to explore its squad analysis.
            </p>
          </div>

          <span className="text-xs font-semibold text-slate-500">
            {TEAM_ORDER.length} Teams
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2">
          {TEAM_ORDER.map((team) => {
            const color = TEAM_COLORS[team]
            const isSelected = selectedTeam === team

            return (
              <button
                key={team}
                onClick={() => setSelectedTeam(team)}
                aria-pressed={isSelected}
                aria-label={`Select ${TEAM_NAMES[team]}`}
                title={TEAM_NAMES[team]}
                className="flex min-h-10 min-w-0 items-center justify-center rounded-xl border px-1.5 py-2.5 text-xs font-black transition-all duration-200 hover:-translate-y-0.5 sm:min-h-12 sm:px-2 sm:py-3 sm:text-sm"
                style={{
                  color,
                  backgroundColor: isSelected
                    ? `${color}25`
                    : `${color}08`,
                  borderColor: isSelected
                    ? color
                    : `${color}35`,
                  boxShadow: isSelected
                    ? `0 0 0 1px ${color}50`
                    : 'none',
                }}
              >
                {team}
              </button>
            )
          })}
        </div>
      </div>

      {/* IPL OVERVIEW */}

      <section>
        <SectionHeading
          title="IPL 2027 Overview"
          description="Overall squad changes across all ten franchises"
          icon={Activity}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <MetricCard
            label="Total Teams"
            value={TEAM_ORDER.length}
            description="Participating franchises"
            icon={Shield}
            color="#3B82F6"
          />
          <MetricCard
            label="Retained Players"
            value={retainedPlayersTotal}
            description="Players retained by their original teams"
            icon={Users}
            color="#94A3B8"
          />
          <MetricCard
            label="Traded Players"
            value={tradedPlayersTotal}
            description="Incoming traded players across all teams"
            icon={Activity}
            color="#8B5CF6"
          />
          <MetricCard
            label="Auction Purchases"
            value={overview.total_auction_purchases}
            description="Sold players across all teams"
            icon={ShoppingBag}
            color="#F59E0B"
          />
          <MetricCard
            label="Final Squad Members"
            value={verifiedAfterTotal}
            description={`Calculated post-auction total (${verifiedAfterTotal} across 10 teams)`}
            icon={Users}
            color="#10B981"
          />
        </div>
      </section>

      {/* ROLE-BY-ROLE LEADERS & LAGGARDS */}

      <section>
        <SectionHeading
          title="Role-by-Role Leaders & Laggards"
          description="Cricketing assessment of the strongest units across IPL 2027"
          icon={Crown}
        />

        {data.role_by_role_leaders.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.role_by_role_leaders.map((item, index) => (
              <Card
                key={`${item.title}-${index}`}
                className="relative overflow-hidden"
              >
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-500/5 blur-2xl" />

                <div className="relative">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-500">
                      <Crown size={19} />
                    </div>

                    <span className="text-xs font-bold text-slate-500">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="text-base font-black">
                    {item.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.teams.map((team) => (
                      <button
                        key={team}
                        onClick={() => setSelectedTeam(team)}
                        className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition hover:bg-slate-500/10"
                        style={{
                          borderColor: `${
                            TEAM_COLORS[team] ?? '#64748B'
                          }50`,
                          color:
                            TEAM_COLORS[team] ?? '#64748B',
                        }}
                      >
                        <TeamBadge team={team} />
                      </button>
                    ))}
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState message="Role-by-role assessments are not available from the backend." />
        )}
      </section>

      {/* SELECTED TEAM */}

      {selectedTeamData ? (
        <section className="space-y-5">
          <div
            className="relative overflow-hidden rounded-3xl border border-slate-500/15 p-6 sm:p-8"
            style={{
              background: `linear-gradient(120deg, ${teamColor}17, transparent 65%)`,
            }}
          >
            <div
              className="absolute -right-10 -top-20 h-64 w-64 rounded-full blur-3xl"
              style={{
                backgroundColor: `${teamColor}12`,
              }}
            />

            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex items-center gap-4">
                <TeamBadge
                  team={selectedTeam}
                  size="large"
                />

                <div>
                  <p
                    className={`text-xs font-bold uppercase tracking-widest ${mutedText}`}
                  >
                    Selected Franchise
                  </p>

                  <h2 className="mt-1 text-2xl font-black sm:text-3xl">
                    {TEAM_NAMES[selectedTeam] ?? selectedTeam}
                  </h2>

                  <p className={`mt-1 text-sm ${mutedText}`}>
                    IPL 2027 Squad Assessment
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 px-5 py-3">
                  <p className={`text-xs ${mutedText}`}>
                    Before Auction
                  </p>

                  <p className="mt-1 text-xl font-black">
                    {formatScore(
                      selectedTeamData.before_auction.balance_score,
                    )}

                    <span className="ml-1 text-xs font-normal text-slate-500">
                      /10
                    </span>
                  </p>
                </div>

                <div className={`rounded-xl border px-5 py-3 ${getAfterAuctionTone(selectedTeamData.before_auction.balance_score, selectedTeamData.after_auction.balance_score) === 'positive' ? 'border-emerald-500/30 bg-emerald-500/10' : getAfterAuctionTone(selectedTeamData.before_auction.balance_score, selectedTeamData.after_auction.balance_score) === 'negative' ? 'border-red-500/30 bg-red-500/10' : 'border-slate-500/15 bg-slate-500/5'}`}>
                  <p className={`text-xs ${getAfterAuctionTone(selectedTeamData.before_auction.balance_score, selectedTeamData.after_auction.balance_score) === 'positive' ? 'text-emerald-600 dark:text-emerald-400' : getAfterAuctionTone(selectedTeamData.before_auction.balance_score, selectedTeamData.after_auction.balance_score) === 'negative' ? 'text-red-600 dark:text-red-400' : mutedText}`}>
                    After Auction · {getScoreRating(selectedTeamData.after_auction.balance_score)}
                  </p>

                  <p className={`mt-1 text-xl font-black ${getAfterAuctionTone(selectedTeamData.before_auction.balance_score, selectedTeamData.after_auction.balance_score) === 'positive' ? 'text-emerald-600 dark:text-emerald-400' : getAfterAuctionTone(selectedTeamData.before_auction.balance_score, selectedTeamData.after_auction.balance_score) === 'negative' ? 'text-red-600 dark:text-red-400' : ''}`}>
                    {formatScore(
                      selectedTeamData.after_auction.balance_score,
                    )}

                    <span className="ml-1 text-xs font-normal text-slate-500">
                      /10
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 px-5 py-3">
                  <p className={`text-xs ${mutedText}`}>
                    Improvement
                  </p>

                  <p
                    className={`mt-1 text-xl font-black ${getImprovementColor(
                      getTeamScoreImprovement(selectedTeamData),
                    )}`}
                  >
                    {getTeamScoreImprovement(selectedTeamData) > 0
                      ? '+'
                      : ''}

                    {formatScore(
                      getTeamScoreImprovement(selectedTeamData),
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* TEAM COMPOSITION */}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Final Squad Size"
              value={
                getVerifiedSquadCounts(selectedTeam).after.total
              }
              description="Players after auction"
              icon={Users}
              color={teamColor}
            />

            <MetricCard
              label="Indian Players"
              value={
                getVerifiedSquadCounts(selectedTeam).after.total -
                getVerifiedSquadCounts(selectedTeam).after.overseas
              }
              description="Indian squad members"
              icon={Users}
              color="#3B82F6"
            />

            <MetricCard
              label="Overseas Players"
              value={
                getVerifiedSquadCounts(selectedTeam).after.overseas
              }
              description="Overseas squad members"
              icon={Users}
              color="#A78BFA"
            />

            <MetricCard
              label="Auction Purchases"
              value={selectedTeamData.auction_buy_count}
              description="New auction acquisitions"
              icon={ShoppingBag}
              color="#F59E0B"
            />
          </div>

          {/* MANUAL DEPARTMENT ASSESSMENT */}

          <DepartmentVerdictCard
            assessment={
              selectedTeamData.manual_department_assessment
            }
          />

          {/* BEFORE VS AFTER */}

          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <SectionHeading
                title="Before Auction"
                description="Pre-auction squad composition"
                icon={Shield}
              />

              <div className="mb-5 flex items-center justify-between">
                <span className={`text-sm ${mutedText}`}>
                  Total Players
                </span>

                <span className="text-2xl font-black">
                  {
                    getVerifiedSquadCounts(selectedTeam).before.total
                  }
                </span>
              </div>

              <div className="space-y-4">
                {ROLE_ORDER.map((role) => {
                  // Use the exact same player records as the Analyze Team
                  // pre-auction Department Assessment.
                  const beforeRoleCounts = getPrimaryRoleCounts(
                    selectedTeamData.report.before_auction_assessment.players,
                  )
                  const count = beforeRoleCounts[role] ?? 0

                  return (
                    <div key={role}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span>{role}</span>

                        <span className="font-bold">
                          {count}
                        </span>
                      </div>

                      <ProgressBar
                        value={(count / 8) * 100}
                        color={ROLE_COLORS[role]}
                      />
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card>
              <SectionHeading
                title="After Auction"
                description="Final squad composition"
                icon={ShieldCheck}
              />

              <div className="mb-5 flex items-center justify-between">
                <span className={`text-sm ${mutedText}`}>
                  Total Players
                </span>

                <span className="text-2xl font-black">
                  {
                    getVerifiedSquadCounts(selectedTeam).after.total
                  }
                </span>
              </div>

              <div className="space-y-4">
                {ROLE_ORDER.map((role) => {
                  // Use the exact same player records and primary-role
                  // assignment as the Analyze Team post-auction assessment.
                  const afterRoleCounts = getPrimaryRoleCounts(
                    selectedTeamData.report.after_auction_assessment.players,
                  )
                  const count = afterRoleCounts[role] ?? 0

                  return (
                    <div key={role}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span>{role}</span>

                        <span className="font-bold">
                          {count}
                        </span>
                      </div>

                      <ProgressBar
                        value={(count / 8) * 100}
                        color={ROLE_COLORS[role]}
                      />
                    </div>
                  )
                })}
              </div>
            </Card>
          </div>

          {/* MANUAL AUCTION PURCHASES */}

          <Card>
            <SectionHeading
              title="Auction Acquisitions"
              description="Manually verified auction purchase details"
              icon={ShoppingBag}
            />

            {selectedTeamData.manual_auction_purchases.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-125 text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-500/15 text-slate-500">
                      <th className="px-3 py-3">Player</th>
                      <th className="px-3 py-3">Role</th>
                      <th className="px-3 py-3">Nationality</th>
                      <th className="px-3 py-3">Sold Price</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedTeamData.manual_auction_purchases.map(
                      (player, index) => (
                        <tr
                          key={`${player.player_name}-${index}`}
                          className="border-b border-slate-500/10 last:border-0"
                        >
                          <td className="px-3 py-3 font-semibold">
                            {player.player_name}
                          </td>

                          <td className="px-3 py-3 text-slate-500">
                            {player.role}
                          </td>

                          <td className="px-3 py-3">
                            <span className={player.country === 'Overseas' ? 'rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-500' : 'rounded-lg bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-500'}>
                              {player.country ?? 'Indian'}
                            </span>
                          </td>

                          <td className="px-3 py-3 font-bold text-amber-500">
                            {player.sold_price}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState message="No manual auction purchase records are available." />
            )}
          </Card>

          {/* REPORT BUTTON */}

          <div className="flex justify-center">
            <button
              onClick={() => setReportTeam(selectedTeam)}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Sparkles size={17} />
              Open Detailed Team Report
              <ArrowRight size={17} />
            </button>
          </div>
        </section>
      ) : (
        <EmptyState
          message={`No SWOT team data is available for ${selectedTeam}.`}
        />
      )}

      {/* TEAM RANKINGS */}

      <section>
        <SectionHeading
          title="IPL Team Rankings"
          description="Teams ranked by their calculated post-auction structural balance"
          icon={Crown}
        />

        <Card className="overflow-hidden">
          {rankings.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-187.5 text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-500/15 text-slate-500">
                    <th className="px-4 py-4">Rank</th>
                    <th className="px-4 py-4">Team</th>
                    <th className="px-4 py-4">Squad</th>
                    <th className="px-4 py-4">Balance Score</th>
                    <th className="px-4 py-4">Improvement</th>
                    <th className="px-4 py-4">Rating</th>
                    <th className="px-4 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {rankings.map((ranking) => {
                    const teamData = data?.teams.find((team) => team.team === ranking.team)
                    const improvement = teamData ? getTeamScoreImprovement(teamData) : 0
                    return (
                    <tr
                      key={ranking.team}
                      className={`border-b border-slate-500/10 transition hover:bg-slate-500/5 ${
                        selectedTeam === ranking.team
                          ? 'bg-blue-500/5'
                          : ''
                      }`}
                    >
                      <td className="px-4 py-4">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-500/10 font-bold">
                          {ranking.rank}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <TeamBadge team={ranking.team} />

                          <div>
                            <p className="font-bold">
                              {ranking.team}
                            </p>

                            <p className="text-xs text-slate-500">
                              {TEAM_NAMES[ranking.team] ??
                                ranking.team}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 font-semibold">
                        {getVerifiedSquadCounts(ranking.team).after.total}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-black">
                            {formatScore(ranking.balance_score)}
                          </span>

                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-500/10">
                            <div
                              className="h-full rounded-full bg-blue-500"
                              style={{
                                width: `${
                                  ranking.balance_score * 10
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td
                        className={`px-4 py-4 font-bold ${getImprovementColor(improvement)}`}
                      >
                        {improvement > 0 ? '+' : ''}
                        {formatScore(improvement)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${getRatingColor(
                            ranking.balance_rating,
                          )}`}
                        >
                          {ranking.balance_rating}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          onClick={() => {
                            setSelectedTeam(ranking.team)
                            setReportTeam(ranking.team)
                          }}
                          className="flex items-center gap-1.5 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-bold text-blue-500 transition hover:bg-blue-500/20"
                        >
                          Analyse
                          <ArrowUpRight size={14} />
                        </button>
                      </td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="Team ranking data is not available." />
          )}
        </Card>
      </section>

      {/* BIGGEST IMPROVEMENTS */}

      <section>
        <SectionHeading
          title="Biggest Structural Improvements"
          description="Teams with the largest increase in structural balance score"
          icon={TrendingUp}
        />

        {biggestImprovements.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {biggestImprovements.map((item, index) => (
              <button
                key={item.team}
                onClick={() => {
                  setSelectedTeam(item.team)
                  setReportTeam(item.team)
                }}
                className="rounded-2xl border border-slate-500/15 bg-slate-500/[0.035] p-5 text-left transition hover:-translate-y-1 hover:border-blue-500/40"
              >
                <div className="flex items-center justify-between">
                  <TeamBadge team={item.team} />

                  {index === 0 && (
                    <Crown
                      size={18}
                      className="text-amber-500"
                    />
                  )}
                </div>

                <p className="mt-4 font-bold">
                  {TEAM_NAMES[item.team] ?? item.team}
                </p>

                <p className={`mt-2 text-2xl font-black ${getImprovementColor(item.balance_improvement)}`}>
                  {item.balance_improvement > 0 ? '+' : ''}{formatScore(item.balance_improvement)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Balance improvement
                </p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState message="Structural improvement data is not available." />
        )}
      </section>

      {/* METHODOLOGY */}

      <Card>
        <SectionHeading
          title="Scoring Methodology & Data Limitations"
          description="How CricketIntel evaluates squad structure"
          icon={Lightbulb}
        />

        <div className="space-y-4">
          <div className="rounded-xl bg-blue-500/5 p-4">
            <div className="mb-2 flex items-center gap-2 font-bold text-blue-500">
              <CheckCircle2 size={17} />
              Before Auction
            </div>

            <p className="text-sm leading-relaxed text-slate-500">
              {data.methodology.before_auction ||
                'Methodology information is not available.'}
            </p>
          </div>

          <div className="rounded-xl bg-emerald-500/5 p-4">
            <div className="mb-2 flex items-center gap-2 font-bold text-emerald-500">
              <CheckCircle2 size={17} />
              After Auction
            </div>

            <p className="text-sm leading-relaxed text-slate-500">
              {data.methodology.after_auction ||
                'Methodology information is not available.'}
            </p>
          </div>

          <div className="rounded-xl bg-amber-500/5 p-4">
            <div className="mb-2 flex items-center gap-2 font-bold text-amber-500">
              <AlertTriangle size={17} />
              Scoring Limitations
            </div>

            <p className="text-sm leading-relaxed text-slate-500">
              {data.methodology.rating_note ||
                'Scoring limitations are not available.'}
            </p>
          </div>

          <div className="rounded-xl bg-red-500/5 p-4">
            <div className="mb-2 flex items-center gap-2 font-bold text-red-500">
              <AlertCircle size={17} />
              Available Data Limitations
            </div>

            <p className="text-sm leading-relaxed text-slate-500">
              {data.methodology.data_limitations ||
                'Data limitation information is not available.'}
            </p>
          </div>
        </div>
      </Card>

      {/* DETAILED REPORT MODAL */}

      {selectedReportTeam && (
        <TeamReportModal
          teamData={selectedReportTeam}
          theme={theme}
          onClose={() => setReportTeam(null)}
        />
      )}
    </div>
  )
}