import { cn } from '@/lib/utils'

export function SceneFallback({ className, size = 'lg' }) {
  return (
    <div
      className={cn(
        'relative',
        size === 'lg' ? 'h-72 w-72 sm:h-80 sm:w-80' : 'h-40 w-40',
        className,
      )}
      aria-hidden
    >
      <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_34%_26%,#EDE9FE,#A78BFA_36%,#5B21B6_64%,#140D24_92%)] shadow-[0_0_140px_-20px_rgb(var(--accent)/0.9)]" />
      <span className="absolute inset-[14%] rounded-full bg-[radial-gradient(circle_at_60%_70%,rgb(244,114,182/0.35),transparent_62%)]" />
      <span className="absolute inset-[-16%] rounded-full border border-line/[0.25]" />
      <span className="absolute inset-[-30%] rotate-[18deg] rounded-full border border-magenta/[0.25]" />
      <span className="absolute inset-[-6%] -rotate-[12deg] rounded-full border border-azure/[0.30]" />
      <span className="absolute left-[8%] top-[10%] h-2.5 w-2.5 rounded-full bg-[#DDD6FE] shadow-[0_0_18px_4px_rgb(167,139,250/0.8)]" />
    </div>
  )
}
