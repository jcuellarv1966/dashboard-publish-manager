import { describe, expect, it, beforeEach, vi } from 'vitest'
import {
  saveVideo,
  getAllVideos,
  deleteVideo,
  savePendingFile,
  getAllPendingFiles,
  clearPendingFiles,
} from '../../lib/indexedDB'
import { makeVideo, makeVideos, makeBigFile, BIG_VIDEO_BYTES } from './testData'

const ORIGINAL_IDB = globalThis.indexedDB

function installMockIDB() {
  const stores: Record<string, Map<string, any>> = {}
  const db: any = {
    objectStoreNames: { contains: (n: string) => Boolean(stores[n]) },
    createObjectStore: (n: string) => {
      stores[n] = stores[n] || new Map()
      return {}
    },
    close: vi.fn(),
    transaction: (n: string) => {
      let active = true
      const tx: any = {
        error: null,
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore: () => ({
          put: (r: any) => {
            if (!active) throw new DOMException('tx inactiva', 'TransactionInactiveError')
            stores[n]!.set(r.id, r)
          },
          delete: (i: string) => stores[n]?.delete(i),
          clear: () => stores[n]?.clear(),
          getAll: () => {
            const req: any = { result: Array.from(stores[n]?.values() ?? []) }
            queueMicrotask(() => req.onsuccess?.())
            return req
          },
        }),
      }
      queueMicrotask(() => {
        active = false
        queueMicrotask(() => tx.oncomplete?.())
      })
      return tx
    },
  }
  const request: any = { result: db, onsuccess: null, onerror: null, onupgradeneeded: null }
  queueMicrotask(() => {
    request.onupgradeneeded?.()
    request.onsuccess?.()
  })
  Object.defineProperty(globalThis, 'indexedDB', {
    value: { open: () => request },
    configurable: true,
    writable: true,
  })
  return { stores }
}

describe('Auditoría de stress: volumen alto y concurrencia', () => {
  beforeEach(() => {
    installMockIDB()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      value: ORIGINAL_IDB,
      configurable: true,
      writable: true,
    })
  })

  it('stress: escribir 500 videos de forma secuencial', async () => {
    const videos = makeVideos(500)
    const start = performance.now()
    for (const v of videos) {
      await saveVideo({
        id: v.id,
        name: v.name,
        size: v.size,
        type: v.type,
        blob: new Blob([v.name], { type: v.type }),
      })
    }
    const elapsed = performance.now() - start

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(500)
    expect(elapsed).toBeLessThan(15000)
  })

  it('stress: escribir 200 videos de forma concurrente (Promise.all)', async () => {
    const videos = makeVideos(200)
    await Promise.all(
      videos.map((v) =>
        saveVideo({
          id: v.id,
          name: v.name,
          size: v.size,
          type: v.type,
          blob: new Blob([v.name], { type: v.type }),
        })
      )
    )

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(200)
  })

  it('stress: mezcla de writes, reads y deletes concurrentes sin fallar', async () => {
    const seeds = makeVideos(100)
    for (const v of seeds) {
      await saveVideo({
        id: v.id,
        name: v.name,
        size: v.size,
        type: v.type,
        blob: new Blob([v.name], { type: v.type }),
      })
    }

    const ops: Promise<any>[] = []
    const news = makeVideos(50)
    for (const v of news) {
      ops.push(
        saveVideo({
          id: v.id,
          name: v.name,
          size: v.size,
          type: v.type,
          blob: new Blob([v.name], { type: v.type }),
        })
      )
    }
    for (let i = 0; i < 30; i++) {
      ops.push(deleteVideo(seeds[i].id))
    }
    for (let i = 0; i < 20; i++) {
      ops.push(getAllVideos())
    }

    const results = await Promise.allSettled(ops)
    const failures = results.filter((r) => r.status === 'rejected')
    expect(failures).toHaveLength(0)

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(120)
  })

  it('stress: archivos pendientes masivos (1000) luego limpieza total', async () => {
    const pendings = makeVideos(1000).map((v) => ({
      id: v.id,
      name: v.name,
      size: v.size,
      type: v.type,
      blob: new Blob([v.name], { type: v.type }),
    }))
    await Promise.all(pendings.map((p) => savePendingFile(p)))

    const loaded = await getAllPendingFiles()
    expect(loaded).toHaveLength(1000)

    await clearPendingFiles()
    const after = await getAllPendingFiles()
    expect(after).toHaveLength(0)
  })

  it('stress: archivo de 50 MB no bloquea la escritura de videos pequeños', async () => {
    const big = makeBigFile()
    const smalls = makeVideos(30)

    const bigPromise = saveVideo({
      id: 'big-stress',
      name: big.name,
      size: big.size,
      type: big.type,
      blob: big,
    })

    const smallPromises = smalls.map((v) =>
      saveVideo({
        id: v.id,
        name: v.name,
        size: v.size,
        type: v.type,
        blob: new Blob([v.name], { type: v.type }),
      })
    )

    await Promise.all([bigPromise, ...smallPromises])

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(31)
    expect(loaded.some((v) => v.id === 'big-stress')).toBe(true)
  })
})
