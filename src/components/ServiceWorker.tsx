'use client'

import { useEffect } from 'react'

/**
 * Registers the offline shell in production only. In development it removes
 * any shell a production run left behind on the same address, with its caches,
 * so the code being written is the code being shown.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((all) => Promise.all(all.map((r) => r.unregister())))
        .catch(() => {})
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) => Promise.all(keys.filter((k) => k.startsWith('stc-')).map((k) => caches.delete(k))))
          .catch(() => {})
      }
      return
    }

    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* offline support is a progressive enhancement — ignore failures */
      })
    }

    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])

  return null
}
