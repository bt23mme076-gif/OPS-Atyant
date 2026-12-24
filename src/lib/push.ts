export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window

export async function getPushSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}
