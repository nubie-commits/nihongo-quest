import { useCallback, useEffect, useState } from 'react'
import { useProgress } from '../hooks/useProgress'
import { loadDict, type Dict } from './dict'
import { myWordIds, starWord, unstarWord } from './myWords'

/** The dictionary data, loaded on first use. */
export function useDict(): { dict: Dict | null; error: boolean } {
  const [dict, setDict] = useState<Dict | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    loadDict().then((d) => alive && setDict(d), () => alive && setError(true))
    return () => { alive = false }
  }, [])
  return { dict, error }
}

/** Starred word ids (newest first) and a toggle that also keeps Review's due count fresh. */
export function useMyWords() {
  const [ids, setIds] = useState<number[] | null>(null)
  const { refreshDue } = useProgress()
  useEffect(() => {
    myWordIds().then(setIds)
  }, [])
  const toggle = useCallback(async (id: number) => {
    if ((await myWordIds()).includes(id)) await unstarWord(id)
    else await starWord(id)
    setIds(await myWordIds())
    await refreshDue()
  }, [refreshDue])
  return { ids, toggle }
}
