import * as PIXI from 'pixi.js'
import gsap from 'gsap'
import { Theme, linearGradient } from '../ui/Theme'

export class Dealer extends PIXI.Container {
  sprite: PIXI.Container

  constructor() {
    super()

    this.sprite = new PIXI.Container()
    this.addChild(this.sprite)

    const g = new PIXI.Graphics()

    // Halo
    g.ellipse(0, 20, 110, 90).fill({ color: Theme.gold, alpha: 0.08 })
    g.ellipse(0, 20, 85, 70).fill({ color: Theme.gold, alpha: 0.08 })

    // Jacket / shoulders
    g.roundRect(-78, 22, 156, 96, 42).fill({
      fill: linearGradient([[0, '#2a2a30'], [1, '#0e0e12']]),
    })
    g.roundRect(-78, 22, 156, 96, 42).stroke({ width: 2, color: Theme.gold, alpha: 0.6 })

    // Shirt + lapels
    g.poly([-24, 22, 24, 22, 0, 84]).fill(0xf6f6f6)
    g.poly([-24, 22, -2, 84, -38, 100, -44, 40]).fill(0x1a1a20)
    g.poly([24, 22, 2, 84, 38, 100, 44, 40]).fill(0x1a1a20)

    // Neck
    g.roundRect(-10, 2, 20, 24, 6).fill(0xd9a982)

    // Bow tie
    g.poly([-20, 24, 0, 33, -20, 42]).fill(0xc4202c)
    g.poly([20, 24, 0, 33, 20, 42]).fill(0xc4202c)
    g.circle(0, 33, 5).fill(0x8f1219)

    // Ears
    g.circle(-33, -16, 7).fill(0xe7b994)
    g.circle(33, -16, 7).fill(0xe7b994)

    // Head
    g.circle(0, -18, 33).fill({
      fill: linearGradient([[0, '#f8d4ae'], [1, '#e8b88f']]),
    })

    // Hair
    g.ellipse(0, -42, 33, 17).fill(0x2b1a10)
    g.roundRect(-33, -44, 10, 18, 5).fill(0x2b1a10)
    g.roundRect(23, -44, 10, 18, 5).fill(0x2b1a10)

    // Face
    g.circle(-12, -14, 3.6).fill(0x23160d)
    g.circle(12, -14, 3.6).fill(0x23160d)
    g.circle(-11, -15, 1.2).fill(0xffffff)
    g.circle(13, -15, 1.2).fill(0xffffff)
    g.circle(-20, -4, 6).fill({ color: 0xff7a7a, alpha: 0.25 })
    g.circle(20, -4, 6).fill({ color: 0xff7a7a, alpha: 0.25 })
    g.arc(0, -6, 12, 0.25, Math.PI - 0.25).stroke({ width: 2.5, color: 0x7a3b25, cap: 'round' })

    // Moustache
    g.ellipse(-7, -8, 8, 3).fill(0x2b1a10)
    g.ellipse(7, -8, 8, 3).fill(0x2b1a10)

    this.sprite.addChild(g)

    // Name plate
    const plate = new PIXI.Graphics()
    plate.roundRect(-38, 92, 76, 20, 10).fill({
      fill: linearGradient([[0, '#ffe9a8'], [1, '#b8860b']]),
    })
    this.sprite.addChild(plate)
    const label = new PIXI.Text({
      text: 'DEALER',
      style: { fontFamily: Theme.fontTitle, fontSize: 12, fontWeight: '700', fill: 0x2a1a00, letterSpacing: 2 },
    })
    label.anchor.set(0.5)
    label.position.set(0, 102)
    this.sprite.addChild(label)

    // Idle bob
    gsap.to(this.sprite, { y: 4, duration: 1.8, yoyo: true, repeat: -1, ease: 'sine.inOut' })
  }

  playDealAnimation() {
    gsap.fromTo(
      this.sprite.scale,
      { x: 1, y: 1 },
      { x: 1.08, y: 1.08, duration: 0.2, yoyo: true, repeat: 1 }
    )
  }
}
