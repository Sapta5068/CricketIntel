import type { ReactNode } from 'react'
import { MoreHorizontal } from 'lucide-react'

interface ChartCardProps {
  title: string
  subtitle: string
  children: ReactNode
  theme: 'dark' | 'light'
  actionLabel?: string
  onAction?: () => void
  height?: number
}

export default function ChartCard({
  title,
  subtitle,
  children,
  theme,
  actionLabel,
  onAction,
  height = 300,
}: ChartCardProps) {
  const isDark = theme === 'dark'

  return (
    <section
      className={`
        min-w-0 overflow-hidden rounded-2xl border p-5
        transition-colors duration-200
        ${
          isDark
            ? 'border-slate-800 bg-[#101a2b]'
            : 'border-slate-200 bg-white shadow-sm'
        }
      `}
    >
      {/* HEADER */}
      <div className="mb-6 flex items-start justify-between gap-4">

        <div className="min-w-0">

          <h3
            className={`
              text-base font-bold tracking-tight
              ${isDark ? 'text-white' : 'text-slate-900'}
            `}
          >
            {title}
          </h3>

          <p
            className={`
              mt-1.5 text-xs leading-5
              ${isDark ? 'text-slate-500' : 'text-slate-500'}
            `}
          >
            {subtitle}
          </p>

        </div>

        {/* OPTIONAL ACTION */}
        {actionLabel ? (
          <button
            onClick={onAction}
            className={`
              shrink-0 rounded-lg px-3 py-2 text-xs font-semibold
              transition
              ${
                isDark
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }
            `}
          >
            {actionLabel}
          </button>
        ) : (
          <button
            aria-label={`More options for ${title}`}
            className={`
              rounded-lg p-1.5 transition
              ${
                isDark
                  ? 'text-slate-500 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              }
            `}
          >
            <MoreHorizontal size={20} />
          </button>
        )}

      </div>

      {/* CHART CONTENT */}
      <div
        className="relative w-full min-w-0"
        style={{ height: `${height}px` }}
      >
        {children}
      </div>

    </section>
  )
}