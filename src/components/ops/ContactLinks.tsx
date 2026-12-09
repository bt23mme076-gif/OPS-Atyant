import { Phone, Mail } from 'lucide-react'
import { WhatsAppIcon } from '@/components/ui'

// WhatsApp needs a full international number; Indian numbers are usually saved as 10 digits.
export function waLink(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
}

export function ContactLinks({ email, phone }: { email?: string | null; phone?: string | null }) {
  if (!email && !phone) return null
  return (
    <span className="inline-flex flex-wrap items-center gap-3 text-xs text-gray-600">
      {phone && (
        <>
          <a href={`tel:${phone}`} className="inline-flex items-center gap-1 hover:text-blue-600"><Phone size={11} /> {phone}</a>
          <a href={waLink(phone)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green-700 hover:text-green-800"><WhatsAppIcon size={11} /> WhatsApp</a>
        </>
      )}
      {email && <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-blue-600"><Mail size={11} /> {email}</a>}
    </span>
  )
}
