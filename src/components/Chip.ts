import * as PIXI from 'pixi.js'
import gsap from 'gsap'

export class Chip extends PIXI.Container {
  amount: number

  constructor(amount: number) {
    super()

    this.amount = amount

    const alias = [1, 5, 10, 25, 50, 100].includes(amount) ? `chip_${amount}` : 'chip_1'

    // Drop shadow
    const shadow = new PIXI.Graphics()
    shadow.ellipse(0, 6, 34, 30).fill({ color: 0x000000, alpha: 0.18 })
    shadow.ellipse(0, 5, 31, 27).fill({ color: 0x000000, alpha: 0.18 })
    this.addChild(shadow)

    const sprite = PIXI.Sprite.from(alias)
    sprite.anchor.set(0.5)
    sprite.width = 70
    sprite.height = 70
    this.addChild(sprite)

    this.eventMode = 'static'
    this.cursor = 'pointer'

    const down = () => gsap.to(this.scale, { x: 0.9, y: 0.9, duration: 0.1 })
    const up = () => gsap.to(this.scale, { x: 1, y: 1, duration: 0.1 })

    this.on('pointerdown', down)
    this.on('pointerup', up)
    this.on('pointerupoutside', up)
  }
}
