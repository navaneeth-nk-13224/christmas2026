import { useEffect, useState } from 'react'
import { playSfx } from '../audio/sound'
import { clayAsset } from './clayAsset'
import { InspectionModal } from './InspectionModal'

/** Santa's funny wishes; the player can flip through them before saving. */
export const WISHES = [
  'I checked my list twice. You’re on the nice one. (Barely. Keep it up!)',
  'May your cookies be warm, your Wi-Fi be strong and your socks never soggy.',
  'The elves voted you “Most Likely to Get Extra Cookies.” Congratulations!',
  'This year’s forecast: 100% chance of joy, with scattered cookies.',
  'Ho ho ho! The reindeer say hi. Rudolph says you owe him a carrot.',
]

const W = 1800
const H = 1200

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Draws the postcard (1800×1200, a 6×4 postcard) and returns it as a PNG blob. */
export async function drawPostcard(wish: string): Promise<Blob> {
  await Promise.all([document.fonts.load('700 150px Fredoka'), document.fonts.load('700 60px Caveat'), document.fonts.load('800 28px Nunito')])
  const [bg, sleigh, santa] = await Promise.all([
    loadImage(clayAsset('pano-dusk')),
    loadImage(clayAsset('v-sleigh')),
    loadImage(clayAsset('santa-cheer')),
  ])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  // cream postcard border
  ctx.fillStyle = '#FFF8EC'
  ctx.fillRect(0, 0, W, H)
  const B = 36
  ctx.save()
  roundRect(ctx, B, B, W - 2 * B, H - 2 * B, 26)
  ctx.clip()

  // the dusk village, cover-fitted
  const scale = Math.max((W - 2 * B) / bg.width, (H - 2 * B) / bg.height)
  const bw = bg.width * scale
  const bh = bg.height * scale
  ctx.drawImage(bg, B + (W - 2 * B - bw) / 2, B + (H - 2 * B - bh) / 2, bw, bh)
  // soft glow behind the title, and a gentle vignette
  const glow = ctx.createRadialGradient(W / 2, 200, 40, W / 2, 200, 700)
  glow.addColorStop(0, 'rgba(255,214,150,0.35)')
  glow.addColorStop(1, 'rgba(255,214,150,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95)
  vig.addColorStop(0, 'rgba(20,16,40,0)')
  vig.addColorStop(1, 'rgba(20,16,40,0.45)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)

  // Santa and Pip's sleigh flying across the sky, with a sparkly trail
  ctx.save()
  ctx.translate(1130, 500)
  ctx.rotate(-0.08)
  for (let i = 0; i < 30; i++) {
    const t = i / 30
    ctx.fillStyle = `rgba(255,236,170,${0.8 - t * 0.65})`
    ctx.beginPath()
    ctx.arc(-150 - t * 420, 90 + Math.sin(t * 9) * 22, 6.5 - t * 3.5, 0, Math.PI * 2)
    ctx.fill()
  }
  const sw = 400
  ctx.drawImage(sleigh, -sw / 2, -(sw * sleigh.height) / sleigh.width / 2, sw, (sw * sleigh.height) / sleigh.width)
  ctx.restore()

  // Santa waving in the snow, bottom left
  const sh = 470
  ctx.drawImage(santa, 120, H - B - sh - 40, (sh * santa.width) / santa.height, sh)

  // falling snow
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.45 + rnd() * 0.5})`
    ctx.beginPath()
    ctx.arc(B + rnd() * (W - 2 * B), B + rnd() * (H - 2 * B), 2 + rnd() * 5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // title
  ctx.textAlign = 'center'
  ctx.font = '700 150px Fredoka'
  ctx.fillStyle = '#B3261E'
  ctx.fillText('Merry Christmas!', W / 2, 230 + 9)
  ctx.fillStyle = '#FFFFFF'
  ctx.shadowColor = 'rgba(80,20,10,0.35)'
  ctx.shadowBlur = 24
  ctx.fillText('Merry Christmas!', W / 2, 230)
  ctx.shadowBlur = 0
  ctx.font = '700 64px Caveat'
  ctx.fillStyle = '#FFE7A8'
  ctx.fillText('love from the North Pole', W / 2, 310)

  // the handwritten card
  ctx.save()
  ctx.translate(1210, 860)
  ctx.rotate(-0.03)
  const cw = 760
  ctx.font = '700 50px Caveat'
  const lines = wrap(ctx, wish, cw - 110)
  const ch = 150 + lines.length * 58 + 60
  ctx.shadowColor = 'rgba(30,20,10,0.35)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 10
  ctx.fillStyle = '#FFF6E2'
  roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 22)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = 'rgba(179,38,30,0.35)'
  ctx.lineWidth = 3
  ctx.setLineDash([14, 10])
  roundRect(ctx, -cw / 2 + 16, -ch / 2 + 16, cw - 32, ch - 32, 14)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.textAlign = 'left'
  ctx.fillStyle = '#4A2E1C'
  ctx.font = '700 56px Caveat'
  ctx.fillText('Dear friend,', -cw / 2 + 55, -ch / 2 + 92)
  ctx.font = '700 50px Caveat'
  lines.forEach((l, i) => ctx.fillText(l, -cw / 2 + 55, -ch / 2 + 160 + i * 58))
  ctx.textAlign = 'right'
  ctx.fillStyle = '#B3261E'
  ctx.font = '700 56px Caveat'
  ctx.fillText('— Santa & Pip', cw / 2 - 55, ch / 2 - 42)
  ctx.restore()

  // postage stamp and postmark, top right
  ctx.save()
  ctx.translate(1560, 120)
  ctx.rotate(0.06)
  ctx.fillStyle = '#FFFDF7'
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowBlur = 12
  ctx.fillRect(0, 0, 170, 210)
  ctx.shadowBlur = 0
  ctx.fillStyle = '#C8352E'
  ctx.fillRect(14, 14, 142, 182)
  ctx.drawImage(santa, 30, 34, 110, (110 * santa.height) / santa.width)
  ctx.fillStyle = '#FFF6E2'
  ctx.font = '800 22px Nunito'
  ctx.textAlign = 'center'
  ctx.fillText('NORTH POLE', 85, 184)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i <= 9; i++) {
    for (const [x, y] of [
      [i * 18.9, 0],
      [i * 18.9, 210],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  for (let i = 0; i <= 11; i++) {
    for (const [x, y] of [
      [0, i * 19],
      [170, i * 19],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
  ctx.save()
  ctx.translate(1450, 345)
  ctx.rotate(-0.25)
  ctx.strokeStyle = 'rgba(60,40,30,0.55)'
  ctx.fillStyle = 'rgba(60,40,30,0.55)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(0, 0, 70, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = '800 20px Nunito'
  ctx.textAlign = 'center'
  ctx.fillText('24 DEC', 0, 8)
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    for (let x = 80; x < 260; x += 10) ctx.lineTo(x, -16 + i * 16 + Math.sin(x / 14) * 5)
    ctx.stroke()
  }
  ctx.restore()

  // footer
  ctx.textAlign = 'left'
  ctx.font = '800 26px Nunito'
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillText(`The Last Light of Christmas · ${window.location.host}`, B + 30, H - B - 26)

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the postcard'))), 'image/png'))
}

/** Preview of Santa's postcard with Save and "another wish" buttons. */
export function PostcardModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [wish, setWish] = useState(0)
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!open) return
    let live = true
    let made: string | null = null
    setUrl(null)
    void drawPostcard(WISHES[wish]).then((b) => {
      made = URL.createObjectURL(b)
      if (live) setUrl(made)
    })
    return () => {
      live = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [open, wish])

  return (
    <InspectionModal open={open} onClose={onClose} title="A postcard from Santa" size="lg">
      <div className="mx-auto" style={{ maxWidth: 'calc((100dvh - 260px) * 1.5)' }}>
        <div className="relative overflow-hidden rounded-xl shadow-[0_14px_40px_rgba(0,0,0,0.35)]" style={{ aspectRatio: '3 / 2' }}>
          {url ? (
            <img src={url} alt="A Christmas postcard from Santa and Pip" className="block h-full w-full" />
          ) : (
            <div className="grid h-full place-items-center bg-navy/10">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-navy/20 border-t-xred" />
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className="btn btn-light btn-sm !border-2 !border-navy/10"
          onClick={() => {
            playSfx('paper')
            setWish((w) => (w + 1) % WISHES.length)
          }}
        >
          ↻ Another wish
        </button>
        <a
          className={`btn btn-green btn-sm ${url ? '' : 'pointer-events-none opacity-50'}`}
          href={url ?? undefined}
          download="postcard-from-santa.png"
          onClick={() => playSfx('pop')}
        >
          ⤓ Download postcard
        </a>
      </div>
      <p className="mt-2 text-center text-sm text-navy/60">Send it to a friend who deserves a smile this Christmas.</p>
    </InspectionModal>
  )
}
