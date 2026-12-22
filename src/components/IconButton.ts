import * as PIXI from 'pixi.js'
import gsap from 'gsap'
import { Theme, linearGradient } from '../ui/Theme'

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0')
function lighten(c: number, t: number) {
    const ch = (v: number) => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t))
    return (ch((c >> 16) & 255) << 16) | (ch((c >> 8) & 255) << 8) | ch(c & 255)
}

export class IconButton extends PIXI.Container {

    private icon: PIXI.Sprite
    private btn_label: PIXI.Text
    private hovered = false
    private baseScale = 1
    private glow: PIXI.Graphics

    constructor(
        iconAlias: string,
        buttonName: string,
        width: number,
        height: number,
        onClick: () => void,
        accent: number = Theme.gold
    ) {
        super()

        const R = Math.max(width, height) * 0.78

        this.eventMode = 'static'
        this.cursor = 'pointer'
        this.hitArea = new PIXI.Circle(0, 0, R + 4)

        // Glow (shown on hover)
        this.glow = new PIXI.Graphics()
        this.glow.circle(0, 0, R + 8).fill({ color: accent, alpha: 0.28 })
        this.glow.alpha = 0
        this.addChild(this.glow)

        // Body
        const body = new PIXI.Graphics()
        body.circle(0, 5, R).fill({ color: 0x000000, alpha: 0.4 })
        body.circle(0, 0, R).fill({
            fill: linearGradient([[0, hex(lighten(accent, 0.6))], [0.45, hex(accent)], [1, hex(lighten(accent, -0.55))]]),
        })
        body.circle(0, 0, R - 4).fill({
            fill: linearGradient([[0, '#2b4636'], [1, '#0c1a12']]),
        })
        body.ellipse(0, -R * 0.45, R * 0.62, R * 0.32).fill({ color: 0xffffff, alpha: 0.1 })
        this.addChild(body)

        this.icon = PIXI.Sprite.from(iconAlias)
        this.icon.anchor.set(0.5)
        this.icon.width = width
        this.icon.height = height
        this.addChild(this.icon)

        this.btn_label = new PIXI.Text({
            text: buttonName,
            style: {
                fontFamily: Theme.fontUI,
                fontSize: 13,
                fontWeight: '700',
                letterSpacing: 1.5,
                fill: 0xffffff,
                align: 'center',
                stroke: { color: 0x000000, width: 4 },
            },
        })
        this.btn_label.anchor.set(0.5)
        this.btn_label.y = R + 16
        this.addChild(this.btn_label)

        this.on('pointerover', () => {
            this.hovered = true
            gsap.to(this.scale, { x: this.baseScale * 1.08, y: this.baseScale * 1.08, duration: 0.15 })
            gsap.to(this.glow, { alpha: 1, duration: 0.15 })
        })
        this.on('pointerout', () => {
            this.hovered = false
            gsap.to(this.scale, { x: this.baseScale, y: this.baseScale, duration: 0.15 })
            gsap.to(this.glow, { alpha: 0, duration: 0.15 })
        })
        this.on('pointerdown', this.pressAnim.bind(this))
        this.on('pointerup', () => {
            this.releaseAnim()
            onClick()
        })
        this.on('pointerupoutside', this.releaseAnim.bind(this))
    }

    setBaseScale(s: number) {
        this.baseScale = s
        this.scale.set(s)
    }

    pressAnim() {
        gsap.to(this.scale, { x: this.baseScale * 0.9, y: this.baseScale * 0.9, duration: 0.1 })
    }

    releaseAnim() {
        const s = this.baseScale * (this.hovered ? 1.08 : 1)
        gsap.to(this.scale, { x: s, y: s, duration: 0.1 })
    }

    setDisabled(disabled: boolean) {
        this.eventMode = disabled ? 'none' : 'static';
        this.alpha = disabled ? 0.45 : 1;
        if (disabled) {
            this.hovered = false
            this.scale.set(this.baseScale)
            this.glow.alpha = 0
        }
    }
}
