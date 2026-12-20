import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import {
  Target,
  Shield,
  Crosshair,
  Zap,
  CircleDot,
  Users,
  Globe,
  Wallet,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ChevronRight,
  UserRound,
  ChartNoAxesCombined,
  ClipboardList,
} from 'lucide-react'

import { playerAPI } from '../services/api'

type Theme = 'dark' | 'light'

interface AuctionInsightsProps {
  theme: Theme
}

interface PlayerRecord {
  team: string
  player_name: string
  status: string
  salary: number
  player_type: string
}

interface TeamPlayersResponse {
  team_short: string
  team_name: string
  total_players: number
  retained_players: number
  released_players: number
  players: PlayerRecord[]
}

interface RoleRequirement {
  role: string
  priority: 'Critical' | 'High' | 'Medium'
  reason: string
  icon: typeof Target
}

interface TeamInsight {
  team: string
  name: string
  overview: string
  strengths: string[]
  requirements: RoleRequirement[]
  auctionStrategy: string
  budgetStrategy: string
  outlook: string
}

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

const TEAM_INSIGHTS: TeamInsight[] = [
  {
    team: 'CSK',
    name: 'Chennai Super Kings',

    overview:
      'CSK have a strong batting core featuring Ruturaj Gaikwad, Sanju Samson, Shivam Dube and Dewald Brevis. Their priority should be improving pace-bowling depth and maintaining reliable finishing options.',

    strengths: [
      'Strong top-order foundation',
      'Multiple wicketkeeping options',
      'Quality spin-bowling resources',
      'Power-hitting in the middle order',
    ],

    requirements: [
      {
        role: 'Specialist death-over fast bowler',
        priority: 'Critical',
        reason:
          'CSK should add a dependable bowler who can execute yorkers, slower balls and defensive plans in overs 16–20.',
        icon: Crosshair,
      },
      {
        role: 'Indian pace-bowling backup',
        priority: 'High',
        reason:
          'Additional Indian pace depth would improve rotation and provide injury cover during a long season.',
        icon: Shield,
      },
      {
        role: 'Reliable middle-order finisher',
        priority: 'Medium',
        reason:
          'Dube, Brevis and Livingstone provide power. Another consistent finisher would improve batting flexibility.',
        icon: Zap,
      },
    ],

    auctionStrategy:
      'Prioritise a specialist death bowler before spending heavily on another batter. Look for domestic pace depth.',

    budgetStrategy:
      'Use the available purse selectively. Avoid spending too much on roles already covered by the retained core.',

    outlook:
      'A reasonably balanced squad, but specialist death bowling should be a major auction consideration.',
  },

  {
    team: 'DC',
    name: 'Delhi Capitals',

    overview:
      'Delhi have a strong batting and wicketkeeping combination with KL Rahul, Prithvi Shaw, Rishabh Pant, David Miller and Tristan Stubbs. Their squad has room for additional bowling depth.',

    strengths: [
      'Multiple top-order batting options',
      'Strong wicketkeeping choices',
      'Experienced middle-order batters',
      'Axar Patel provides all-round balance',
    ],

    requirements: [
      {
        role: 'Overseas strike fast bowler',
        priority: 'Critical',
        reason:
          'A reliable overseas fast bowler can provide wicket-taking ability and support the existing Indian bowling attack.',
        icon: Crosshair,
      },
      {
        role: 'Death-over specialist',
        priority: 'High',
        reason:
          'Delhi should strengthen their ability to defend totals during the final overs.',
        icon: Shield,
      },
      {
        role: 'Spin-bowling backup',
        priority: 'Medium',
        reason:
          'Additional spin depth would provide more combinations across different pitches.',
        icon: CircleDot,
      },
    ],

    auctionStrategy:
      'Use the available squad positions to strengthen pace bowling while maintaining batting depth.',

    budgetStrategy:
      'With a relatively large purse, DC can compete for a high-quality overseas fast bowler.',

    outlook:
      'A strong batting foundation with an opportunity to improve bowling balance.',
  },

  {
    team: 'GT',
    name: 'Gujarat Titans',

    overview:
      'GT have an established top order featuring Shubman Gill, Sai Sudharsan and Jos Buttler. Rashid Khan, Rabada, Siraj and Prasidh Krishna provide a strong bowling foundation.',

    strengths: [
      'Strong opening and top-order options',
      'Quality wicketkeeping choices',
      'Experienced fast-bowling attack',
      'High-quality spin bowling',
    ],

    requirements: [
      {
        role: 'Reliable lower-middle-order finisher',
        priority: 'Critical',
        reason:
          'GT should strengthen their finishing options so the team can accelerate consistently in the final overs.',
        icon: Zap,
      },
      {
        role: 'Indian pace backup',
        priority: 'High',
        reason:
          'Additional domestic fast-bowling depth would help manage workload and provide injury cover.',
        icon: Shield,
      },
      {
        role: 'Flexible batting backup',
        priority: 'Medium',
        reason:
          'A batter capable of covering multiple positions would improve squad flexibility.',
        icon: UserRound,
      },
    ],

    auctionStrategy:
      'Focus on value purchases and specific role requirements rather than unnecessary squad expansion.',

    budgetStrategy:
      'GT have a limited purse and only three squad positions available. Every purchase needs to address a clear requirement.',

    outlook:
      'A strong core with limited auction flexibility. Finishing depth is an important consideration.',
  },

  {
    team: 'KKR',
    name: 'Kolkata Knight Riders',

    overview:
      'KKR have power hitters such as Rinku Singh, Cameron Green, Rovman Powell and Finn Allen, alongside spin options Sunil Narine and Varun Chakravarthy.',

    strengths: [
      'Strong power-hitting options',
      'Quality spin-bowling combination',
      'Multiple overseas batting options',
      'Useful all-rounders',
    ],

    requirements: [
      {
        role: 'Specialist death-over fast bowler',
        priority: 'Critical',
        reason:
          'KKR should target a dependable death bowler who can complement their existing pace resources.',
        icon: Crosshair,
      },
      {
        role: 'Indian fast-bowling backup',
        priority: 'High',
        reason:
          'More domestic pace depth would improve rotation and reduce dependence on a small group of bowlers.',
        icon: Shield,
      },
      {
        role: 'Top-order wicketkeeper-batter backup',
        priority: 'High',
        reason:
          'Tim Seifert and Finn Allen provide options, but another dependable batting and wicketkeeping alternative could improve flexibility.',
        icon: Users,
      },
    ],

    auctionStrategy:
      'Prioritise a quality fast bowler. Avoid over-investing in overseas power hitters when the batting group already has several options.',

    budgetStrategy:
      'A substantial purse allows KKR to compete for specialist bowling talent while filling remaining squad positions.',

    outlook:
      'A powerful batting and spin combination. Pace-bowling depth is a key area to strengthen.',
  },

  {
    team: 'LSG',
    name: 'Lucknow Super Giants',

    overview:
      'LSG have a flexible batting group with Mitchell Marsh, Aiden Markram, Nicholas Pooran, Josh Inglis and Ayush Badoni. Kuldeep Yadav adds an important spin option.',

    strengths: [
      'Strong middle-order power',
      'Multiple wicketkeeping options',
      'Several all-rounders',
      'Quality spin-bowling option',
    ],

    requirements: [
      {
        role: 'Powerplay fast bowler',
        priority: 'Critical',
        reason:
          'LSG should target a reliable new-ball bowler who can generate early wickets and control the powerplay.',
        icon: Crosshair,
      },
      {
        role: 'Death-over fast bowler',
        priority: 'Critical',
        reason:
          'A specialist death bowler would improve the attack during the final overs and provide better bowling combinations.',
        icon: Shield,
      },
      {
        role: 'Indian top-order batting backup',
        priority: 'High',
        reason:
          'Additional domestic batting depth would provide cover and reduce dependence on overseas batting combinations.',
        icon: UserRound,
      },
    ],

    auctionStrategy:
      'Use the large purse to acquire quality fast bowlers and build a dependable bowling attack.',

    budgetStrategy:
      'LSG have the highest available purse. They can be aggressive, but should prioritise specialist bowling roles.',

    outlook:
      'Strong auction flexibility. Improving the fast-bowling unit could significantly improve the squad balance.',
  },

  {
    team: 'MI',
    name: 'Mumbai Indians',

    overview:
      'Mumbai have a strong batting core featuring Rohit Sharma, Suryakumar Yadav, Tilak Varma, Quinton de Kock and Ryan Rickelton. Jasprit Bumrah and Arshdeep Singh provide quality pace options.',

    strengths: [
      'Strong top-order batting',
      'Multiple wicketkeeping options',
      'High-quality pace attack',
      'Several middle-order power hitters',
    ],

    requirements: [
      {
        role: 'Indian pace-bowling backup',
        priority: 'Critical',
        reason:
          'Additional domestic fast-bowling depth would provide workload management and cover for the frontline attack.',
        icon: Shield,
      },
      {
        role: 'Specialist spin bowler',
        priority: 'High',
        reason:
          'Mumbai should maintain sufficient spin options alongside Mitchell Santner and the existing squad resources.',
        icon: CircleDot,
      },
      {
        role: 'Indian finishing backup',
        priority: 'Medium',
        reason:
          'Another reliable domestic finisher would provide depth if overseas combinations change.',
        icon: Zap,
      },
    ],

    auctionStrategy:
      'Prioritise domestic bowling depth. Overseas positions should be used carefully because the retained overseas group is already substantial.',

    budgetStrategy:
      'With two overseas slots available, Mumbai should carefully balance domestic and overseas recruitment.',

    outlook:
      'A strong established core. Additional bowling depth is more important than adding another headline batter.',
  },

  {
    team: 'PBKS',
    name: 'Punjab Kings',

    overview:
      'Punjab have a flexible batting and all-rounder group featuring Shreyas Iyer, Shashank Singh, Hardik Pandya, Marcus Stoinis and Prabhsimran Singh. Yuzvendra Chahal leads their spin options.',

    strengths: [
      'Strong middle-order batting',
      'Several all-rounder options',
      'Multiple finishing options',
      'Established spin-bowling resource',
    ],

    requirements: [
      {
        role: 'Top-order batting backup',
        priority: 'High',
        reason:
          'Punjab should strengthen opening and top-order cover to maintain stability if their first-choice combination is unavailable.',
        icon: UserRound,
      },
      {
        role: 'Specialist death-over bowler',
        priority: 'Critical',
        reason:
          'A reliable death bowler would complement the existing pace resources and improve the ability to defend totals.',
        icon: Crosshair,
      },
      {
        role: 'Wicketkeeping backup',
        priority: 'Medium',
        reason:
          'Additional wicketkeeping depth would provide flexibility around Prabhsimran Singh and Vishnu Vinod.',
        icon: Users,
      },
    ],

    auctionStrategy:
      'Prioritise specialist bowling and reliable top-order cover instead of adding more all-rounders without a clear role.',

    budgetStrategy:
      'Use the available purse carefully and avoid expensive purchases that duplicate existing all-rounder strengths.',

    outlook:
      'A versatile squad that can improve further with specialist bowling and batting cover.',
  },

  {
    team: 'RR',
    name: 'Rajasthan Royals',

    overview:
      'Rajasthan have a strong Indian batting foundation with Yashasvi Jaiswal, Vaibhav Sooryavanshi, Riyan Parag and Dhruv Jurel. Ravindra Jadeja and Ravi Bishnoi add significant spin-bowling quality.',

    strengths: [
      'Strong Indian top-order batting',
      'Quality spin-bowling options',
      'Multiple wicketkeeping choices',
      'Experienced fast-bowling options',
    ],

    requirements: [
      {
        role: 'Middle-order finishing backup',
        priority: 'High',
        reason:
          'RR should strengthen their ability to accelerate in the final overs and maintain batting depth.',
        icon: Zap,
      },
      {
        role: 'Indian fast-bowling backup',
        priority: 'High',
        reason:
          'Additional domestic pace depth would provide insurance around their frontline fast bowlers.',
        icon: Shield,
      },
      {
        role: 'Overseas batting backup',
        priority: 'Medium',
        reason:
          'An additional overseas batting option could provide flexibility if the first-choice combination changes.',
        icon: Globe,
      },
    ],

    auctionStrategy:
      'Target a dependable finisher and domestic fast-bowling backup. Preserve flexibility in overseas selections.',

    budgetStrategy:
      'Balance spending across the middle order and pace resources instead of concentrating the purse on one role.',

    outlook:
      'A promising Indian core with opportunities to strengthen finishing and pace depth.',
  },

  {
    team: 'RCB',
    name: 'Royal Challengers Bengaluru',

    overview:
      'RCB have a strong batting lineup featuring Virat Kohli, Rajat Patidar, Phil Salt, Jitesh Sharma, Tim David and Venkatesh Iyer. Their bowling attack includes Josh Hazlewood and Bhuvneshwar Kumar.',

    strengths: [
      'Strong top-order batting',
      'Several finishing options',
      'Multiple wicketkeeping options',
      'Experienced fast-bowling resources',
    ],

    requirements: [
      {
        role: 'Indian death-over specialist',
        priority: 'Critical',
        reason:
          'A dependable Indian death bowler would improve the attack and provide greater flexibility around overseas selections.',
        icon: Crosshair,
      },
      {
        role: 'Spin-bowling backup',
        priority: 'High',
        reason:
          'Additional spin depth would improve options when conditions favour slower bowling.',
        icon: CircleDot,
      },
      {
        role: 'Domestic pace backup',
        priority: 'Medium',
        reason:
          'Additional Indian fast-bowling cover would reduce workload pressure on the existing pace attack.',
        icon: Shield,
      },
    ],

    auctionStrategy:
      'Prioritise Indian bowling options. The batting group already has considerable depth.',

    budgetStrategy:
      'RCB have a relatively limited purse and only one overseas slot. Focus on targeted domestic purchases.',

    outlook:
      'A powerful batting lineup. Indian bowling depth is a key area to improve.',
  },

  {
    team: 'SRH',
    name: 'Sunrisers Hyderabad',

    overview:
      'SRH have a powerful batting group with Abhishek Sharma, Ishan Kishan, Heinrich Klaasen and Nitish Kumar Reddy. The departure of Travis Head makes additional top-order flexibility an important consideration.',

    strengths: [
      'Explosive batting options',
      'Strong wicketkeeping resources',
      'Quality all-rounder options',
      'Several fast-bowling alternatives',
    ],

    requirements: [
      {
        role: 'Explosive overseas opening batter',
        priority: 'Critical',
        reason:
          'SRH should consider an overseas opener who can complement Abhishek Sharma following Travis Head’s departure.',
        icon: Zap,
      },
      {
        role: 'Spin-bowling specialist',
        priority: 'High',
        reason:
          'Additional specialist spin depth could improve the attack across different pitch conditions.',
        icon: CircleDot,
      },
      {
        role: 'Indian pace backup',
        priority: 'Medium',
        reason:
          'More domestic pace options would provide cover and improve bowling rotation.',
        icon: Shield,
      },
    ],

    auctionStrategy:
      'Find a suitable opening partner for Abhishek Sharma while maintaining a balanced overseas combination.',

    budgetStrategy:
      'The available purse provides flexibility to target a quality overseas opener and strengthen bowling depth.',

    outlook:
      'A dangerous batting core, but replacing the opening role vacated by Travis Head is an important strategic decision.',
  },
]

const PRIORITY_STYLES = {
  Critical: {
    text: 'text-red-500',
    background: 'bg-red-500/10',
    border: 'border-red-500/20',
  },
  High: {
    text: 'text-orange-500',
    background: 'bg-orange-500/10',
    border: 'border-orange-500/20',
  },
  Medium: {
    text: 'text-blue-500',
    background: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
}

export default function AuctionInsights({
  theme,
}: AuctionInsightsProps) {
  const isDark = theme === 'dark'

  const [selectedTeam, setSelectedTeam] = useState('CSK')

  const selectedInsight = useMemo(
    () =>
      TEAM_INSIGHTS.find(
        (team) => team.team === selectedTeam,
      ) ?? TEAM_INSIGHTS[0],
    [selectedTeam],
  )

  const playersQuery = useQuery<TeamPlayersResponse>({
    queryKey: ['auction-insights-players', selectedTeam],
    queryFn: () => playerAPI.getTeamPlayers(selectedTeam),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
  })

  const retainedPlayers = useMemo(
    () =>
      (playersQuery.data?.players ?? []).filter((player) =>
        String(player.player_type ?? '').trim().toLowerCase() === 'retained',
      ),
    [playersQuery.data?.players],
  )

  const overseasPlayers = useMemo(
    () =>
      retainedPlayers.filter((player) =>
        String(player.status ?? '').trim().toLowerCase() === 'overseas',
      ).length,
    [retainedPlayers],
  )

  const availableSlots = Math.max(0, 25 - retainedPlayers.length)

  const overseasSlots = Math.max(0, 8 - overseasPlayers)

  const criticalCount = selectedInsight.requirements.filter(
    (item) => item.priority === 'Critical',
  ).length

  const highCount = selectedInsight.requirements.filter(
    (item) => item.priority === 'High',
  ).length

  const cardClass = isDark
    ? 'border-white/10 bg-[#111b2b]'
    : 'border-slate-200 bg-white'

  const headingText = isDark
    ? 'text-white'
    : 'text-slate-900'

  const mutedText = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const surfaceClass = isDark
    ? 'bg-white/[0.035]'
    : 'bg-slate-50'

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-md bg-blue-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-500">
              IPL 2027
            </span>

            <span className="rounded-md bg-orange-500/10 px-2.5 py-1 text-[11px] font-bold text-orange-500">
              Auction Strategy
            </span>
          </div>

          <h1 className={`text-2xl font-extrabold ${headingText}`}>
            Auction Insights
          </h1>

          <p className={`mt-1 text-sm ${mutedText}`}>
            Identify squad gaps, evaluate team combinations and discover auction priorities.
          </p>
        </div>

        <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${cardClass}`}>
          <Target className="text-blue-500" size={22} />

          <div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
              Analysis Mode
            </p>

            <p className={`text-sm font-bold ${headingText}`}>
              Squad Requirements
            </p>
          </div>
        </div>
      </div>

      {/* TEAM SELECTOR */}

      <div className={`rounded-2xl border p-5 ${cardClass}`}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className={`text-base font-bold ${headingText}`}>
              Select Franchise
            </h2>

            <p className={`mt-1 text-xs ${mutedText}`}>
              Choose a team to explore its auction requirements.
            </p>
          </div>

          <Trophy className="text-blue-500" size={21} />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {TEAM_INSIGHTS.map((team) => {
            const active = selectedTeam === team.team

            return (
              <button
                key={team.team}
                onClick={() => setSelectedTeam(team.team)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left transition ${
                  active
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : isDark
                      ? 'border-white/5 bg-white/2 hover:bg-white/6'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <span
                  className="h-8 w-1 rounded-full"
                  style={{
                    backgroundColor: TEAM_COLORS[team.team],
                  }}
                />

                <div className="min-w-0">
                  <p
                    className="text-sm font-extrabold"
                    style={{
                      color: TEAM_COLORS[team.team],
                    }}
                  >
                    {team.team}
                  </p>

                  <p className={`truncate text-[10px] ${mutedText}`}>
                    {team.name}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* SELECTED TEAM OVERVIEW */}

      <div
        className={`relative overflow-hidden rounded-2xl border p-6 ${cardClass}`}
      >
        <div
          className="absolute right-0 top-0 h-48 w-48 rounded-full opacity-[0.07] blur-3xl"
          style={{
            backgroundColor: TEAM_COLORS[selectedTeam],
          }}
        />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <span
                className="text-3xl font-black"
                style={{
                  color: TEAM_COLORS[selectedTeam],
                }}
              >
                {selectedTeam}
              </span>

              <span className={`text-xs ${mutedText}`}>
                IPL 2027 Franchise
              </span>
            </div>

            <h2 className={`text-xl font-extrabold ${headingText}`}>
              {selectedInsight.name}
            </h2>

            <p className={`mt-3 max-w-2xl text-sm leading-6 ${mutedText}`}>
              {selectedInsight.overview}
            </p>
          </div>

          <div className={`grid grid-cols-2 gap-3 sm:min-w-70`}>
            <div className={`rounded-xl p-4 ${surfaceClass}`}>
              <Users size={18} className="mb-2 text-blue-500" />

              <p className={`text-2xl font-extrabold ${headingText}`}>
                {playersQuery.isLoading
                  ? '—'
                  : playersQuery.data?.retained_players ?? retainedPlayers.length}
              </p>

              <p className={`mt-1 text-[10px] font-semibold ${mutedText}`}>
                Retained Players
              </p>
            </div>

            <div className={`rounded-xl p-4 ${surfaceClass}`}>
              <Globe size={18} className="mb-2 text-purple-500" />

              <p className={`text-2xl font-extrabold ${headingText}`}>
                {playersQuery.isLoading ? '—' : overseasPlayers}
              </p>

              <p className={`mt-1 text-[10px] font-semibold ${mutedText}`}>
                Overseas Players
              </p>
            </div>

            <div className={`rounded-xl p-4 ${surfaceClass}`}>
              <ClipboardList size={18} className="mb-2 text-orange-500" />

              <p className={`text-2xl font-extrabold ${headingText}`}>
                {playersQuery.isLoading ? '—' : availableSlots}
              </p>

              <p className={`mt-1 text-[10px] font-semibold ${mutedText}`}>
                Available Slots
              </p>
            </div>

            <div className={`rounded-xl p-4 ${surfaceClass}`}>
              <Wallet size={18} className="mb-2 text-emerald-500" />

              <p className={`text-2xl font-extrabold ${headingText}`}>
                {playersQuery.isLoading ? '—' : overseasSlots}
              </p>

              <p className={`mt-1 text-[10px] font-semibold ${mutedText}`}>
                Overseas Slots
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* DATA ERROR */}

      {playersQuery.isError && (
        <div className={`rounded-xl border border-red-500/20 p-4 ${cardClass}`}>
          <div className="flex items-center gap-2 text-red-500">
            <AlertTriangle size={18} />

            <p className="text-sm font-semibold">
              Unable to load retained player information.
            </p>
          </div>

          <button
            onClick={() => playersQuery.refetch()}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* TEAM STRENGTHS */}

      <div className={`rounded-2xl border p-5 ${cardClass}`}>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-500/10 p-3">
            <CheckCircle2 className="text-emerald-500" size={21} />
          </div>

          <div>
            <h2 className={`text-base font-bold ${headingText}`}>
              Existing Squad Strengths
            </h2>

            <p className={`mt-1 text-xs ${mutedText}`}>
              Areas where the selected team already has useful resources.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {selectedInsight.strengths.map((strength) => (
            <div
              key={strength}
              className={`flex items-center gap-3 rounded-xl p-3 ${surfaceClass}`}
            >
              <CheckCircle2
                size={17}
                className="shrink-0 text-emerald-500"
              />

              <p className={`text-sm font-medium ${headingText}`}>
                {strength}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* AUCTION REQUIREMENTS */}

      <div>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className={`text-lg font-extrabold ${headingText}`}>
              Auction Requirements
            </h2>

            <p className={`mt-1 text-xs ${mutedText}`}>
              Roles that should be considered when building the playing XI.
            </p>
          </div>

          <div className="flex gap-2">
            <span className="rounded-lg bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-500">
              {criticalCount} Critical
            </span>

            <span className="rounded-lg bg-orange-500/10 px-3 py-2 text-[11px] font-bold text-orange-500">
              {highCount} High
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {selectedInsight.requirements.map((requirement, index) => {
            const Icon = requirement.icon
            const style = PRIORITY_STYLES[requirement.priority]

            return (
              <div
                key={`${requirement.role}-${index}`}
                className={`rounded-2xl border p-5 transition hover:-translate-y-0.5 ${cardClass}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-500/10 p-3">
                      <Icon size={21} className="text-blue-500" />
                    </div>

                    <div>
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                        Requirement {index + 1}
                      </p>

                      <h3 className={`mt-1 text-sm font-bold ${headingText}`}>
                        {requirement.role}
                      </h3>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${style.text} ${style.background} ${style.border}`}
                  >
                    {requirement.priority}
                  </span>
                </div>

                <p className={`mt-4 text-xs leading-6 ${mutedText}`}>
                  {requirement.reason}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* AUCTION STRATEGY */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3">
              <Target className="text-blue-500" size={21} />
            </div>

            <h2 className={`text-base font-bold ${headingText}`}>
              Recommended Auction Strategy
            </h2>
          </div>

          <p className={`text-sm leading-7 ${mutedText}`}>
            {selectedInsight.auctionStrategy}
          </p>
        </div>

        <div className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-3">
              <Wallet className="text-emerald-500" size={21} />
            </div>

            <h2 className={`text-base font-bold ${headingText}`}>
              Budget Strategy
            </h2>
          </div>

          <p className={`text-sm leading-7 ${mutedText}`}>
            {selectedInsight.budgetStrategy}
          </p>
        </div>

      </div>

      {/* OVERALL OUTLOOK */}

      <div
        className={`rounded-2xl border p-5 ${
          isDark
            ? 'border-blue-500/20 bg-blue-500/6'
            : 'border-blue-200 bg-blue-50'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-blue-500/10 p-3">
            <ChartNoAxesCombined className="text-blue-500" size={22} />
          </div>

          <div>
            <h3 className={`text-sm font-bold ${headingText}`}>
              Overall Team Assessment
            </h3>

            <p className={`mt-2 text-sm leading-7 ${mutedText}`}>
              {selectedInsight.outlook}
            </p>
          </div>
        </div>
      </div>

      {/* RETAINED PLAYER DIRECTORY */}

      <div className={`overflow-hidden rounded-2xl border ${cardClass}`}>
        <div className="flex items-center justify-between border-b border-inherit p-5">
          <div>
            <h2 className={`text-base font-bold ${headingText}`}>
              Retained Squad Reference
            </h2>

            <p className={`mt-1 text-xs ${mutedText}`}>
              Players currently available to {selectedTeam}.
            </p>
          </div>

          <Users className="text-blue-500" size={21} />
        </div>

        {playersQuery.isLoading ? (
          <div className="flex items-center justify-center gap-2 p-8">
            <RefreshCw className="animate-spin text-blue-500" size={18} />
            <p className={`text-xs ${mutedText}`}>Loading squad...</p>
          </div>
        ) : playersQuery.isError ? (
          <div className="p-8 text-center">
            <AlertTriangle className="mx-auto text-red-500" size={22} />
            <p className={`mt-2 text-sm font-semibold ${headingText}`}>Squad data could not be loaded.</p>
            <button
              onClick={() => playersQuery.refetch()}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {retainedPlayers.map((player) => (
              <div
                key={`${player.team}-${player.player_name}`}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-3 ${surfaceClass}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    className="h-7 w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: TEAM_COLORS[selectedTeam] }}
                  />
                  <div className="min-w-0">
                    <p className={`truncate text-xs font-bold ${headingText}`}>
                      {player.player_name}
                    </p>
                    <p className={`mt-1 text-[10px] ${mutedText}`}>
                      {player.status || 'Status not specified'}
                    </p>
                  </div>
                </div>
                <ChevronRight size={15} className={`shrink-0 ${mutedText}`} />
              </div>
            ))}
            {retainedPlayers.length === 0 && (
              <p className={`col-span-full py-5 text-center text-sm ${mutedText}`}>
                No retained players were returned for {selectedTeam}.
              </p>
            )}
          </div>
        )}
      </div>

      {/* METHODOLOGY NOTE */}

      <div className={`rounded-xl border p-4 ${cardClass}`}>
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={17}
            className="mt-0.5 shrink-0 text-orange-500"
          />

          <div>
            <h3 className={`text-xs font-bold ${headingText}`}>
              Analysis Methodology
            </h3>

            <p className={`mt-1 text-[11px] leading-6 ${mutedText}`}>
              Retained-player counts and the squad directory are loaded from
              the FastAPI team-player endpoint. Strengths, requirements,
              auction strategy, budget strategy and outlook remain qualitative
              scouting assessments maintained in this page; they are not
              automatically inferred from player statistics. The available
              team-player response does not provide verified role, recent-form,
              injury or projected Playing XI data. Priority labels are analytical
              recommendations, not official franchise decisions. Squad capacity
              is calculated using a maximum of 25 players and 8 overseas players.
            </p>
          </div>
        </div>
      </div>

    </div>
  )
}