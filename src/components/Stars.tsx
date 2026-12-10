import { useT } from '../i18n/useT'
import { Star } from './Icons'

export function Stars({ n, size = 16, animate = false }: { n: number; size?: number; animate?: boolean }) {
  const { t } = useT()
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={t('stars', { n })}>
      {[1, 2, 3].map((i) => (
        <Star key={i} filled={i <= n} width={size} height={size}
          className={`${i <= n ? 'text-gold' : 'text-line'} ${animate && i <= n ? 'animate-pop' : ''}`}
          style={animate ? { animationDelay: `${i * 180}ms`, animationFillMode: 'both' } : undefined} />
      ))}
    </span>
  )
}
