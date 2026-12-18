import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import {
  saveVideo,
  getAllVideos,
  deleteVideo,
  savePendingFile,
  clearPendingFiles,
} from '../../lib/indexedDB'
import { makeVideo } from './testData'

const ORIGINAL_IDB = globalThis.indexedDB

function installFailingIDB() {
  const request: any = {
    result: null,
    error: new DOMException('IndexedDB falló', 'UnknownError'),
    onsuccess: null,
    onerror: null,
    onupgradeneeded: null,
  }
  queueMicrotask(() => {
    request.onerror?.()
  })
  Object.defineProperty(globalThis, 'indexedDB', {
    value: { open: () => request },
    configurable: true,
    writable: true,
  })
  return request
}

describe('Auditoría de resiliencia: fallos y recuperación', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      value: ORIGINAL_IDB,
      configurable: true,
      writable: true,
    })
  })

  it('resiliencia: IndexedDB no disponible rechaza con mensaje claro', async () => {
    Object.defineProperty(globalThis, 'indexedDB', {
      value: undefined,
      configurable: true,
      writable: true,
    })

    await expect(
      saveVideo({
        id: 'no-idb',
        name: 'x.mp4',
        size: 1,
        type: 'video/mp4',
        blob: new Blob(['x'], { type: 'video/mp4' }),
      })
    ).rejects.toThrow(/IndexedDB no está disponible/)
  })

  it('resiliencia: IndexedDB error al abrir rechaza la operación', async () => {
    installFailingIDB()

    await expect(
      saveVideo({
        id: 'fail-open',
        name: 'x.mp4',
        size: 1,
        type: 'video/mp4',
        blob: new Blob(['x'], { type: 'video/mp4' }),
      })
    ).rejects.toThrow()
  })

  it('resiliencia: delete de id inexistente no lanza excepción no controlada', async () => {
    const stores: Record<string, Map<string, any>> = { videos: new Map() }
    const db: any = {
      objectStoreNames: { contains: () => true },
      createObjectStore: () => {},
      close: vi.fn(),
      transaction: () => {
        const tx: any = {
          error: null,
          oncomplete: null,
          onerror: null,
          onabort: null,
          objectStore: () => ({
            delete: () => stores.videos.delete('no-existe'),
          }),
        }
        queueMicrotask(() => {
          tx.active = false
          queueMicrotask(() => tx.oncomplete?.())
        })
        return tx
      },
    }
    const request: any = { result: db, onsuccess: null, onupgradeneeded: null }
    queueMicrotask(() => {
      request.onupgradeneeded?.()
      request.onsuccess?.()
    })
    Object.defineProperty(globalThis, 'indexedDB', {
      value: { open: () => request },
      configurable: true,
      writable: true,
    })

    await expect(deleteVideo('no-existe')).resolves.toBeUndefined()
  })

  it('resiliencia: clearPendingFiles no falla aunque el store esté vacío', async () => {
    const stores: Record<string, Map<string, any>> = {}
    const db: any = {
      objectStoreNames: { contains: () => false },
      createObjectStore: (n: string) => {
        stores[n] = new Map()
      },
      close: vi.fn(),
      transaction: () => {
        const tx: any = {
          error: null,
          oncomplete: null,
          onerror: null,
          onabort: null,
          objectStore: () => ({
            clear: () => {},
          }),
        }
        queueMicrotask(() => {
          tx.active = false
          queueMicrotask(() => tx.oncomplete?.())
        })
        return tx
      },
    }
    const request: any = { result: db, onsuccess: null, onupgradeneeded: null }
    queueMicrotask(() => {
      request.onupgradeneeded?.()
      request.onsuccess?.()
    })
    Object.defineProperty(globalThis, 'indexedDB', {
      value: { open: () => request },
      configurable: true,
      writable: true,
    })

    await expect(clearPendingFiles()).resolves.toBeUndefined()
  })

  it('resiliencia: lectura de registro con buffer corrupto devuelve objeto válido', async () => {
    const stores: Record<string, Map<string, any>> = { videos: new Map() }
    stores.videos.set('corrupto', {
      id: 'corrupto',
      name: 'corrupto.mp4',
      size: 0,
      type: 'video/mp4',
      buffer: null,
    })
    const db: any = {
      objectStoreNames: { contains: () => true },
      close: vi.fn(),
      transaction: () => {
        const tx: any = {
          error: null,
          oncomplete: null,
          onerror: null,
          onabort: null,
          objectStore: () => ({
            getAll: () => {
              const req: any = {
                result: Array.from(stores.videos.values()),
              }
              queueMicrotask(() => req.onsuccess?.())
              return req
            },
          }),
        }
        queueMicrotask(() => {
          tx.active = false
          queueMicrotask(() => tx.oncomplete?.())
        })
        return tx
      },
    }
    const request: any = { result: db, onsuccess: null, onupgradeneeded: null }
    queueMicrotask(() => {
      request.onupgradeneeded?.()
      request.onsuccess?.()
    })
    Object.defineProperty(globalThis, 'indexedDB', {
      value: { open: () => request },
      configurable: true,
      writable: true,
    })

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].id).toBe('corrupto')
    expect(loaded[0].blob).toBeInstanceOf(Blob)
  })

  it('resiliencia: savePendingFile y getAllPendingFiles sobreviven a store ausente', async () => {
    const stores: Record<string, Map<string, any>> = {}
    const db: any = {
      objectStoreNames: { contains: (n: string) => Boolean(stores[n]) },
      createObjectStore: (n: string) => {
        stores[n] = new Map()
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
              if (!active) throw new DOMException('inactiva', 'TransactionInactiveError')
              stores[n]!.set(r.id, r)
            },
            getAll: () => {
              const req: any = {
                result: Array.from(stores[n]?.values() ?? []),
              }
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
    const request: any = { result: db, onsuccess: null, onupgradeneeded: null }
    queueMicrotask(() => {
      request.onupgradeneeded?.()
      request.onsuccess?.()
    })
    Object.defineProperty(globalThis, 'indexedDB', {
      value: { open: () => request },
      configurable: true,
      writable: true,
    })

    const file = makeVideo({ id: 'pend-resiliente' })
    await savePendingFile({
      id: file.id,
      name: file.name,
      size: file.size,
      type: file.type,
      blob: new Blob([file.name], { type: file.type }),
    })

    const loaded = await getAllPendingFiles()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].id).toBe('pend-resiliente')
  })
})
