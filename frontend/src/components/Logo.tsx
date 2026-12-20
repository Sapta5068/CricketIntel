import { Activity } from 'lucide-react'

interface LogoProps {
  /** Hide the text and show only the icon (collapsed sidebar). */
  iconOnly?: boolean
  /** 'md' for navbars and the sidebar, 'sm' for footers. */
  size?: 'sm' | 'md'
}

// Single source of truth for the CricketIntel brand mark.
export default function Logo({ iconOnly = false, size = 'md' }: LogoProps) {
  const box = size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-10 w-10 rounded-xl'
  const icon = size === 'sm' ? 19 : 23

  return (
    <div className="flex items-center gap-3 overflow-hidden">
      <div
        className={`flex shrink-0 items-center justify-center bg-linear-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/20 ${box}`}
      >
        <Activity size={icon} className="text-white" />
      </div>

      {!iconOnly && (
        <div className="whitespace-nowrap">
          <p
            className={`font-bold tracking-tight text-[#22D3EE] ${
              size === 'sm' ? 'text-sm' : 'text-lg'
            }`}
          >
            CricketIntel
          </p>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
            Auction Intelligence
          </p>
        </div>
      )}
    </div>
  )
}