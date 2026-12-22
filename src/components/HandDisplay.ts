import * as PIXI from 'pixi.js'
import gsap from 'gsap'
import { Card, CARD_W, CARD_H } from './Card'
import { Theme } from '../ui/Theme'

export class HandDisplay extends PIXI.Container {
    private cards: PIXI.Container
    private cardObjs: Card[] = []
    private badge: PIXI.Container
    private badgeBg: PIXI.Graphics
    private badgeText: PIXI.Text
    private lastTotal = -1

    /** Global point that new cards fly in from (the shoe). */
    dealOrigin = { x: 0, y: 0 }
    /** Extra delay so player / dealer cards alternate when dealing. */
    delayOffset = 0

    constructor() {
        super()

        this.cards = new PIXI.Container()
        this.addChild(this.cards)

        this.badge = new PIXI.Container()
        this.badge.visible = false
        this.badgeBg = new PIXI.Graphics()
        this.badge.addChild(this.badgeBg)
        this.badgeText = new PIXI.Text({
            text: '0',
            style: { fontFamily: Theme.fontUI, fontSize: 18, fontWeight: '700', fill: 0xffffff },
        })
        this.badgeText.anchor.set(0.5)
        this.badge.addChild(this.badgeText)
        this.addChild(this.badge)
    }

    render(cardNames: string[], total: number, _bet: number, isActive: boolean) {
        // Reuse existing cards, flip hidden ones, deal new ones
        let newCount = 0
        cardNames.forEach((name, index) => {
            const existing = this.cardObjs[index]

            if (existing && existing.cardName === name) return

            if (existing && existing.cardName === 'BACK') {
                existing.flipTo(name)
                return
            }

            if (existing) {
                existing.kill()
                this.cards.removeChild(existing)
                existing.destroy({ children: true })
            }

            const card = new Card(name)
            card.position.set(index * 20 + CARD_W / 2, index * 20 + CARD_H / 2)
            this.cards.addChildAt(card, Math.min(index, this.cards.children.length))
            this.cardObjs[index] = card

            card.playDeal(
                (this.dealOrigin.x - this.x) / this.scale.x,
                (this.dealOrigin.y - this.y) / this.scale.y,
                this.delayOffset + newCount * 0.3
            )
            newCount++
        })

        while (this.cardObjs.length > cardNames.length) {
            const c = this.cardObjs.pop()!
            c.kill()
            this.cards.removeChild(c)
            c.destroy({ children: true })
        }

        // Total badge — sits on the top-right corner of the last card
        const lastCardX = (cardNames.length - 1) * 20
        this.badge.position.set(lastCardX + CARD_W - 2, 0)
        this.badge.visible = cardNames.length > 0
        this.badgeText.text = String(total)

        const busted = total > 21
        const is21 = total === 21
        const ring = busted ? Theme.lose : is21 ? Theme.win : isActive ? Theme.gold : 0x888888

        this.badgeBg.clear()
        this.badgeBg.circle(0, 3, 21).fill({ color: 0x000000, alpha: 0.35 })
        this.badgeBg.circle(0, 0, 21).fill(busted ? 0x5a1410 : 0x0c1f14)
        this.badgeBg.circle(0, 0, 21).stroke({ width: 3, color: ring })
        this.badgeBg.circle(0, 0, 17).stroke({ width: 1, color: 0xffffff, alpha: 0.12 })

        if (total !== this.lastTotal) {
            // let the new card land before the badge pops
            gsap.fromTo(
                this.badge.scale,
                { x: 1.35, y: 1.35 },
                { x: 1, y: 1, duration: 0.4, delay: newCount ? 0.45 : 0, ease: 'back.out(2)' }
            )
            this.lastTotal = total
        }
    }

    clear() {
        this.cardObjs.forEach(c => {
            c.kill()
            this.cards.removeChild(c)
            c.destroy({ children: true })
        })
        this.cardObjs = []
        this.badge.visible = false
        this.lastTotal = -1
    }
}
