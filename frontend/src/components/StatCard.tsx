import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle: string
  icon: LucideIcon
  theme: 'dark' | 'light'
  accent?: 'blue' | 'green' | 'purple' | 'orange'
}

const accentStyles = {
  blue: {
    icon: 'bg-blue-500/10 text-blue-500',
    indicator: 'bg-blue-500',
  },
  green: {
    icon: 'bg-emerald-500/10 text-emerald-500',
    indicator: 'bg-emerald-500',
  },
  purple: {
    icon: 'bg-violet-500/10 text-violet-500',
    indicator: 'bg-violet-500',
  },
  orange: {
    icon: 'bg-orange-500/10 text-orange-500',
    indicator: 'bg-orange-500',
  },
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  theme,
  accent = 'blue',
}: StatCardProps) {
  const isDark = theme === 'dark'
  const colors = accentStyles[accent]

  return (
    <div
      className={`
        group relative overflow-hidden rounded-2xl border p-5
        transition-all duration-300 hover:-translate-y-1
        ${
          isDark
            ? 'border-slate-800 bg-[#101a2b] hover:border-slate-700'
            : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/50'
        }
      `}
    >
      {/* TOP SECTION */}
      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">

          <p
            className={`
              text-xs font-semibold tracking-wide
              ${isDark ? 'text-slate-400' : 'text-slate-500'}
            `}
          >
            {title}
          </p>

          <h3
            className={`
              mt-4 text-2xl font-extrabold tracking-tight
              sm:text-3xl
              ${isDark ? 'text-white' : 'text-slate-900'}
            `}
          >
            {value}
          </h3>

        </div>

        {/* ICON */}
        <div
          className={`
            flex h-11 w-11 shrink-0 items-center justify-center
            rounded-xl ${colors.icon}
          `}
        >
          <Icon size={21} strokeWidth={2} />
        </div>

      </div>

      {/* BOTTOM SECTION */}
      <div className="mt-5 flex items-center gap-2">

        <span
          className={`h-1.5 w-1.5 rounded-full ${colors.indicator}`}
        />

        <p
          className={`
            text-[11px] font-medium
            ${isDark ? 'text-slate-500' : 'text-slate-400'}
          `}
        >
          {subtitle}
        </p>

      </div>

      {/* DECORATIVE BACKGROUND */}
      <div
        className={`
          pointer-events-none absolute -bottom-10 -right-10
          h-28 w-28 rounded-full opacity-[0.035]
          blur-2xl ${colors.indicator}
        `}
      />

    </div>
  )
}