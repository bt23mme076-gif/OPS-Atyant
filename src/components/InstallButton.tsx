'use client'
import { useSyncExternalStore } from 'react'
import toast from 'react-hot-toast'
import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'

type InstallPrompt = Event & { prompt: () => Promise<unknown> }

// Chrome fires this once, often before the button is on screen, so it is caught when the file loads.
let installPrompt: InstallPrompt | null = null
let installed = false
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installPrompt = e as InstallPrompt
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    listeners.forEach((l) => l())
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

function canInstall() {
  if (installed || window.matchMedia('(display-mode: standalone)').matches) return false
  // Phones always get the button: without Chrome's prompt it explains the steps instead.
  return !!installPrompt || /iPhone|iPad|Android/.test(navigator.userAgent)
}

export function InstallButton({ className }: { className?: string }) {
  const show = useSyncExternalStore(subscribe, canInstall, () => false)
  if (!show) return null

  function install() {
    if (installPrompt) {
      installPrompt.prompt().catch(() => {})
      installPrompt = null // Chrome allows one use; it sends a new event when it can ask again
      listeners.forEach((l) => l())
      return
    }
    toast(
      /Android/.test(navigator.userAgent)
        ? 'Open OPS in Chrome, tap the ⋮ menu, then Add to Home screen.'
        : 'Open OPS in Safari, tap Share (inside the ⋯ menu on newer iPhones), then Add to Home Screen.',
      { id: 'install-help', duration: 12_000 },
    )
  }

  return (
    <button
      onClick={install}
      className={cn('flex items-center gap-2 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-600 transition-colors', className)}
    >
      <Download size={14} />
      Install app
    </button>
  )
}
