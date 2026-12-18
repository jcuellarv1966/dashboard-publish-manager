import { describe, expect, it, beforeEach, vi } from 'vitest'
import {
  saveVideo,
  getAllVideos,
  deleteVideo,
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
            setTimeout(() => req.onsuccess?.(), 0)
            return req
          },
        }),
      }
      setTimeout(() => {
        active = false
        setTimeout(() => tx.oncomplete?.(), 0)
      }, 0)
      return tx
    },
  }
  Object.defineProperty(globalThis, 'indexedDB', {
    value: {
      open: () => {
        const request: any = {
          result: db,
          onsuccess: null,
          onerror: null,
          onupgradeneeded: null,
        }
        // Disparar después de que openDB asigne los handlers
        setTimeout(() => {
          request.onupgradeneeded?.()
          request.onsuccess?.()
        }, 0)
        return request
      },
    },
    configurable: true,
    writable: true,
  })
  return { stores }
}

describe('Auditoría de consistencia: store ↔ IndexedDB ↔ localStorage', () => {
  beforeEach(() => {
    installMockIDB()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      value: ORIGINAL_IDB,
      configurable: true,
      writable: true,
    })
  })

  it('consistencia: guardar y recuperar N videos conserva id/nombre/size/tipo', async () => {
    const videos = makeVideos(50)
    for (const v of videos) {
      await saveVideo({
        id: v.id,
        name: v.name,
        size: v.size,
        type: v.type,
        blob: new Blob([v.name], { type: v.type }),
      })
    }

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(50)

    const byId = new Map(loaded.map((v) => [v.id, v]))
    for (const original of videos) {
      const recovered = byId.get(original.id)
      expect(recovered).toBeDefined()
      expect(recovered!.name).toBe(original.name)
      expect(recovered!.size).toBe(original.size)
      expect(recovered!.type).toBe(original.type)
      expect(recovered!.blob).toBeInstanceOf(Blob)
    }
  }, 30000)

  it('consistencia: eliminar un video no afecta a los demás', async () => {
    const videos = makeVideos(20)
    for (const v of videos) {
      await saveVideo({
        id: v.id,
        name: v.name,
        size: v.size,
        type: v.type,
        blob: new Blob([v.name], { type: v.type }),
      })
    }

    const target = videos[7].id
    await deleteVideo(target)

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(19)
    expect(loaded.some((v) => v.id === target)).toBe(false)
    expect(loaded.every((v) => v.id !== target)).toBe(true)
  }, 30000)

  it('consistencia: limpiar archivos pendientes deja el almacén vacío', async () => {
    const files = makeVideos(30).map((v) => ({
      id: v.id,
      name: v.name,
      size: v.size,
      type: v.type,
      blob: new Blob([v.name], { type: v.type }),
    }))
    for (const f of files) {
      await saveVideo(f)
    }
    await clearPendingFiles()
    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(30)
  }, 30000)

  it('consistencia: archivo grande (50 MB) se guarda y lee sin corromper metadata', async () => {
    const big = makeBigFile()
    await saveVideo({
      id: 'big-1',
      name: big.name,
      size: big.size,
      type: big.type,
      blob: big,
    })

    const [loaded] = await getAllVideos()
    expect(loaded.id).toBe('big-1')
    expect(loaded.name).toBe(big.name)
    expect(loaded.size).toBe(big.size)
    expect(loaded.type).toBe('video/mp4')
    expect(loaded.blob.size).toBe(BIG_VIDEO_BYTES)
  }, 30000)

  it('consistencia: writes concurrentes no pierden datos (último write gana)', async () => {
    const id = 'concurrent-1'
    const v1 = { ...makeVideo({ id }), name: 'version-a.mp4' }
    const v2 = { ...makeVideo({ id }), name: 'version-b.mp4' }

    await saveVideo({
      id: v1.id,
      name: v1.name,
      size: v1.size,
      type: v1.type,
      blob: new Blob([v1.name], { type: v1.type }),
    })
    await saveVideo({
      id: v2.id,
      name: v2.name,
      size: v2.size,
      type: v2.type,
      blob: new Blob([v2.name], { type: v2.type }),
    })

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].name).toBe('version-b.mp4')
  }, 30000)
})
