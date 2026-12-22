import * as PIXI from 'pixi.js'
import gsap from 'gsap'
import { IconButton } from './IconButton'
import { Theme, drawPanel, goldTextFill } from '../ui/Theme'

export class InsurancePopup extends PIXI.Container {
    maxWidth = Infinity
    private bg: PIXI.Graphics
    private titleText: PIXI.Text
    private amountText: PIXI.Text
    private yesBtn!: IconButton
    private noBtn!: IconButton

    constructor() {
        super()
        this.visible = false

        // Background
        this.bg = new PIXI.Graphics()
        drawPanel(this.bg, 500, 240, 24)
        this.bg.pivot.set(250, 120)
        this.addChild(this.bg)

        // Title
        this.titleText = new PIXI.Text({
            text: 'INSURANCE?',
            style: {
                fontFamily: Theme.fontTitle,
                fontSize: 42,
                fontWeight: '800',
                align: 'center',
                fill: goldTextFill(),
                stroke: { color: 0x3a2200, width: 5 },
            },
        })
        this.titleText.anchor.set(0.5)
        this.titleText.y = -50
        this.addChild(this.titleText)

        // Amount text
        this.amountText = new PIXI.Text({
            text: '',
            style: { fontFamily: Theme.fontUI, fill: '#ffffff', fontSize: 22, fontWeight: '600', align: 'center' },
        })
        this.amountText.anchor.set(0.5)
        this.amountText.y = 10
        this.addChild(this.amountText)

        // Yes button
        this.yesBtn = new IconButton('btn_insurance', 'YES', 40, 40, () => { }, Theme.win)
        this.yesBtn.position.set(-90, 62)
        this.addChild(this.yesBtn)

        // No button
        this.noBtn = new IconButton('btn_clear', 'NO', 40, 40, () => { }, Theme.lose)
        this.noBtn.position.set(90, 62)
        this.addChild(this.noBtn)
    }

    show(insuranceAmount: number, onYes: () => void, onNo: () => void) {
        this.visible = true
        this.alpha = 1
        this.scale.set(0)

        if (insuranceAmount === 0) {
            this.amountText.text = 'Bet too small for insurance'
            this.yesBtn.setDisabled(true)  // can't take insurance
        } else {
            this.amountText.text = `Insurance bet: $${insuranceAmount}`
            this.yesBtn.setDisabled(false)
        }

        this.amountText.text = `Insurance bet: $${insuranceAmount}`

        // Wire up callbacks fresh each show
        this.yesBtn.removeAllListeners('pointertap')
        this.noBtn.removeAllListeners('pointertap')

        this.yesBtn.on('pointertap', () => {
            this.hide()
            onYes()
        })

        this.noBtn.on('pointertap', () => {
            this.hide()
            onNo()
        })

        const fit = Math.min(1, this.maxWidth / 500)
        gsap.to(this.scale, {
            x: fit,
            y: fit,
            duration: 0.4,
            ease: 'back.out(1.7)',
        })
    }

    hide() {
        gsap.to(this, {
            alpha: 0,
            duration: 0.3,
            onComplete: () => {
                this.visible = false
            }
        })
    }
}