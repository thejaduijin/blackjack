import * as PIXI from 'pixi.js'
import gsap from 'gsap'

export const CARD_W = 100
export const CARD_H = 140

export class Card extends PIXI.Container {
    cardName: string
    private face: PIXI.Sprite
    private baseScaleX: number

    constructor(cardName: string) {
        super()
        this.cardName = cardName

        // Soft layered shadow
        const shadow = new PIXI.Graphics()
        for (let i = 3; i >= 0; i--) {
            shadow
                .roundRect(2 - i, 5 - i, CARD_W + i * 2 + 2, CARD_H + i * 2, 9 + i)
                .fill({ color: 0x000000, alpha: 0.1 })
        }
        this.addChild(shadow)

        this.face = new PIXI.Sprite(PIXI.Texture.from(cardName))
        this.face.anchor.set(0.5)
        this.face.width = CARD_W
        this.face.height = CARD_H
        this.face.position.set(CARD_W / 2, CARD_H / 2)
        this.baseScaleX = this.face.scale.x
        this.addChild(this.face)

        // Pivot at centre so rotation / scale look natural
        this.pivot.set(CARD_W / 2, CARD_H / 2)
    }

    /** Fly in from (dx, dy) away from the final position. */
    playDeal(dx: number, dy: number, delay: number) {
        const tx = this.x
        const ty = this.y
        gsap.fromTo(
            this,
            { x: tx + dx, y: ty + dy, alpha: 0, rotation: 0.6 },
            { x: tx, y: ty, alpha: 1, rotation: 0, duration: 0.5, delay, ease: 'power3.out' }
        )
        gsap.fromTo(
            this.scale,
            { x: 1.25, y: 1.25 },
            { x: 1, y: 1, duration: 0.5, delay, ease: 'power2.out' }
        )
    }

    /** Flip to a new face (e.g. reveal the dealer's hole card). */
    flipTo(newName: string) {
        this.cardName = newName
        gsap.killTweensOf(this.face.scale)
        gsap.to(this.face.scale, {
            x: 0,
            duration: 0.18,
            ease: 'power1.in',
            onComplete: () => {
                this.face.texture = PIXI.Texture.from(newName)
                gsap.to(this.face.scale, { x: this.baseScaleX, duration: 0.18, ease: 'power1.out' })
            },
        })
        gsap.fromTo(this.scale, { x: 1, y: 1 }, { x: 1.08, y: 1.08, duration: 0.18, yoyo: true, repeat: 1 })
    }

    kill() {
        gsap.killTweensOf(this)
        gsap.killTweensOf(this.scale)
        gsap.killTweensOf(this.face.scale)
    }
}
