import * as PIXI from 'pixi.js'
import { Theme, goldTextFill, linearGradient } from '../ui/Theme'

export class Table extends PIXI.Container {
  /** Where cards fly in from (global coords). */
  shoePos: { x: number; y: number }
  /** table lettering (can be faded out while cards are on the table) */
  texts = new PIXI.Container()

  constructor(w: number, h: number) {
    super()
    const portrait = w < h
    this.shoePos = portrait ? { x: w - 80, y: 72 } : { x: w - 135, y: 105 }

    // Wooden frame
    const frame = new PIXI.Graphics()
    frame.rect(0, 0, w, h).fill({
      fill: linearGradient([
        [0, '#4a2a14'],
        [1, '#1d0f06'],
      ]),
    })
    this.addChild(frame)

    // Felt + grain + vignette, painted once on a canvas (gives real alpha gradients)
    const fx = 12, fy = 12, fw = w - 24, fh = h - 24
    const cv = document.createElement('canvas')
    cv.width = Math.round(fw)
    cv.height = Math.round(fh)
    const ctx = cv.getContext('2d')!
    ctx.beginPath()
    ctx.roundRect(0, 0, fw, fh, 28)
    ctx.clip()
    ctx.save()
    ctx.translate(fw / 2, fh * 0.45)
    ctx.scale(1, fh / fw)
    const base = ctx.createRadialGradient(0, 0, 0, 0, 0, fw * 0.7)
    base.addColorStop(0, '#26a252')
    base.addColorStop(0.55, '#14703a')
    base.addColorStop(1, '#083f21')
    ctx.fillStyle = base
    ctx.fillRect(-fw, -fw, fw * 2, fw * 2)
    ctx.restore()
    const count = Math.min(6000, Math.floor((fw * fh) / 160))
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)'
      ctx.fillRect(Math.random() * fw, Math.random() * fh, 1.5, 1.5)
    }
    const vig = ctx.createRadialGradient(fw / 2, fh / 2, Math.min(fw, fh) * 0.3, fw / 2, fh / 2, Math.max(fw, fh) * 0.68)
    vig.addColorStop(0, 'rgba(0,0,0,0)')
    vig.addColorStop(1, 'rgba(0,0,0,0.55)')
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, fw, fh)
    const felt = new PIXI.Sprite(PIXI.Texture.from(cv))
    felt.position.set(fx, fy)
    this.addChild(felt)

    // Gold inlay lines
    const inlay = new PIXI.Graphics()
    inlay.roundRect(fx + 6, fy + 6, fw - 12, fh - 12, 24).stroke({
      width: 3, color: Theme.gold, alpha: 0.55,
    })
    inlay.roundRect(fx + 16, fy + 16, fw - 32, fh - 32, 18).stroke({
      width: 1, color: Theme.gold, alpha: 0.25,
    })
    this.addChild(inlay)

    // Table text
    const title = new PIXI.Text({
      text: 'BLACKJACK PAYS 3 TO 2',
      style: {
        fontFamily: Theme.fontTitle,
        fontSize: 30,
        fontWeight: '700',
        letterSpacing: 6,
        fill: goldTextFill(),
        dropShadow: { color: 0x000000, alpha: 0.5, blur: 3, distance: 2, angle: Math.PI / 2 },
      },
    })
    title.anchor.set(0.5)
    title.alpha = 0.55
    const sub = new PIXI.Text({
      text: 'DEALER STANDS ON ALL 17s   •   INSURANCE PAYS 2 TO 1',
      style: {
        fontFamily: Theme.fontUI,
        fontSize: 13,
        fontWeight: '600',
        letterSpacing: 3,
        fill: 0xffffff,
      },
    })
    sub.anchor.set(0.5)
    sub.alpha = 0.35
    const maxW = portrait ? w * 0.8 : w * 0.55
    const k = Math.min(1, maxW / Math.max(title.width, sub.width))
    title.scale.set(k)
    sub.scale.set(k)
    title.position.set(w / 2, portrait ? h * 0.3 : h * 0.44)
    sub.position.set(w / 2, (portrait ? h * 0.3 : h * 0.44) + 34 * k)
    sub.visible = !portrait
    this.texts.addChild(title, sub)
    this.addChild(this.texts)

    // Card shoe (portrait: cards come from behind the dealer instead)
    if (portrait) return
    const shoe = new PIXI.Graphics()
    const sx = this.shoePos.x - 50, sy = this.shoePos.y - 40
    shoe.roundRect(sx + 4, sy + 8, 100, 70, 10).fill({ color: 0x000000, alpha: 0.4 })
    shoe.roundRect(sx, sy, 100, 70, 10).fill({
      fill: linearGradient([[0, '#2b2b2b'], [1, '#0d0d0d']]),
    })
    shoe.roundRect(sx, sy, 100, 70, 10).stroke({ width: 2, color: Theme.gold, alpha: 0.8 })
    for (let i = 0; i < 4; i++) {
      shoe.roundRect(sx + 10, sy + 12 + i * 4, 70, 36, 4).fill({ color: 0xffffff, alpha: 0.9 - i * 0.12 })
      shoe.roundRect(sx + 10, sy + 12 + i * 4, 70, 36, 4).stroke({ width: 1, color: 0x999999 })
    }
    shoe.roundRect(sx + 16, sy + 16, 58, 28, 3).fill({ color: 0xb3202a })
    shoe.roundRect(sx + 20, sy + 20, 50, 20, 2).stroke({ width: 1.5, color: Theme.goldLight, alpha: 0.8 })
    this.addChild(shoe)
  }
}
