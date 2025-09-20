// Cache management utilities for MSAdvisor
import { CacheConfig, CacheEntry } from '../types'

// Default cache configuration
const DEFAULT_CACHE_CONFIG: CacheConfig = {
  stockData: { ttl: 3600000 }, // 1 hour
  news: { ttl: 1800000 }, // 30 minutes
  companyInfo: { ttl: 86400000 }, // 24 hours
  strategies: { ttl: 3600000 } // 1 hour
}

// Cache version for invalidation
const CACHE_VERSION = '1.0.0'

type CacheType = keyof CacheConfig
type StoreName = 'stockData' | 'news' | 'companyInfo' | 'strategies'

interface CacheStats {
  localStorage: { count: number; size: number }
  indexedDB: Record<StoreName, number>
}

class CacheManager {
  private config: CacheConfig
  private storagePrefix: string
  private dbName: string
  private dbVersion: number
  private db: IDBDatabase | null

  constructor(config: CacheConfig = DEFAULT_CACHE_CONFIG) {
    this.config = config
    this.storagePrefix = 'msadvisor_cache_'
    this.dbName = 'MSAdvisorCache'
    this.dbVersion = 1
    this.db = null
    this.initIndexedDB()
  }

  // Initialize IndexedDB for large data storage
  async initIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion)
      
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        this.db = request.result
        resolve(this.db)
      }
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result
        
        // Create object stores
        const storeNames: StoreName[] = ['stockData', 'news', 'companyInfo', 'strategies']
        storeNames.forEach(storeName => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'key' })
          }
        })
      }
    })
  }

  // Generate cache key
  generateKey(type: string, identifier: string, params: Record<string, any> = {}): string {
    const paramString = Object.keys(params).length > 0 
      ? '_' + Object.entries(params).map(([k, v]) => `${k}=${v}`).join('_')
      : ''
    return `${type}_${identifier}${paramString}`
  }

  // Check if cache entry is valid
  isValidEntry(entry: CacheEntry | null): boolean {
    if (!entry) return false
    if (entry.version !== CACHE_VERSION) return false
    if (Date.now() > entry.expiry) return false
    return true
  }

  // Get from localStorage (for small data)
  getFromLocalStorage(key: string): any {
    try {
      const item = localStorage.getItem(this.storagePrefix + key)
      if (!item) return null
      
      const entry: CacheEntry = JSON.parse(item)
      if (!this.isValidEntry(entry)) {
        localStorage.removeItem(this.storagePrefix + key)
        return null
      }
      
      return entry.data
    } catch (error) {
      console.warn('Cache localStorage get error:', error)
      return null
    }
  }

  // Set to localStorage (for small data)
  setToLocalStorage(key: string, data: any, ttl: number): boolean {
    try {
      const entry: CacheEntry = {
        key,
        data,
        timestamp: Date.now(),
        expiry: Date.now() + ttl,
        version: CACHE_VERSION
      }
      
      localStorage.setItem(this.storagePrefix + key, JSON.stringify(entry))
      return true
    } catch (error) {
      console.warn('Cache localStorage set error:', error)
      return false
    }
  }

  // Get from IndexedDB (for large data)
  async getFromIndexedDB(storeName: StoreName, key: string): Promise<any> {
    if (!this.db) await this.initIndexedDB()
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('IndexedDB not initialized'))
        return
      }

      const transaction = this.db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.get(key)
      
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const entry: CacheEntry = request.result
        if (!this.isValidEntry(entry)) {
          // Clean up expired entry
          this.deleteFromIndexedDB(storeName, key)
          resolve(null)
        } else {
          resolve(entry.data)
        }
      }
    })
  }

  // Set to IndexedDB (for large data)
  async setToIndexedDB(storeName: StoreName, key: string, data: any, ttl: number): Promise<boolean> {
    if (!this.db) await this.initIndexedDB()
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('IndexedDB not initialized'))
        return
      }

      const entry: CacheEntry = {
        key,
        data,
        timestamp: Date.now(),
        expiry: Date.now() + ttl,
        version: CACHE_VERSION
      }
      
      const transaction = this.db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.put(entry)
      
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(true)
    })
  }

  // Delete from IndexedDB
  async deleteFromIndexedDB(storeName: StoreName, key: string): Promise<boolean> {
    if (!this.db) await this.initIndexedDB()
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('IndexedDB not initialized'))
        return
      }

      const transaction = this.db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.delete(key)
      
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(true)
    })
  }

  // Generic get method
  async get(type: CacheType, identifier: string, params: Record<string, any> = {}): Promise<any> {
    const key = this.generateKey(type, identifier, params)
    const config = this.config[type]
    
    if (!config) {
      console.warn(`No cache config found for type: ${type}`)
      return null
    }

    // Try localStorage first for small data
    if (type === 'news' || type === 'companyInfo') {
      return this.getFromLocalStorage(key)
    }
    
    // Use IndexedDB for large data
    try {
      return await this.getFromIndexedDB(type as StoreName, key)
    } catch (error) {
      console.warn(`Cache IndexedDB get error for ${type}:`, error)
      return null
    }
  }

  // Generic set method
  async set(type: CacheType, identifier: string, data: any, params: Record<string, any> = {}): Promise<boolean> {
    const key = this.generateKey(type, identifier, params)
    const config = this.config[type]
    
    if (!config) {
      console.warn(`No cache config found for type: ${type}`)
      return false
    }

    // Use localStorage for small data
    if (type === 'news' || type === 'companyInfo') {
      return this.setToLocalStorage(key, data, config.ttl)
    }
    
    // Use IndexedDB for large data
    try {
      return await this.setToIndexedDB(type as StoreName, key, data, config.ttl)
    } catch (error) {
      console.warn(`Cache IndexedDB set error for ${type}:`, error)
      return false
    }
  }

  // Clear expired entries
  async clearExpired(): Promise<void> {
    // Clear localStorage expired entries
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(this.storagePrefix)) {
        try {
          const item = localStorage.getItem(key)
          if (item) {
            const entry: CacheEntry = JSON.parse(item)
            if (!this.isValidEntry(entry)) {
              keysToRemove.push(key)
            }
          }
        } catch (error) {
          keysToRemove.push(key)
        }
      }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key))

    // Clear IndexedDB expired entries
    if (this.db) {
      const storeNames: StoreName[] = ['stockData', 'news', 'companyInfo', 'strategies']
      
      for (const storeName of storeNames) {
        try {
          const transaction = this.db.transaction([storeName], 'readwrite')
          const store = transaction.objectStore(storeName)
          const request = store.openCursor()
          
          request.onsuccess = (event) => {
            const cursor = (event.target as IDBRequest).result
            if (cursor) {
              const entry: CacheEntry = cursor.value
              if (!this.isValidEntry(entry)) {
                cursor.delete()
              }
              cursor.continue()
            }
          }
        } catch (error) {
          console.warn(`Error clearing expired entries from ${storeName}:`, error)
        }
      }
    }
  }

  // Clear all cache
  async clearAll(): Promise<void> {
    // Clear localStorage
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(this.storagePrefix)) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key))

    // Clear IndexedDB
    if (this.db) {
      const storeNames: StoreName[] = ['stockData', 'news', 'companyInfo', 'strategies']
      
      for (const storeName of storeNames) {
        try {
          const transaction = this.db.transaction([storeName], 'readwrite')
          const store = transaction.objectStore(storeName)
          store.clear()
        } catch (error) {
          console.warn(`Error clearing ${storeName}:`, error)
        }
      }
    }
  }

  // Get cache statistics
  async getStats(): Promise<CacheStats> {
    const stats: CacheStats = {
      localStorage: { count: 0, size: 0 },
      indexedDB: { stockData: 0, news: 0, companyInfo: 0, strategies: 0 }
    }

    // Count localStorage entries
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(this.storagePrefix)) {
        stats.localStorage.count++
        const item = localStorage.getItem(key)
        if (item) {
          stats.localStorage.size += item.length
        }
      }
    }

    // Count IndexedDB entries
    if (this.db) {
      const storeNames: StoreName[] = ['stockData', 'news', 'companyInfo', 'strategies']
      
      const promises = storeNames.map(storeName => 
        new Promise<void>((resolve) => {
          try {
            const transaction = this.db!.transaction([storeName], 'readonly')
            const store = transaction.objectStore(storeName)
            const countRequest = store.count()
            
            countRequest.onsuccess = () => {
              stats.indexedDB[storeName] = countRequest.result
              resolve()
            }
            countRequest.onerror = () => resolve()
          } catch (error) {
            console.warn(`Error getting stats for ${storeName}:`, error)
            resolve()
          }
        })
      )

      await Promise.all(promises)
    }

    return stats
  }
}

// Create singleton instance
export const cacheManager = new CacheManager()

// Export utility functions
export const getCachedData = (type: CacheType, identifier: string, params?: Record<string, any>) => 
  cacheManager.get(type, identifier, params)

export const setCachedData = (type: CacheType, identifier: string, data: any, params?: Record<string, any>) => 
  cacheManager.set(type, identifier, data, params)

export const clearExpiredCache = () => cacheManager.clearExpired()

export const clearAllCache = () => cacheManager.clearAll()

export const getCacheStats = () => cacheManager.getStats()

export default cacheManager