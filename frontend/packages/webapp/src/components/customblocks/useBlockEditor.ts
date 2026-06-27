import { useCallback, useEffect, useRef, useState } from 'react'
import type { CustomBlock, CustomBlockType } from '../../lib/variants'
import { makeBlock } from './constants'

/**
 * Working state for the custom-blocks editor. Owns the block array + current selection and persists
 * changes via `onPersist` on a debounce. It is seeded once from `initial` (per variant id); it does
 * NOT re-seed on every refetch, so an in-flight edit / the current selection survive the
 * autosave → re-render cycle. Block ids are client-generated and round-tripped by the server.
 */
export function useBlockEditor(
  initial: CustomBlock[],
  onPersist: (blocks: CustomBlock[]) => void,
  seedKey: string,
) {
  const [blocks, setBlocks] = useState<CustomBlock[]>(initial)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Re-seed only when the variant changes (not on autosave refetches).
  const seededFor = useRef(seedKey)
  useEffect(() => {
    if (seededFor.current !== seedKey) {
      seededFor.current = seedKey
      setBlocks(initial)
      setSelectedId(null)
    }
  }, [seedKey, initial])

  // Debounced persistence. Skip the first run so seeding doesn't trigger a save.
  const persistRef = useRef(onPersist)
  persistRef.current = onPersist
  const dirty = useRef(false)
  useEffect(() => {
    if (!dirty.current) return
    const t = setTimeout(() => persistRef.current(blocks), 500)
    return () => clearTimeout(t)
  }, [blocks])

  const mutate = useCallback((fn: (prev: CustomBlock[]) => CustomBlock[]) => {
    dirty.current = true
    setBlocks(fn)
  }, [])

  const add = useCallback((type: CustomBlockType) => {
    let id = ''
    mutate((prev) => {
      const maxZ = prev.reduce((m, b) => Math.max(m, b.z), 0)
      const block = makeBlock(type, maxZ + 1)
      id = block.id
      return [...prev, block]
    })
    setSelectedId(id)
  }, [mutate])

  const update = useCallback((id: string, patch: Partial<CustomBlock>) => {
    mutate((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }, [mutate])

  const remove = useCallback((id: string) => {
    mutate((prev) => prev.filter((b) => b.id !== id))
    setSelectedId((cur) => (cur === id ? null : cur))
  }, [mutate])

  const reorderZ = useCallback((id: string, dir: 'front' | 'back') => {
    mutate((prev) => {
      const zs = prev.map((b) => b.z)
      const target = dir === 'front' ? Math.max(0, ...zs) + 1 : Math.min(0, ...zs) - 1
      return prev.map((b) => (b.id === id ? { ...b, z: target } : b))
    })
  }, [mutate])

  const selected = blocks.find((b) => b.id === selectedId) ?? null

  return { blocks, selected, selectedId, select: setSelectedId, add, update, remove, reorderZ }
}

export type BlockEditor = ReturnType<typeof useBlockEditor>
