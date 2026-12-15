import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { cn } from '@/lib/utils'

/** Renders a QR code for `value` into a crisp <img>. */
export function Qr({ value, size = 240, className }: { value: string; size?: number; className?: string }) {
  const [src, setSrc] = useState<string>('')
  const ref = useRef(value)
  ref.current = value

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(value, {
      width: size * 2, // 2x for retina
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0a0a0a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setSrc(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [value, size])

  return (
    <div
      className={cn('inline-block rounded-2xl bg-white p-3', className)}
      style={{ width: size + 24, height: size + 24 }}
    >
      {src ? (
        <img src={src} width={size} height={size} alt="Your entry QR code" className="block" />
      ) : (
        <div className="h-full w-full animate-pulse rounded-lg bg-black/10" style={{ width: size, height: size }} />
      )}
    </div>
  )
}
