import { useEffect, useState } from 'react'
import { loadGrammar, type GrammarPoint } from './grammar'

/** All grammar points, loaded once on first use. */
export function useGrammar() {
  const [points, setPoints] = useState<GrammarPoint[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    loadGrammar().then(
      (p) => alive && setPoints(p),
      (e) => {
        console.error(e)
        if (alive) setError(true)
      },
    )
    return () => {
      alive = false
    }
  }, [])
  return { points, error }
}
