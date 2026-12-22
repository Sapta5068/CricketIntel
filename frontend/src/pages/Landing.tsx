import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  ChevronRight,
  ClipboardList,
  Gavel,
  ShieldCheck,
  Swords,
  Target,
  Trophy,
  Users,
  Wallet,
  Zap,
} from 'lucide-react'

interface LandingProps {
  onExplore: () => void
  onNavigate: (page: string) => void
  theme?: 'dark' | 'light'
}

const highlights = [
  {
    icon: Users,
    value: '10',
    label: 'IPL Franchises',
    description: 'Explore all ten IPL teams and their squad compositions.',
  },
  {
    icon: Activity,
    value: '360°',
    label: 'Player Analysis',
    description: 'Explore player profiles, categories, and auction data.',
  },
  {
    icon: Wallet,
    value: 'Smart',
    label: 'Purse Management',
    description: 'Track team budgets, spending, and remaining purses.',
  },
  {
    icon: Target,
    value: 'AI-ready',
    label: 'Team Intelligence',
    description: 'Identify squad gaps, weaknesses, and potential targets.',
  },
]

const features = [
  {
    icon: Trophy,
    title: 'Team Analytics',
    page: 'Teams',
    description:
      'Explore all ten IPL franchises, compare their squads, and understand team composition through detailed analytics.',
  },
  {
    icon: Users,
    title: 'Player Database',
    page: 'Players',
    description:
      'Explore retained, released, traded, and auction-pool players with searchable player information.',
  },
  {
    icon: Wallet,
    title: 'Financial Analytics',
    page: 'Financial Analytics',
    description:
      'Understand team budgets, remaining purses, player expenses, and financial positions.',
  },
  {
    icon: Gavel,
    title: 'Auction Pool',
    page: 'Auction Pool',
    description:
      'Explore the available auction players and evaluate potential additions to each franchise.',
  },
  {
    icon: ClipboardList,
    title: 'Auction Summary',
    page: 'Auction Summary',
    description:
      'Explore the complete IPL 2027 auction results, including sold and unsold players, team-wise purchases, final prices, and auction statistics.',
  },
  {
    icon: BrainCircuit,
    title: 'Auction Insights',
    page: 'Auction Insights',
    description:
      'Evaluate team strengths and weaknesses and identify the roles that need attention.',
  },
  {
    icon: ShieldCheck,
    title: 'Build Your Own Team',
    page: 'Make My Own Team',
    description:
      'Create your preferred squad, manage the purse, fill available squad places, and build a Playing XI.',
  },
  {
    icon: Swords,
    title: 'Play Mock Auction',
    page: 'Auction War Room',
    description:
      'Enter the auction war room, compete for players, manage your purse, and build your squad.',
  },
  {
    icon: Target,
    title: 'Team Intelligence',
    page: 'Team Intelligence',
    description:
      'Evaluate squad quality, identify weaknesses, and discover suitable auction targets.',
  },
  {
    icon: ShieldCheck,
    title: 'SWOT Analysis',
    page: 'SWOT Analysis',
    description:
      'Compare all ten IPL teams through strengths, weaknesses, auction impact, and post-auction squad balance.',
  },
  {
    icon: Users,
    title: 'Know Your Players',
    page: 'Know About Players',
    description:
      'Explore player ages, roles, strengths, and detailed scouting assessments for IPL auction players.',
  },
]

export default function Landing({
  onExplore,
  onNavigate,
}: LandingProps) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#080d19] text-white">

      {/* HERO SECTION */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute -left-40 top-10 -z-10 h-112.5 w-112.5 rounded-full bg-blue-600/15 blur-[120px]" />
        <div className="pointer-events-none absolute -right-40 top-40 -z-10 h-112.5 w-112.5 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="mx-auto grid min-h-162.5 max-w-375 items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-12 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold tracking-wide text-blue-300">
              <Zap size={14} />
              INTELLIGENCE BEYOND THE BOUNDARY
            </div>

            <h2 className="max-w-3xl text-5xl font-extrabold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
              The Smarter Way to
              <span className="mt-2 block bg-linear-to-r from-blue-400 via-cyan-300 to-blue-500 bg-clip-text text-transparent">
                Understand IPL
              </span>
              Auctions.
            </h2>

            <p className="mt-8 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              Explore IPL team compositions, player statistics, auction
              strategies, financial analysis, and squad-building possibilities
              — all in one cricket intelligence platform.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                onClick={onExplore}
                className="group flex items-center gap-3 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:-translate-y-1 hover:bg-blue-500"
              >
                Explore Dashboard
                <ArrowRight
                  size={18}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>

              <button
                onClick={() =>
                  document.getElementById('platform-features')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                }
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-7 py-4 text-sm font-semibold text-slate-300 transition hover:border-blue-400/30 hover:bg-white/10 hover:text-white"
              >
                Discover Features
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/10 pt-8">
              <div>
                <p className="text-2xl font-bold text-white">10</p>
                <p className="mt-1 text-xs text-slate-500">IPL Teams</p>
              </div>

              <div className="h-9 w-px bg-white/10" />

              <div>
                <p className="text-2xl font-bold text-white">360°</p>
                <p className="mt-1 text-xs text-slate-500">Squad Analysis</p>
              </div>

              <div className="h-9 w-px bg-white/10" />

              <div>
                <p className="text-2xl font-bold text-white">Smart</p>
                <p className="mt-1 text-xs text-slate-500">Auction Insights</p>
              </div>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[35px] bg-linear-to-br from-blue-500/20 to-cyan-400/10 blur-2xl" />

            <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#101a2c] p-5 shadow-2xl shadow-black/40 sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Cricket Intelligence
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-white">
                    Auction Overview
                  </h3>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                  <BarChart3 size={23} />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-white/5 bg-white/4 p-4">
                  <p className="text-xs text-slate-500">Franchises</p>
                  <p className="mt-2 text-3xl font-bold text-white">10</p>
                  <p className="mt-1 text-xs text-emerald-400">
                    All IPL teams
                  </p>
                </div>

                <div className="rounded-2xl border border-white/5 bg-white/4 p-4">
                  <p className="text-xs text-slate-500">Squad Planning</p>
                  <p className="mt-2 text-3xl font-bold text-white">25</p>
                  <p className="mt-1 text-xs text-blue-400">
                    Maximum squad size
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-white/5 bg-white/4 p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Team Intelligence
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Squad planning overview
                    </p>
                  </div>

                  <Target size={20} className="text-cyan-400" />
                </div>

                <div className="space-y-4">
                  {[
                    { label: 'Team Composition', width: '85%' },
                    { label: 'Financial Planning', width: '72%' },
                    { label: 'Squad Balance', width: '91%' },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="text-slate-400">{item.label}</span>
                        <span className="font-semibold text-slate-300">
                          {item.width}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-blue-500 to-cyan-400"
                          style={{ width: item.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-blue-400/15 bg-blue-500/10 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                  <BrainCircuit size={21} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-white">
                    Smarter Squad Decisions
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Analyse, compare, plan, and build.
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute -right-4 top-16 hidden rounded-xl border border-white/10 bg-[#15233a] px-4 py-3 shadow-xl sm:block">
              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-emerald-400" />
                <span className="text-xs font-semibold text-slate-200">
                  Data-driven insights
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS SECTION */}
      <section className="border-y border-white/5 bg-[#0c1423] py-20">
        <div className="mx-auto max-w-375 px-5 sm:px-8 lg:px-12">
          <div className="mb-12 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-400">
              Platform Overview
            </p>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Everything You Need to Know
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
              A centralised platform for exploring teams, players, finances,
              and auction strategies.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {highlights.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/10 bg-[#111d30] p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:bg-[#14233a]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                    <Icon size={23} />
                  </div>

                  <p className="mt-6 text-3xl font-extrabold text-white">
                    {item.value}
                  </p>

                  <h3 className="mt-2 text-base font-bold text-slate-200">
                    {item.label}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="platform-features" className="scroll-mt-24 py-24">
        <div className="mx-auto max-w-375 px-5 sm:px-8 lg:px-12">
          <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-400">
                What You Can Do
              </p>

              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Explore the Platform
              </h2>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
                From detailed player information to building your own
                franchise squad, explore the tools designed for cricket
                analytics and auction intelligence.
              </p>
            </div>

            <button
              onClick={onExplore}
              className="group flex w-fit items-center gap-2 text-sm font-semibold text-blue-400 transition hover:text-cyan-300"
            >
              Open Dashboard
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </div>

          {/* CRICKET ANALYTICS & AUCTION INTELLIGENCE */}
          <div className="mb-12 grid gap-5 lg:grid-cols-3">

            {/* CRICKET ANALYTICS */}
            <div className="rounded-2xl border border-white/10 bg-[#0e1829] p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-400/30">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <Activity size={24} />
              </div>

              <h3 className="text-xl font-bold text-white">
                What is Cricket Analytics?
              </h3>

              <p className="mt-4 text-sm leading-7 text-slate-400">
                Cricket Analytics uses data, statistics, and performance
                information to understand the game beyond what we see on
                the field. It helps evaluate players, compare teams,
                identify strengths and weaknesses, and make informed
                cricket-related decisions.
              </p>
            </div>

            {/* AUCTION INTELLIGENCE */}
            <div className="rounded-2xl border border-white/10 bg-[#0e1829] p-7 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/30">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                <BrainCircuit size={24} />
              </div>

              <h3 className="text-xl font-bold text-white">
                What is Auction Intelligence?
              </h3>

              <p className="mt-4 text-sm leading-7 text-slate-400">
                Auction Intelligence combines cricket knowledge with
                financial and squad analysis. It helps understand player
                requirements, team budgets, available auction options,
                squad balance, and the strategic decisions involved in
                building a competitive IPL team.
              </p>
            </div>

            {/* UNDERSTANDING IPL AUCTIONS */}
            <div className="rounded-2xl border border-white/10 bg-[#0e1829] p-7 transition duration-300 hover:-translate-y-1 hover:border-emerald-400/30">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <Gavel size={24} />
              </div>

              <h3 className="text-xl font-bold text-white">
                Understanding IPL Auctions
              </h3>

              <p className="mt-4 text-sm leading-7 text-slate-400">
                CricketIntel helps users explore how franchises approach
                an IPL auction. Examine retained and released players,
                analyse remaining purses, identify missing squad roles,
                compare potential targets, and experiment with building
                a balanced squad within auction restrictions.
              </p>
            </div>
          </div>

          {/* PLATFORM FEATURE CARDS */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon

              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-white/10 bg-[#0e1829] p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:bg-[#111f34]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 transition group-hover:bg-blue-500/20">
                      <Icon size={23} />
                    </div>

                    <span className="text-sm font-bold text-slate-700">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="mt-7 text-xl font-bold text-white">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    {feature.description}
                  </p>

                  <button
                    type="button"
                    onClick={() => onNavigate(feature.page)}
                    className="mt-6 flex items-center gap-2 text-sm font-semibold text-blue-400 transition group-hover:text-cyan-300"
                  >
                    Explore
                    <ArrowRight
                      size={15}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section className="border-y border-white/5 bg-[#0c1423] py-24">
        <div className="mx-auto grid max-w-375 items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:px-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-400">
              About CricketIntel
            </p>

            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              Bringing Cricket and Data Analytics Together.
            </h2>

            <p className="mt-6 text-sm leading-8 text-slate-400 sm:text-base">
              CricketIntel is an IPL auction intelligence platform built to
              make cricket data easier to explore and understand. It brings
              together franchise information, player records, financial
              analysis, and squad planning in one place.
            </p>

            <p className="mt-5 text-sm leading-8 text-slate-400 sm:text-base">
              Whether you want to compare teams, examine the auction pool,
              understand squad requirements, or create your own team, the
              platform provides an interactive environment to explore
              different possibilities.
            </p>

            <button
              onClick={onExplore}
              className="group mt-9 flex items-center gap-3 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-blue-500"
            >
              Get Started
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </div>

          <div className="relative">
            <div className="absolute -inset-5 rounded-[30px] bg-blue-500/10 blur-2xl" />

            <div className="relative rounded-3xl border border-white/10 bg-[#111d30] p-7 sm:p-9">
              <div className="border-b border-white/10 pb-6">
                <h3 className="text-xl font-bold text-white">
                  What You Can Do
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Everything in one platform
                </p>
              </div>

              <div className="mt-7 space-y-5">
                {[
                  'Explore franchise and player data',
                  'Compare team financial positions',
                  'Identify squad strengths and weaknesses',
                  'Plan your own auction squad',
                  'Build and evaluate your Playing XI',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                      <ShieldCheck size={16} />
                    </div>

                    <p className="text-sm text-slate-300">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden py-24">
        <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-blue-600/15 blur-[100px]" />

        <div className="relative mx-auto max-w-4xl px-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
            <Trophy size={30} />
          </div>

          <h2 className="mt-8 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Ready to Explore
            <span className="mt-2 block bg-linear-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              Cricket Intelligence?
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
            Explore IPL franchises, analyse players, understand auction
            strategies, and build your own dream squad.
          </p>

          <button
            onClick={onExplore}
            className="group mx-auto mt-9 flex items-center gap-3 rounded-xl bg-blue-600 px-8 py-4 text-sm font-bold text-white shadow-xl shadow-blue-600/20 transition hover:-translate-y-1 hover:bg-blue-500"
          >
            Launch Dashboard
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-[#070b14]">
        <div className="mx-auto flex max-w-375 flex-col items-center justify-between gap-4 px-5 py-8 text-center sm:px-8 md:flex-row md:text-left lg:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            IPL 2027 Auction Intelligence
          </p>

          <p className="text-xs text-slate-600">
            Cricket meets data. Decisions meet intelligence.
          </p>
        </div>
      </footer>
    </div>
  )
}