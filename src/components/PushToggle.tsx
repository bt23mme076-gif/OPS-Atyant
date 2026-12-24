'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { BellRing } from 'lucide-react'
import { Button } from '@/components/ui'
import { getPushSubscription, pushSupported } from '@/lib/push'
import { useGetPushKeyQuery, useSubscribePushMutation, useUnsubscribePushMutation } from '@/store/api/dashboardApi'

const toBody = (sub: PushSubscription) => {
  const { endpoint, keys } = sub.toJSON()
  return { endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth }
}

export function PushToggle() {
  const { data } = useGetPushKeyQuery()
  const [subscribe] = useSubscribePushMutation()
  const [unsubscribe] = useUnsubscribePushMutation()
  const [on, setOn] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getPushSubscription().then(async (sub) => {
      // Save again on each visit, so a shared phone follows whoever is signed in now.
      if (sub) await subscribe(toBody(sub)).unwrap()
      setOn(!!sub)
    }).catch(() => setOn(false))
  }, [subscribe])

  if (!data?.key || on === null) return null
  if (!pushSupported()) {
    return /iPhone|iPad/.test(navigator.userAgent)
      ? <p className="text-xs text-gray-500">To get alerts on this phone, tap Share, then Add to Home Screen, and open OPS from there.</p>
      : null
  }

  async function toggle() {
    setBusy(true)
    try {
      if (on) {
        const sub = await getPushSubscription()
        await sub?.unsubscribe()
        setOn(false)
        if (sub) await unsubscribe(sub.endpoint).unwrap()
        return
      }
      if ((await Notification.requestPermission()) !== 'granted') {
        toast.error('Notifications are blocked. Allow them for OPS in your browser settings.')
        return
      }
      await navigator.serviceWorker.register('/sw.js')
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data!.key })
      await subscribe(toBody(sub)).unwrap()
      setOn(true)
      toast.success('Notifications are on for this device')
    } catch {
      toast.error('Could not change notifications. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant={on ? 'secondary' : 'primary'} size="sm" loading={busy} onClick={toggle}>
      <BellRing size={14} />
      {on ? 'Turn off notifications' : 'Turn on notifications'}
    </Button>
  )
}
