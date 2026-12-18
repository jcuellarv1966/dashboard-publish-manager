import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import {
  saveVideo,
  getAllVideos,
  deleteVideo,
  savePendingFile,
  getAllPendingFiles,
  deletePendingFile,
  clearPendingFiles,
} from './indexedDB'

function createStrictMockIndexedDB() {
  const stores: Record<string, Map<string, any>> = {}

  const mockIndexedDB = {
    open: (_name: string, _version?: number) => {
      const request: any = {
        result: null,
        error: null,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
      }

      queueMicrotask(() => {
        const db: any = {
          objectStoreNames: {
            contains: (storeName: string) => Boolean(stores[storeName]),
          },
          createObjectStore: (storeName: string) => {
            stores[storeName] = stores[storeName] || new Map()
            return {}
          },
          close: vi.fn(),
          transaction: (storeName: string) => {
            // Simula la regla del estándar IndexedDB: la transacción expira al terminar el tick actual
            let active = true
            const tx: any = {
              error: null,
              oncomplete: null,
              onerror: null,
              onabort: null,
              objectStore: (name: string) => ({
                put: (record: any) => {
                  if (!active) {
                    throw new DOMException(
                      "Failed to execute 'put' on 'IDBObjectStore': The transaction has finished.",
                      'TransactionInactiveError'
                    )
                  }
                  stores[name] = stores[name] || new Map()
                  stores[name].set(record.id, record)
                  return {}
                },
                delete: (id: string) => {
                  if (!active) {
                    throw new DOMException(
                      "Failed to execute 'delete' on 'IDBObjectStore': The transaction has finished.",
                      'TransactionInactiveError'
                    )
                  }
                  stores[name]?.delete(id)
                  return {}
                },
                clear: () => {
                  if (!active) {
                    throw new DOMException(
                      "Failed to execute 'clear' on 'IDBObjectStore': The transaction has finished.",
                      'TransactionInactiveError'
                    )
                  }
                  stores[name]?.clear()
                  return {}
                },
                getAll: () => {
                  if (!active) {
                    throw new DOMException(
                      "Failed to execute 'getAll' on 'IDBObjectStore': The transaction has finished.",
                      'TransactionInactiveError'
                    )
                  }
                  const req: any = {
                    result: Array.from(stores[name]?.values() ?? []),
                    error: null,
                    onsuccess: null,
                    onerror: null,
                  }
                  queueMicrotask(() => {
                    req.onsuccess?.()
                  })
                  return req
                },
              }),
            }

            queueMicrotask(() => {
              active = false
              queueMicrotask(() => {
                tx.oncomplete?.()
              })
            })

            return tx
          },
        }

        request.result = db
        request.onupgradeneeded?.()
        request.onsuccess?.()
      })

      return request
    },
  }

  return { mockIndexedDB, stores }
}

describe('indexedDB persistence', () => {
  const originalIndexedDB = globalThis.indexedDB

  beforeEach(() => {
    const { mockIndexedDB } = createStrictMockIndexedDB()
    Object.defineProperty(globalThis, 'indexedDB', {
      value: mockIndexedDB,
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      value: originalIndexedDB,
      configurable: true,
      writable: true,
    })
  })

  it('guarda y recupera videos sin TransactionInactiveError aunque arrayBuffer sea asíncrono', async () => {
    const blob = new Blob(['video-bytes'], { type: 'video/mp4' })
    // Simular arrayBuffer() asíncrono como en navegadores reales
    Object.defineProperty(blob, 'arrayBuffer', {
      value: async () => new Uint8Array([1, 2, 3, 4]).buffer,
    })

    await saveVideo({
      id: 'vid-1',
      name: 'demo.mp4',
      size: 4,
      type: 'video/mp4',
      blob,
    })

    const loaded = await getAllVideos()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].id).toBe('vid-1')
    expect(loaded[0].name).toBe('demo.mp4')
    expect(loaded[0].size).toBe(4)
    expect(loaded[0].type).toBe('video/mp4')
    expect(loaded[0].blob.size).toBe(4)

    await deleteVideo('vid-1')
    const afterDelete = await getAllVideos()
    expect(afterDelete).toHaveLength(0)
  })

  it('guarda, recupera, elimina y limpia archivos pendientes', async () => {
    const blob = new Blob(['pending-bytes'], { type: 'video/mp4' })
    Object.defineProperty(blob, 'arrayBuffer', {
      value: async () => new Uint8Array([10, 20, 30]).buffer,
    })

    await savePendingFile({
      id: 'pend-1',
      name: 'pendiente.mp4',
      size: 3,
      type: 'video/mp4',
      blob,
    })

    const loaded = await getAllPendingFiles()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].name).toBe('pendiente.mp4')

    await deletePendingFile('pend-1')
    expect(await getAllPendingFiles()).toHaveLength(0)

    await savePendingFile({
      id: 'pend-2',
      name: 'pendiente2.mp4',
      size: 3,
      type: 'video/mp4',
      blob,
    })
    await clearPendingFiles()
    expect(await getAllPendingFiles()).toHaveLength(0)
  })
})
