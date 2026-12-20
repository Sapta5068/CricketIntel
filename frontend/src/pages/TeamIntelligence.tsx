import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import {
  Target,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  Globe,
  IndianRupee,
  Search,
  RefreshCw,
  TrendingUp,
  UserRound,
  Crosshair,
  Zap,
  Award,
  Info,
} from 'lucide-react'

import {
  playerAPI,
  type AuctionPlayer,
  type AuctionPlayerResponse,
} from '../services/api'

// ==================================================
// TYPES
// ==================================================

type Theme = 'dark' | 'light'

interface TeamIntelligenceProps {
  theme: Theme
}

type TeamQuality = 'Good / Sorted' | 'Moderate' | 'Need to Improve'

type PlayerRole =
  | 'Batter'
  | 'Wicketkeeper'
  | 'All-rounder'
  | 'Fast Bowler'
  | 'Spinner'

interface TeamRequirement {
  role: PlayerRole
  priority: 'Critical' | 'High' | 'Medium'
  reason: string
}

interface TeamProfile {
  code: string
  name: string
  quality: TeamQuality
  summary: string
  strengths: string[]
  weaknesses: string[]
  requirements: TeamRequirement[]
}

// ==================================================
// TEAM COLOURS
// ==================================================

const TEAM_COLORS: Record<string, string> = {
  CSK: '#F9CD05',
  DC: '#17479E',
  GT: '#A1A1AA',
  KKR: '#A78BFA',
  LSG: '#00AEEF',
  MI: '#004BA0',
  PBKS: '#ED1B24',
  RR: '#EA1A85',
  RCB: '#EC1C24',
  SRH: '#F26522',
}

// ==================================================
// TEAM PROFILES
// ==================================================

// These are qualitative scouting assessments.
// They are not official franchise assessments.

const TEAM_PROFILES: TeamProfile[] = [
  {
    code: 'CSK',
    name: 'Chennai Super Kings',
    quality: 'Moderate',
    summary:
      'CSK have an experienced core, but should focus on maintaining depth and adding suitable options for key roles.',

    strengths: [
      'Experienced batting options',
      'Established all-rounder resources',
      'Multiple tactical options',
    ],

    weaknesses: [
      'Additional pace-bowling depth',
      'Reliable middle-order backup',
      'More flexibility in the bowling attack',
    ],

    requirements: [
      {
        role: 'Fast Bowler',
        priority: 'Critical',
        reason:
          'An additional pace option can improve bowling depth and provide more combinations.',
      },
      {
        role: 'Batter',
        priority: 'High',
        reason:
          'A middle-order batting option can provide useful squad flexibility.',
      },
      {
        role: 'All-rounder',
        priority: 'Medium',
        reason:
          'Another all-round option can provide additional balance.',
      },
    ],
  },

  {
    code: 'DC',
    name: 'Delhi Capitals',
    quality: 'Good / Sorted',
    summary:
      'Delhi have a competitive squad core. Their auction focus should be on targeted backup options rather than major rebuilding.',

    strengths: [
      'Strong batting resources',
      'Good wicketkeeping options',
      'Variety in bowling choices',
    ],

    weaknesses: [
      'Additional middle-order backup',
      'Extra specialist spin option',
      'Depth for different match conditions',
    ],

    requirements: [
      {
        role: 'Spinner',
        priority: 'High',
        reason:
          'An additional specialist spinner can improve options on spin-friendly surfaces.',
      },
      {
        role: 'Batter',
        priority: 'Medium',
        reason:
          'A backup batter can provide depth in the middle order.',
      },
      {
        role: 'Fast Bowler',
        priority: 'Medium',
        reason:
          'An additional pace option can strengthen the bowling reserve.',
      },
    ],
  },

  {
    code: 'GT',
    name: 'Gujarat Titans',
    quality: 'Moderate',
    summary:
      'Gujarat have a competitive core, but should look to improve role-specific depth and maintain flexibility.',

    strengths: [
      'Good batting resources',
      'Established bowling options',
      'Useful all-round capabilities',
    ],

    weaknesses: [
      'Additional finishing options',
      'Backup wicketkeeping depth',
      'More pace-bowling alternatives',
    ],

    requirements: [
      {
        role: 'Batter',
        priority: 'Critical',
        reason:
          'A suitable middle-order or finishing batter can improve batting flexibility.',
      },
      {
        role: 'Wicketkeeper',
        priority: 'High',
        reason:
          'A backup wicketkeeper can provide additional squad security.',
      },
      {
        role: 'Fast Bowler',
        priority: 'Medium',
        reason:
          'An extra pace option can improve bowling depth.',
      },
    ],
  },

  {
    code: 'KKR',
    name: 'Kolkata Knight Riders',
    quality: 'Good / Sorted',
    summary:
      'Kolkata have a strong core and multiple possible combinations. Their priority should be finding suitable backups for specialist roles.',

    strengths: [
      'Strong spin-bowling resources',
      'Batting flexibility',
      'Useful all-rounder options',
    ],

    weaknesses: [
      'Additional specialist pace depth',
      'Backup middle-order options',
      'Overseas role flexibility',
    ],

    requirements: [
      {
        role: 'Fast Bowler',
        priority: 'Critical',
        reason:
          'Additional pace depth can provide more options across different match situations.',
      },
      {
        role: 'Batter',
        priority: 'High',
        reason:
          'A middle-order batter can provide another batting combination.',
      },
      {
        role: 'All-rounder',
        priority: 'Medium',
        reason:
          'An additional all-rounder can increase tactical flexibility.',
      },
    ],
  },

  {
    code: 'LSG',
    name: 'Lucknow Super Giants',
    quality: 'Moderate',
    summary:
      'Lucknow should focus on improving batting depth and ensuring enough specialist bowling options.',

    strengths: [
      'Good top-order batting resources',
      'Experienced players in the core',
      'Potential bowling combinations',
    ],

    weaknesses: [
      'Middle-order consistency options',
      'Additional specialist spin depth',
      'Backup fast-bowling resources',
    ],

    requirements: [
      {
        role: 'Batter',
        priority: 'Critical',
        reason:
          'A dependable middle-order option can strengthen the batting structure.',
      },
      {
        role: 'Spinner',
        priority: 'High',
        reason:
          'An additional specialist spinner can improve bowling combinations.',
      },
      {
        role: 'Fast Bowler',
        priority: 'Medium',
        reason:
          'A backup pace bowler can provide additional depth.',
      },
    ],
  },

  {
    code: 'MI',
    name: 'Mumbai Indians',
    quality: 'Good / Sorted',
    summary:
      'Mumbai have a strong core and should prioritise specific backup roles rather than making unnecessary squad changes.',

    strengths: [
      'Strong pace-bowling resources',
      'Experienced batting options',
      'Good all-rounder depth',
    ],

    weaknesses: [
      'Additional specialist spin options',
      'Middle-order backup depth',
      'Cover for specialist bowling roles',
    ],

    requirements: [
      {
        role: 'Spinner',
        priority: 'Critical',
        reason:
          'A specialist spinner can provide more variety in the bowling attack.',
      },
      {
        role: 'Batter',
        priority: 'High',
        reason:
          'An additional middle-order batter can strengthen the backup options.',
      },
      {
        role: 'All-rounder',
        priority: 'Medium',
        reason:
          'An additional all-rounder can provide more team combinations.',
      },
    ],
  },

  {
    code: 'PBKS',
    name: 'Punjab Kings',
    quality: 'Moderate',
    summary:
      'Punjab should aim to improve squad balance by adding dependable options for important batting and bowling roles.',

    strengths: [
      'Good batting resources',
      'Potential all-rounder combinations',
      'Multiple squad-building options',
    ],

    weaknesses: [
      'Specialist spin depth',
      'Middle-order backup',
      'Additional bowling flexibility',
    ],

    requirements: [
      {
        role: 'Spinner',
        priority: 'Critical',
        reason:
          'An additional specialist spinner can improve bowling balance of the team.',
      },
      {
        role: 'Batter',
        priority: 'High',
        reason:
          'A middle-order batter can provide additional batting depth.',
      },
      {
        role: 'Fast Bowler',
        priority: 'Medium',
        reason:
          'A reserve pace bowler can strengthen the squad.',
      },
    ],
  },

  {
    code: 'RR',
    name: 'Rajasthan Royals',
    quality: 'Moderate',
    summary:
      'Rajasthan should concentrate on improving depth around their retained core and maintaining flexibility in their playing combinations.',

    strengths: [
      'Strong batting resources',
      'Useful spin options',
      'Potential all-rounder combinations',
    ],

    weaknesses: [
      'Additional pace-bowling depth',
      'Middle-order backup options',
      'Specialist finishing resources',
    ],

    requirements: [
      {
        role: 'Fast Bowler',
        priority: 'Critical',
        reason:
          'Additional pace options can improve bowling depth of the team.',
      },
      {
        role: 'Batter',
        priority: 'High',
        reason:
          'A finishing or middle-order batter can improve batting flexibility.',
      },
      {
        role: 'All-rounder',
        priority: 'Medium',
        reason:
          'An additional all-rounder can offer more playing combinations.',
      },
    ],
  },

  {
    code: 'RCB',
    name: 'Royal Challengers Bengaluru',
    quality: 'Good / Sorted',
    summary:
      'Bengaluru have a competitive core. They should focus on strengthening backup options and maintaining bowling variety.',

    strengths: [
      'Strong batting resources',
      'Good pace-bowling options',
      'Experienced squad members',
    ],

    weaknesses: [
      'Additional specialist spin depth',
      'Backup wicketkeeping options',
      'Middle-order alternatives',
    ],

    requirements: [
      {
        role: 'Spinner',
        priority: 'Critical',
        reason:
          'A specialist spinner can add variety and improve bowling combinations.',
      },
      {
        role: 'Wicketkeeper',
        priority: 'High',
        reason:
          'A backup wicketkeeper can improve squad flexibility.',
      },
      {
        role: 'Batter',
        priority: 'Medium',
        reason:
          'An additional batter can provide middle-order depth.',
      },
    ],
  },

  {
    code: 'SRH',
    name: 'Sunrisers Hyderabad',
    quality: 'Good / Sorted',
    summary:
      'Hyderabad have a competitive core and should prioritise specific backup options to maintain their squad balance.',

    strengths: [
      'Strong batting resources',
      'Good attacking options',
      'Potential all-rounder combinations',
    ],

    weaknesses: [
      'Additional specialist spin depth',
      'Backup fast-bowling options',
      'Middle-order alternatives',
    ],

    requirements: [
      {
        role: 'Spinner',
        priority: 'Critical',
        reason:
          'An additional specialist spinner can improve bowling variety.',
      },
      {
        role: 'Fast Bowler',
        priority: 'High',
        reason:
          'A backup pace bowler can provide more bowling combinations.',
      },
      {
        role: 'Batter',
        priority: 'Medium',
        reason:
          'An additional batter can strengthen the backup options for the squad.',
      },
    ],
  },
]

// ==================================================
// PLAYER ROLE CLASSIFICATION
// ==================================================

function getPlayerRole(player: AuctionPlayer): PlayerRole | null {
  const specialism = String(player.specialism ?? '').toLowerCase()

  const battingStyle = String(player.batting_style ?? '').toLowerCase()

  const bowlingStyle = String(player.bowling_style ?? '').toLowerCase()

  // Wicketkeeper
  if (
    specialism.includes('wicket') ||
    specialism.includes('keeper') ||
    specialism.includes('wk')
  ) {
    return 'Wicketkeeper'
  }

  // All-rounder
  if (
    specialism.includes('all-rounder') ||
    specialism.includes('all rounder') ||
    specialism.includes('allrounder')
  ) {
    return 'All-rounder'
  }

  // Spinner
  if (
    specialism.includes('spin') ||
    bowlingStyle.includes('spin') ||
    bowlingStyle.includes('off break') ||
    bowlingStyle.includes('leg break') ||
    bowlingStyle.includes('orthodox')
  ) {
    return 'Spinner'
  }

  // Fast bowler
  if (
    specialism.includes('bowler') ||
    bowlingStyle.includes('fast') ||
    bowlingStyle.includes('medium') ||
    bowlingStyle.includes('pace')
  ) {
    return 'Fast Bowler'
  }

  // Batter
  if (
    specialism.includes('batter') ||
    specialism.includes('batsman') ||
    specialism.includes('bat')
  ) {
    return 'Batter'
  }

  // Fallback for players with batting style but no clear specialism
  if (battingStyle) {
    return 'Batter'
  }

  return null
}

// ==================================================
// QUALITY STYLING
// ==================================================

function getQualityStyle(quality: TeamQuality) {
  switch (quality) {
    case 'Good / Sorted':
      return {
        color: 'text-emerald-400',
        background: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        icon: CheckCircle2,
      }

    case 'Moderate':
      return {
        color: 'text-amber-400',
        background: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        icon: AlertTriangle,
      }

    case 'Need to Improve':
      return {
        color: 'text-rose-400',
        background: 'bg-rose-500/10',
        border: 'border-rose-500/30',
        icon: AlertTriangle,
      }
  }
}

// ==================================================
// PRIORITY STYLING
// ==================================================

function getPriorityStyle(priority: TeamRequirement['priority']) {
  switch (priority) {
    case 'Critical':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-400'

    case 'High':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-400'

    case 'Medium':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-400'
  }
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function TeamIntelligence({
  theme,
}: TeamIntelligenceProps) {
  const isDark = theme === 'dark'

  const [selectedTeam, setSelectedTeam] = useState('CSK')

  const [selectedRole, setSelectedRole] = useState<PlayerRole | 'All'>(
    'All',
  )

  const [playerSearch, setPlayerSearch] = useState('')

  // ==================================================
  // AUCTION POOL QUERY
  // ==================================================

  const auctionQuery = useQuery<AuctionPlayerResponse>({
    queryKey: ['team-intelligence-auction-pool'],
    queryFn: () => playerAPI.getAuctionPlayers(),
  })

  const auctionPlayers = useMemo(
    () => auctionQuery.data?.players ?? [],
    [auctionQuery.data],
  )

  // ==================================================
  // SELECTED TEAM
  // ==================================================

  const team = TEAM_PROFILES.find(
    (item) => item.code === selectedTeam,
  )!

  const teamColor = TEAM_COLORS[selectedTeam]

  const qualityStyle = getQualityStyle(team.quality)

  const QualityIcon = qualityStyle.icon

  // ==================================================
  // FILTER AUCTION TARGETS
  // ==================================================

  const filteredTargets = useMemo(() => {
    const matchingRequirements = team.requirements.filter(
      (requirement) =>
        selectedRole === 'All' || requirement.role === selectedRole,
    )

    const roles = matchingRequirements.map(
      (requirement) => requirement.role,
    )

    const matchingPlayers = auctionPlayers.filter((player) => {
      const playerRole = getPlayerRole(player)

      const matchesRole = roles.includes(playerRole as PlayerRole)

      const searchText = [
        player.player_name,
        player.country,
        player.specialism,
      ]
        .join(' ')
        .toLowerCase()

      const matchesSearch = searchText.includes(
        playerSearch.toLowerCase(),
      )

      return matchesRole && matchesSearch
    })

    return matchingPlayers.sort((a, b) => {
      const matchesA = Number(a.ipl_matches ?? 0)
      const matchesB = Number(b.ipl_matches ?? 0)

      // Prefer players with IPL experience, then lower reserve price.
      if (matchesA !== matchesB) {
        return matchesB - matchesA
      }

      return (
        Number(a.reserve_price_lakh ?? 0) -
        Number(b.reserve_price_lakh ?? 0)
      )
    })
  }, [auctionPlayers, team, selectedRole, playerSearch])

  // ==================================================
  // SUMMARY COUNTS
  // ==================================================

  const roleCounts = useMemo(() => {
    const counts: Record<PlayerRole, number> = {
      Batter: 0,
      Wicketkeeper: 0,
      'All-rounder': 0,
      'Fast Bowler': 0,
      Spinner: 0,
    }

    auctionPlayers.forEach((player) => {
      const role = getPlayerRole(player)

      if (role) {
        counts[role] += 1
      }
    })

    return counts
  }, [auctionPlayers])

  // ==================================================
  // THEME CLASSES
  // ==================================================

  const cardClass = isDark
    ? 'border-slate-800 bg-[#101a2b]'
    : 'border-slate-200 bg-white shadow-sm'

  const headingClass = isDark
    ? 'text-white'
    : 'text-slate-900'

  const mutedClass = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const innerCardClass = isDark
    ? 'border-slate-800 bg-slate-900/60'
    : 'border-slate-200 bg-slate-50'

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Target size={19} className="text-blue-400" />

            <span className="text-xs font-bold uppercase tracking-[2px] text-blue-400">
              IPL 2027
            </span>
          </div>

          <h1 className={`text-2xl font-bold sm:text-3xl ${headingClass}`}>
            Team Intelligence
          </h1>

          <p className={`mt-2 max-w-2xl text-sm ${mutedClass}`}>
            Evaluate franchise squad quality, identify weaknesses and
            discover suitable players from the IPL 2027 auction pool.
          </p>
        </div>

        <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${cardClass}`}>
          <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400">
            <Users size={20} />
          </div>

          <div>
            <p className={`text-xs ${mutedClass}`}>
              Auction Pool
            </p>

            <p className={`text-lg font-bold ${headingClass}`}>
              {auctionQuery.isLoading
                ? 'Loading...'
                : auctionPlayers.length}
              {!auctionQuery.isLoading && (
                <span className="ml-1 text-xs font-medium text-slate-400">
                  Players
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* TEAM SELECTOR */}

      <section className={`rounded-2xl border p-4 sm:p-5 ${cardClass}`}>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className={`text-sm font-bold ${headingClass}`}>
              Select Franchise
            </h2>

            <p className={`mt-1 text-xs ${mutedClass}`}>
              Choose a team to view its squad assessment.
            </p>
          </div>

          <span className="text-xs text-slate-500">
            10 IPL Teams
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-10">
          {TEAM_PROFILES.map((item) => {
            const active = selectedTeam === item.code

            return (
              <button
                key={item.code}
                onClick={() => {
                  setSelectedTeam(item.code)
                  setSelectedRole('All')
                  setPlayerSearch('')
                }}
                className={`
                  flex items-center justify-center gap-2 rounded-xl
                  border px-3 py-3 text-sm font-bold transition
                  ${
                    active
                      ? 'border-blue-500 bg-blue-500/15 text-blue-400'
                      : isDark
                        ? 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-600 hover:text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-400'
                  }
                `}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: TEAM_COLORS[item.code] }}
                />

                {item.code}
              </button>
            )
          })}
        </div>
      </section>

      {/* TEAM OVERVIEW */}

      <section className={`rounded-2xl border p-5 sm:p-6 ${cardClass}`}>
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black"
              style={{
                backgroundColor: `${teamColor}20`,
                color: teamColor,
              }}
            >
              {team.code}
            </div>

            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
                Selected Franchise
              </p>

              <h2 className={`mt-1 text-xl font-bold sm:text-2xl ${headingClass}`}>
                {team.name}
              </h2>

              <p className={`mt-2 max-w-2xl text-sm leading-6 ${mutedClass}`}>
                {team.summary}
              </p>
            </div>
          </div>

          {/* QUALITY RATING */}

          <div
            className={`flex min-w-52.5 items-center gap-3 rounded-xl border px-4 py-4 ${qualityStyle.background} ${qualityStyle.border}`}
          >
            <QualityIcon
              size={26}
              className={qualityStyle.color}
            />

            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedClass}`}>
                Team Quality
              </p>

              <p className={`mt-1 text-base font-bold ${qualityStyle.color}`}>
                {team.quality}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STRENGTHS AND WEAKNESSES */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* STRENGTHS */}

        <section className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
              <ShieldCheck size={21} />
            </div>

            <div>
              <h3 className={`font-bold ${headingClass}`}>
                Squad Strengths
              </h3>

              <p className={`mt-0.5 text-xs ${mutedClass}`}>
                Areas where the team has advantages
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {team.strengths.map((strength, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 rounded-xl border p-3 ${innerCardClass}`}
              >
                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0 text-emerald-400"
                />

                <p className={`text-sm ${headingClass}`}>
                  {strength}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* WEAKNESSES */}

        <section className={`rounded-2xl border p-5 ${cardClass}`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-rose-500/10 p-2.5 text-rose-400">
              <AlertTriangle size={21} />
            </div>

            <div>
              <h3 className={`font-bold ${headingClass}`}>
                Squad Weaknesses
              </h3>

              <p className={`mt-0.5 text-xs ${mutedClass}`}>
                Areas requiring improvement
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {team.weaknesses.map((weakness, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 rounded-xl border p-3 ${innerCardClass}`}
              >
                <Crosshair
                  size={17}
                  className="mt-0.5 shrink-0 text-rose-400"
                />

                <p className={`text-sm ${headingClass}`}>
                  {weakness}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* AUCTION REQUIREMENTS */}

      <section className={`rounded-2xl border p-5 ${cardClass}`}>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
            <Target size={21} />
          </div>

          <div>
            <h3 className={`font-bold ${headingClass}`}>
              Auction Requirements
            </h3>

            <p className={`mt-0.5 text-xs ${mutedClass}`}>
              Roles this franchise should consider strengthening
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {team.requirements.map((requirement) => (
            <div
              key={requirement.role}
              className={`rounded-xl border p-4 ${innerCardClass}`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h4 className={`font-bold ${headingClass}`}>
                  {requirement.role}
                </h4>

                <span
                  className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${getPriorityStyle(requirement.priority)}`}
                >
                  {requirement.priority}
                </span>
              </div>

              <p className={`text-xs leading-5 ${mutedClass}`}>
                {requirement.reason}
              </p>

              <button
                onClick={() => {
                  setSelectedRole(requirement.role)

                  document
                    .getElementById('auction-recommendations')
                    ?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    })
                }}
                className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-blue-400 hover:text-blue-300"
              >
                View Players
                <TrendingUp size={14} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* AUCTION RECOMMENDATIONS */}

      <section
        id="auction-recommendations"
        className={`scroll-mt-6 rounded-2xl border p-5 ${cardClass}`}
      >
        <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
              <Award size={21} />
            </div>

            <div>
              <h3 className={`font-bold ${headingClass}`}>
                Recommended Auction Targets
              </h3>

              <p className={`mt-0.5 text-xs ${mutedClass}`}>
                Suitable candidates from the actual IPL 2027 auction pool
              </p>
            </div>
          </div>

          <button
            onClick={() => auctionQuery.refetch()}
            disabled={auctionQuery.isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={auctionQuery.isFetching ? 'animate-spin' : ''}
            />

            Refresh Pool
          </button>
        </div>

        {/* ROLE FILTER */}

        <div className="mb-4 flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={playerSearch}
              onChange={(event) => setPlayerSearch(event.target.value)}
              placeholder="Search auction players..."
              className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm outline-none transition ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-500 focus:border-blue-500'
                  : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-blue-500'
              }`}
            />
          </div>

          <select
            value={selectedRole}
            onChange={(event) =>
              setSelectedRole(event.target.value as PlayerRole | 'All')
            }
            className={`rounded-xl border px-4 py-2.5 text-sm outline-none ${
              isDark
                ? 'border-slate-700 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <option value="All">All Required Roles</option>

            {team.requirements.map((requirement) => (
              <option
                key={requirement.role}
                value={requirement.role}
              >
                {requirement.role}
              </option>
            ))}
          </select>
        </div>

        {/* ROLE COUNTS */}

        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(
            [
              ['Batter', Users],
              ['Wicketkeeper', UserRound],
              ['All-rounder', Zap],
              ['Fast Bowler', Crosshair],
              ['Spinner', Globe],
            ] as const
          ).map(([role, Icon]) => (
            <div
              key={role}
              className={`rounded-xl border p-3 ${innerCardClass}`}
            >
              <Icon size={16} className="mb-2 text-blue-400" />

              <p className={`text-lg font-bold ${headingClass}`}>
                {roleCounts[role]}
              </p>

              <p className={`mt-0.5 text-[10px] ${mutedClass}`}>
                {role}
              </p>
            </div>
          ))}
        </div>

        {/* LOADING */}

        {auctionQuery.isLoading && (
          <div className="flex flex-col items-center justify-center py-14">
            <RefreshCw
              size={28}
              className="animate-spin text-blue-400"
            />

            <p className={`mt-3 text-sm ${mutedClass}`}>
              Loading IPL 2027 auction players...
            </p>
          </div>
        )}

        {/* ERROR */}

        {auctionQuery.isError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-center">
            <AlertTriangle
              size={25}
              className="mx-auto text-rose-400"
            />

            <p className="mt-2 font-semibold text-rose-400">
              Unable to load auction players
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Please check whether your FastAPI backend is running.
            </p>

            <button
              onClick={() => auctionQuery.refetch()}
              className="mt-4 rounded-lg bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/25"
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY RESULTS */}

        {!auctionQuery.isLoading &&
          !auctionQuery.isError &&
          filteredTargets.length === 0 && (
            <div className={`rounded-xl border p-8 text-center ${innerCardClass}`}>
              <Search
                size={28}
                className="mx-auto text-slate-500"
              />

              <p className={`mt-3 font-semibold ${headingClass}`}>
                No matching players found
              </p>

              <p className={`mt-1 text-xs ${mutedClass}`}>
                There are no auction-pool players matching this role
                and search.
              </p>
            </div>
          )}

        {/* PLAYER TABLE */}

        {!auctionQuery.isLoading &&
          !auctionQuery.isError &&
          filteredTargets.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-212.5 text-left">
                <thead className={isDark ? 'bg-slate-900' : 'bg-slate-100'}>
                  <tr>
                    {[
                      'Player',
                      'Country',
                      'Specialism',
                      'IPL Matches',
                      'Previous Team',
                      'Reserve Price',
                      'Role Match',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className={`px-4 py-3 text-[10px] font-bold uppercase tracking-wider ${mutedClass}`}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredTargets.map((player) => {
                    const playerRole = getPlayerRole(player)

                    const requirement = team.requirements.find(
                      (item) => item.role === playerRole,
                    )

                    return (
                      <tr
                        key={player.list_sr_no}
                        className={`border-t ${
                          isDark
                            ? 'border-slate-800 hover:bg-slate-800/40'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-4">
                          <p className={`text-sm font-bold ${headingClass}`}>
                            {player.player_name}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-500">
                            Auction Set: {player.auction_set || 'N/A'}
                          </p>
                        </td>

                        <td className={`px-4 py-4 text-xs ${mutedClass}`}>
                          {player.country || 'N/A'}
                        </td>

                        <td className={`px-4 py-4 text-xs ${headingClass}`}>
                          {player.specialism || 'Not specified'}
                        </td>

                        <td className={`px-4 py-4 text-xs ${headingClass}`}>
                          {player.ipl_matches ?? 0}
                        </td>

                        <td className={`px-4 py-4 text-xs ${mutedClass}`}>
                          {player.ipl_2026_team || 'No record'}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1 text-sm font-bold text-emerald-400">
                            <IndianRupee size={13} />

                            {Number(
                              player.reserve_price_crore ?? 0,
                            ).toFixed(2)}{' '}
                            Cr
                          </div>

                          <p className="mt-1 text-[10px] text-slate-500">
                            Base price
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          {requirement && (
                            <span
                              className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${getPriorityStyle(requirement.priority)}`}
                            >
                              {requirement.priority}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

        <p className={`mt-4 text-[11px] leading-5 ${mutedClass}`}>
          Recommendations are generated from the auction pool using
          player specialism and available bowling-style information.
          IPL experience is used as a sorting signal, not as a measure
          of current performance or player quality.
        </p>
      </section>

      {/* METHODOLOGY */}

      <section className={`rounded-2xl border p-5 ${cardClass}`}>
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400">
            <Info size={19} />
          </div>

          <div>
            <h3 className={`font-bold ${headingClass}`}>
              Assessment Methodology
            </h3>

            <div className={`mt-2 space-y-2 text-xs leading-5 ${mutedClass}`}>
              <p>
                <strong className={headingClass}>Team ratings:</strong>{' '}
                Good / Sorted, Moderate and Need to Improve are
                qualitative scouting assessments, not official IPL
                franchise ratings.
              </p>

              <p>
                <strong className={headingClass}>Squad assessment:</strong>{' '}
                Strengths, weaknesses and auction requirements are
                manually defined assessments. They should be reviewed
                against the final retained squad and player roles.
              </p>

              <p>
                <strong className={headingClass}>Auction recommendations:</strong>{' '}
                Player names and reserve prices are retrieved from your
                IPL 2027 auction dataset. Candidates are matched by
                their listed specialism and available bowling
                information.
              </p>

              <p>
                <strong className={headingClass}>Important limitation:</strong>{' '}
                The auction dataset does not establish recent form,
                injury status, actual finishing ability or death-over
                effectiveness. Therefore, these recommendations are
                role-based shortlist suggestions, not performance
                rankings.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}