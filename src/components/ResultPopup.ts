import * as PIXI from 'pixi.js'
import gsap from 'gsap'
import { Theme, goldTextFill, linearGradient } from '../ui/Theme'

type Tone = 'win' | 'lose' | 'push'

export class ResultPopup extends PIXI.Container {
  bg: PIXI.Graphics
  text: PIXI.Text
  /** max on-screen width; the popup scales down to fit */
  maxWidth = Infinity
  private fit = 1
  private sparks = new PIXI.Container()
  private timeline?: gsap.core.Timeline

  constructor() {
    super()

    this.visible = false

    this.bg = new PIXI.Graphics()

    this.text = new PIXI.Text({
      text: '',
      style: {
        fontFamily: Theme.fontTitle,
        fontSize: 52,
        fontWeight: '800',
        align: 'center',
        fill: goldTextFill(),
        stroke: { color: 0x3a2200, width: 6 },
        dropShadow: { color: 0x000000, alpha: 0.6, blur: 4, distance: 4, angle: Math.PI / 2 },
      },
    })
    this.text.anchor.set(0.5)

    this.addChild(this.bg, this.text, this.sparks)
  }

  private toneOf(msg: string): Tone {
    const m = msg.toUpperCase()
    if (m.includes('DEALER') || m.includes('BUST') || m.includes('NOT ENOUGH')) return 'lose'
    if (m.includes('WIN') || m.includes('BLACKJACK')) return 'win'
    if (m.includes('PUSH')) return 'push'
    return 'lose'
  }

  private draw(tone: Tone, w: number, h: number) {
    const border = tone === 'win' ? Theme.gold : tone === 'lose' ? Theme.lose : Theme.push
    const top = tone === 'win' ? '#1d5a33' : tone === 'lose' ? '#5a1d1d' : '#2f3a44'
    const bottom = tone === 'win' ? '#07210f' : tone === 'lose' ? '#210707' : '#0e1317'
    this.bg.clear()
    this.bg.roundRect(-w / 2, -h / 2 + 8, w, h, 26).fill({ color: 0x000000, alpha: 0.45 })
    this.bg.roundRect(-w / 2, -h / 2, w, h, 26).fill({
      fill: linearGradient([[0, top], [1, bottom]]),
      alpha: 0.96,
    })
    this.bg.roundRect(-w / 2, -h / 2, w, h, 26).stroke({ width: 4, color: border })
    this.bg.roundRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 20).stroke({ width: 1.5, color: border, alpha: 0.4 })
  }

  show(message: string, delay = 0.8) {
    this.timeline?.kill()
    gsap.killTweensOf(this)
    gsap.killTweensOf(this.scale)
    this.sparks.removeChildren()

    const tone = this.toneOf(message)

    this.text.text = message
    this.text.scale.set(1)
    const maxW = 560
    const w = Math.max(500, Math.min(maxW + 60, this.text.width + 80))
    if (this.text.width > maxW) this.text.scale.set(maxW / this.text.width)
    this.text.style.fill = tone === 'win' ? goldTextFill() : tone === 'lose' ? 0xffb3ab : 0xe6edf3
    this.draw(tone, w, 170)
    this.fit = Math.min(1, this.maxWidth / w)

    this.visible = false
    this.alpha = 1
    this.scale.set(0)

    this.timeline = gsap.timeline({ delay })
    this.timeline
      .call(() => {
        this.visible = true
        if (tone === 'win') this.burst()
      })
      .to(this.scale, { x: this.fit, y: this.fit, duration: 0.45, ease: 'back.out(1.7)' })
      .to(this, {
        alpha: 0,
        delay: 2,
        duration: 0.5,
        onComplete: () => { this.visible = false },
      })
  }

  hide() {
    this.timeline?.kill()
    this.visible = false
  }

  private burst() {
    for (let i = 0; i < 30; i++) {
      const s = new PIXI.Graphics()
      const r = 3 + Math.random() * 5
      if (i % 3 === 0) {
        s.star(0, 0, 5, r * 1.6, r * 0.7).fill(Theme.goldLight)
      } else {
        s.circle(0, 0, r).fill(i % 2 ? Theme.gold : 0xffffff)
      }
      this.sparks.addChild(s)
      const a = Math.random() * Math.PI * 2
      const d = 140 + Math.random() * 200
      gsap.fromTo(
        s,
        { x: 0, y: 0, alpha: 1, rotation: 0 },
        {
          x: Math.cos(a) * d,
          y: Math.sin(a) * d * 0.7 + 60,
          alpha: 0,
          rotation: Math.random() * 6,
          duration: 1.2 + Math.random() * 0.6,
          ease: 'power2.out',
        }
      )
    }
  }
}
