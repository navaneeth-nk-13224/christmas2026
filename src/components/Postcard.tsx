import { useEffect, useState } from 'react'
import { playSfx } from '../audio/sound'
import { MARK_LOWER, MARK_UPPER } from './Catalyst'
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

/** A sprig of holly: two leaves and three berries, centred on (0, 0). */
function holly(ctx: CanvasRenderingContext2D, scale: number) {
  const leaf = (rot: number, fill: string) => {
    ctx.save()
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    // a spiky holly outline along one side and back along the other
    const pts = [
      [18, -14],
      [34, -8],
      [48, -22],
      [62, -12],
      [80, -20],
      [92, -4],
      [110, 0],
    ]
    for (const [x, y] of pts) ctx.quadraticCurveTo(x - 8, y + 6, x, y)
    for (const [x, y] of [...pts].reverse().slice(1)) ctx.quadraticCurveTo(x + 8, -y - 6, x, -y)
    ctx.quadraticCurveTo(8, 6, 0, 0)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(6, 0)
    ctx.lineTo(100, 0)
    ctx.stroke()
    ctx.restore()
  }
  ctx.save()
  ctx.scale(scale, scale)
  ctx.shadowColor = 'rgba(40,30,20,0.25)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 4
  leaf(-2.5, '#2F6B45')
  leaf(-0.65, '#3D8455')
  for (const [x, y] of [
    [-6, -8],
    [10, -4],
    [0, 10],
  ]) {
    ctx.fillStyle = '#C42C2A'
    ctx.beginPath()
    ctx.arc(x, y, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.arc(x - 3.5, y - 4, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** A six-armed snowflake doodle. */
function snowflake(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, r / 9)
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -r)
    ctx.moveTo(0, -r * 0.55)
    ctx.lineTo(-r * 0.22, -r * 0.75)
    ctx.moveTo(0, -r * 0.55)
    ctx.lineTo(r * 0.22, -r * 0.75)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Draws the postcard (1800×1200, a 6×4 postcard) and returns it as a PNG blob.
 * A classic postcard on cream paper: the picture on the left, the writing side on the right
 * (message, address lines, stamp and postmark), with holly and snowflakes as the only decoration.
 */
export async function drawPostcard(wish: string): Promise<Blob> {
  await Promise.all([document.fonts.load('700 120px Fredoka'), document.fonts.load('700 60px Caveat'), document.fonts.load('800 28px Nunito')])
  const [santa, sleigh] = await Promise.all([loadImage(clayAsset('santa-cheer')), loadImage(clayAsset('v-sleigh'))])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const INK = '#5A3A2A'
  const RED = '#B3332B'

  // cream paper with a fine grain and a soft warm edge
  ctx.fillStyle = '#F7EFE1'
  ctx.fillRect(0, 0, W, H)
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(120,90,60,0.05)' : 'rgba(255,255,255,0.35)'
    ctx.fillRect(rnd() * W, rnd() * H, 2, 2)
  }
  const edge = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05)
  edge.addColorStop(0, 'rgba(170,120,70,0)')
  edge.addColorStop(1, 'rgba(170,120,70,0.16)')
  ctx.fillStyle = edge
  ctx.fillRect(0, 0, W, H)

  // a thin red frame
  ctx.strokeStyle = RED
  ctx.lineWidth = 4
  roundRect(ctx, 34, 34, W - 68, H - 68, 18)
  ctx.stroke()

  // ── the picture: a minimal, cosy scene ──
  const P = { x: 80, y: 80, w: 880, h: 1040 }
  ctx.save()
  ctx.shadowColor = 'rgba(60,40,20,0.22)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  ctx.fillStyle = '#fff'
  roundRect(ctx, P.x - 14, P.y - 14, P.w + 28, P.h + 28, 22)
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundRect(ctx, P.x, P.y, P.w, P.h, 14)
  ctx.clip()
  // dusk sky
  const sky = ctx.createLinearGradient(0, P.y, 0, P.y + P.h * 0.72)
  sky.addColorStop(0, '#2D2F5C')
  sky.addColorStop(0.55, '#6B4F86')
  sky.addColorStop(1, '#E7A07A')
  ctx.fillStyle = sky
  ctx.fillRect(P.x, P.y, P.w, P.h)
  // a few stars
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = `rgba(255,244,220,${0.35 + rnd() * 0.5})`
    ctx.beginPath()
    ctx.arc(P.x + rnd() * P.w, P.y + rnd() * P.h * 0.45, 1 + rnd() * 2, 0, Math.PI * 2)
    ctx.fill()
  }
  // big soft moon, with the sleigh flying across it as a silhouette
  const mx = P.x + P.w * 0.68
  const my = P.y + 420
  const halo = ctx.createRadialGradient(mx, my, 60, mx, my, 330)
  halo.addColorStop(0, 'rgba(255,236,200,0.45)')
  halo.addColorStop(1, 'rgba(255,236,200,0)')
  ctx.fillStyle = halo
  ctx.fillRect(P.x, P.y, P.w, P.h)
  ctx.fillStyle = '#FCEFD2'
  ctx.beginPath()
  ctx.arc(mx, my, 118, 0, Math.PI * 2)
  ctx.fill()
  const sil = document.createElement('canvas')
  const sw = 170
  const shh = (sw * sleigh.height) / sleigh.width
  sil.width = sw
  sil.height = shh
  const sctx = sil.getContext('2d')!
  sctx.drawImage(sleigh, 0, 0, sw, shh)
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = '#3A2E52'
  sctx.fillRect(0, 0, sw, shh)
  ctx.save()
  ctx.translate(mx - 4, my + 10)
  ctx.rotate(-0.12)
  ctx.drawImage(sil, -sw / 2, -shh / 2)
  ctx.restore()
  // rolling snowy hills, a few pines and one little cabin with a warm window
  const hill = (y0: number, amp: number, color: string, phase: number) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(P.x, P.y + P.h)
    for (let x = 0; x <= P.w; x += 20) ctx.lineTo(P.x + x, P.y + y0 + Math.sin(x / 190 + phase) * amp)
    ctx.lineTo(P.x + P.w, P.y + P.h)
    ctx.closePath()
    ctx.fill()
  }
  hill(700, 34, '#B9A7D6', 0.6)
  const pine = (x: number, base: number, h: number) => {
    ctx.fillStyle = '#2E4C5C'
    for (let i = 0; i < 3; i++) {
      const w = h * (0.62 - i * 0.14)
      const top = base - h * (0.38 + i * 0.28)
      ctx.beginPath()
      ctx.moveTo(x, top - h * 0.16)
      ctx.lineTo(x - w / 2, top + h * 0.3)
      ctx.lineTo(x + w / 2, top + h * 0.3)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    ctx.moveTo(x, base - h * 1.0)
    ctx.lineTo(x - h * 0.09, base - h * 0.86)
    ctx.lineTo(x + h * 0.09, base - h * 0.86)
    ctx.closePath()
    ctx.fill()
  }
  pine(P.x + 455, P.y + 724, 105)
  pine(P.x + 800, P.y + 700, 170)
  pine(P.x + 728, P.y + 722, 118)
  // cabin
  const cx0 = P.x + 600
  const cy0 = P.y + 690
  ctx.fillStyle = '#7B4F36'
  ctx.fillRect(cx0 - 62, cy0 - 70, 124, 76)
  ctx.fillStyle = '#F6F1F8'
  ctx.beginPath()
  ctx.moveTo(cx0 - 82, cy0 - 64)
  ctx.lineTo(cx0, cy0 - 132)
  ctx.lineTo(cx0 + 82, cy0 - 64)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#5E3A27'
  ctx.fillRect(cx0 - 50, cy0 - 140, 18, 40)
  const win = ctx.createRadialGradient(cx0 - 24, cy0 - 36, 4, cx0 - 24, cy0 - 36, 70)
  win.addColorStop(0, 'rgba(255,214,120,0.55)')
  win.addColorStop(1, 'rgba(255,214,120,0)')
  ctx.fillStyle = win
  ctx.fillRect(cx0 - 100, cy0 - 110, 160, 150)
  ctx.fillStyle = '#FFD27A'
  ctx.fillRect(cx0 - 40, cy0 - 50, 32, 30)
  ctx.fillRect(cx0 + 14, cy0 - 50, 26, 50)
  // smoke from the chimney
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  for (const [dx, dy, r] of [
    [-44, -158, 9],
    [-58, -180, 12],
    [-76, -200, 14],
  ]) {
    ctx.beginPath()
    ctx.arc(cx0 + dx, cy0 + dy, r, 0, Math.PI * 2)
    ctx.fill()
  }
  hill(820, 26, '#F3EEF7', 2.1)
  // Santa in the snow, front and centre
  const sh = 450
  const swd = (sh * santa.width) / santa.height
  const sx = P.x + 235
  ctx.fillStyle = 'rgba(70,50,90,0.2)'
  ctx.beginPath()
  ctx.ellipse(sx, P.y + P.h - 92, swd * 0.4, 20, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.drawImage(santa, sx - swd / 2, P.y + P.h - 96 - sh, swd, sh)
  // gentle snowfall
  for (let i = 0; i < 55; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.55 + rnd() * 0.4})`
    ctx.beginPath()
    ctx.arc(P.x + rnd() * P.w, P.y + rnd() * P.h, 1.5 + rnd() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  // title
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,240,215,0.9)'
  ctx.font = '800 26px Nunito'
  ctx.letterSpacing = '8px'
  ctx.fillText('GREETINGS FROM THE NORTH POLE', P.x + P.w / 2 + 4, P.y + 92)
  ctx.letterSpacing = '0px'
  ctx.font = '700 98px Fredoka'
  ctx.shadowColor = 'rgba(40,20,50,0.35)'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 6
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText('Merry Christmas', P.x + P.w / 2, P.y + 200)
  ctx.restore()

  // holly on the picture's corner
  ctx.save()
  ctx.translate(P.x + P.w - 10, P.y + P.h - 6)
  holly(ctx, 1.25)
  ctx.restore()

  // ── the writing side ──
  const R = { x: 1060, w: 680 }
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(90,58,42,0.75)'
  ctx.font = '800 30px Nunito'
  ctx.letterSpacing = '14px'
  ctx.fillText('POST CARD', R.x + 250, 150)
  ctx.letterSpacing = '0px'
  // dividing line
  ctx.strokeStyle = 'rgba(90,58,42,0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(R.x - 30, 200)
  ctx.lineTo(R.x - 30, H - 160)
  ctx.stroke()

  // stamp
  ctx.save()
  ctx.translate(R.x + R.w - 190, 92)
  ctx.rotate(0.04)
  ctx.shadowColor = 'rgba(0,0,0,0.18)'
  ctx.shadowBlur = 8
  ctx.fillStyle = '#FFFDF8'
  ctx.fillRect(0, 0, 160, 196)
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = '#E9D2A8'
  ctx.fillRect(12, 12, 136, 172)
  ctx.drawImage(sleigh, 22, 44, 116, (116 * sleigh.height) / sleigh.width)
  ctx.fillStyle = RED
  ctx.font = '800 20px Nunito'
  ctx.textAlign = 'center'
  ctx.fillText('NORTH POLE', 80, 36)
  ctx.font = '700 30px Fredoka'
  ctx.fillText('25', 80, 172)
  ctx.globalCompositeOperation = 'destination-out'
  const hole = (x: number, y: number) => {
    ctx.beginPath()
    ctx.arc(x, y, 5.5, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i <= 9; i++) {
    hole(i * 17.8, 0)
    hole(i * 17.8, 196)
  }
  for (let i = 0; i <= 11; i++) {
    hole(0, i * 17.8)
    hole(160, i * 17.8)
  }
  ctx.restore()
  // postmark over the stamp's corner
  ctx.save()
  ctx.translate(R.x + R.w - 268, 292)
  ctx.rotate(-0.22)
  ctx.strokeStyle = 'rgba(70,45,35,0.55)'
  ctx.fillStyle = 'rgba(70,45,35,0.55)'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.arc(0, 0, 64, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 50, 0, Math.PI * 2)
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.font = '800 17px Nunito'
  ctx.fillText('NORTH POLE', 0, -12)
  ctx.font = '800 22px Nunito'
  ctx.fillText('24 DEC', 0, 18)
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    for (let x = 74; x < 250; x += 8) ctx.lineTo(x, -18 + i * 18 + Math.sin(x / 12) * 4)
    ctx.stroke()
  }
  ctx.restore()

  // message
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = '700 60px Caveat'
  ctx.fillText('Dear friend,', R.x, 400)
  ctx.font = '700 52px Caveat'
  const lines = wrap(ctx, wish, R.w - 40)
  lines.forEach((l, i) => ctx.fillText(l, R.x, 476 + i * 64))
  ctx.fillStyle = RED
  ctx.font = '700 58px Caveat'
  ctx.fillText('Love, Santa & Pip', R.x + 170, 476 + lines.length * 64 + 70)

  // address lines, with a cheeky address on the first
  ctx.strokeStyle = 'rgba(90,58,42,0.4)'
  ctx.lineWidth = 2
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.moveTo(R.x + 200, 900 + i * 76)
    ctx.lineTo(R.x + R.w, 900 + i * 76)
    ctx.stroke()
  }
  ctx.fillStyle = INK
  ctx.font = '700 46px Caveat'
  ctx.fillText('To: someone on the nice list', R.x + 210, 888)

  // a few snowflakes on the paper
  for (const [x, y, r] of [
    [R.x + 40, 250, 22],
    [R.x + 60, 790, 16],
    [R.x + 80, 1060, 18],
    [1010, 1120, 12],
  ])
    snowflake(ctx, x, y, r, 'rgba(120,150,180,0.45)')

  // a subtle "Powered by Catalyst" tag, bottom right
  ctx.save()
  ctx.globalAlpha = 0.5
  ctx.fillStyle = INK
  ctx.textAlign = 'right'
  ctx.font = '700 24px Nunito'
  ctx.fillText('Powered by Catalyst', W - 72, H - 64)
  const tw = ctx.measureText('Powered by Catalyst').width
  ctx.translate(W - 72 - tw - 34, H - 87)
  ctx.scale(26 / 296, 26 / 296)
  ctx.translate(-12, 0)
  ctx.fill(new Path2D(MARK_LOWER))
  ctx.fill(new Path2D(MARK_UPPER))
  ctx.restore()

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
