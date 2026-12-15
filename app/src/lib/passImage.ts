// Compose a shareable pass image on a canvas (no extra dependencies). Produces a
// tall "ticket" PNG with the event poster banner, club name, guest name, QR and
// entry details.

import QRCode from 'qrcode'
import type { PassResult } from '@/api/types'
import { describeBreakdown, peopleLabel } from './breakdown'
import { formatDateTime } from './format'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** Draw `img` to cover the given rect (object-fit: cover). */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const ir = img.width / img.height
  const r = w / h
  let sw = img.width
  let sh = img.height
  let sx = 0
  let sy = 0
  if (ir > r) {
    sw = img.height * r
    sx = (img.width - sw) / 2
  } else {
    sh = img.width / r
    sy = (img.height - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function renderPassImage(pass: PassResult): Promise<Blob> {
  const W = 720
  const H = 1240
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  // background
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#120a16')
  bg.addColorStop(1, '#0a0812')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // poster banner (optional)
  const bannerH = 300
  if (pass.poster_url) {
    try {
      const poster = await loadImage(pass.poster_url)
      drawCover(ctx, poster, 0, 0, W, bannerH)
    } catch {
      /* ignore a poster that fails to load */
    }
  }
  // fade the banner into the background
  const fade = ctx.createLinearGradient(0, 0, 0, bannerH)
  fade.addColorStop(0, 'rgba(10,8,18,0.1)')
  fade.addColorStop(0.65, 'rgba(10,8,18,0.2)')
  fade.addColorStop(1, 'rgba(10,8,18,1)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, W, bannerH)

  // glow blobs lower down
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  glow(0, H, 460, 'rgba(45,225,194,0.14)')

  // club + event names over the fade
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 40px "Space Grotesk", system-ui, sans-serif'
  ctx.fillText(pass.club_name, W / 2, 250)
  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ctx.font = '500 22px Inter, system-ui, sans-serif'
  ctx.fillText(pass.event_name.toUpperCase(), W / 2, 284)

  // headline
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 32px "Space Grotesk", system-ui, sans-serif'
  ctx.fillText(`You're on the list,`, W / 2, 352)
  ctx.fillStyle = '#ff2d78'
  ctx.fillText(pass.name.split(' ')[0], W / 2, 392)

  // QR card
  const qrDataUrl = await QRCode.toDataURL(pass.token, {
    width: 760,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#0a0812', light: '#ffffff' },
  })
  const qrImg = await loadImage(qrDataUrl)
  const qrBox = 360
  const qrX = (W - qrBox) / 2
  const qrY = 440
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, qrX - 26, qrY - 26, qrBox + 52, qrBox + 52, 28)
  ctx.fill()
  ctx.drawImage(qrImg, qrX, qrY, qrBox, qrBox)

  // detail rows
  const rows: [string, string][] = [
    ['Group', peopleLabel(pass.group_size)],
    ['Who', describeBreakdown(pass.breakdown)],
    ['PR', pass.pr_code],
    ['Entry closes', formatDateTime(pass.entry_close)],
    ['Pass ID', pass.pass_id],
  ]
  let y = qrY + qrBox + 100
  ctx.textAlign = 'left'
  for (const [k, v] of rows) {
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.beginPath()
    ctx.moveTo(64, y - 28)
    ctx.lineTo(W - 64, y - 28)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = '500 22px Inter, system-ui, sans-serif'
    ctx.fillText(k, 64, y)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 22px Inter, system-ui, sans-serif'
    ctx.fillText(v, W - 64, y)
    ctx.textAlign = 'left'
    y += 60
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  ctx.font = '400 18px Inter, system-ui, sans-serif'
  ctx.fillText('Show this QR at the door · turn your brightness up', W / 2, H - 36)

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'),
  )
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
