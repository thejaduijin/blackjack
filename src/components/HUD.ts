import * as PIXI from 'pixi.js'
import gsap from 'gsap'
import { Theme, drawPanel } from '../ui/Theme'

const fmt = (v: number) => '$' + Number(v.toFixed(2)).toLocaleString('en-US')

export class HUD extends PIXI.Container {
  balanceText: PIXI.Text
  betText: PIXI.Text
  private shownBalance = 5000
  private shownBet = 0
  private proxy = { balance: 5000, bet: 0 }

  constructor() {
    super()

    const panel = new PIXI.Graphics()
    drawPanel(panel, 250, 104, 16)
    this.addChild(panel)

    const label = (text: string, y: number) => {
      const t = new PIXI.Text({
        text,
        style: { fontFamily: Theme.fontUI, fontSize: 11, fontWeight: '600', letterSpacing: 3, fill: Theme.gold },
      })
      t.position.set(18, y)
      this.addChild(t)
    }
    const value = (y: number, size: number, fill: number | string) => {
      const t = new PIXI.Text({
        text: '',
        style: { fontFamily: Theme.fontUI, fontSize: size, fontWeight: '700', fill },
      })
      t.position.set(18, y)
      this.addChild(t)
      return t
    }

    label('BALANCE', 11)
    this.balanceText = value(24, 28, 0xffffff)
    const divider = new PIXI.Graphics()
    divider.rect(18, 62, 214, 1).fill({ color: Theme.gold, alpha: 0.3 })
    this.addChild(divider)
    label('CURRENT BET', 68)
    this.betText = value(80, 18, Theme.goldLight)

    this.balanceText.text = fmt(this.proxy.balance)
    this.betText.text = fmt(this.proxy.bet)
  }

  update(balance: number, bet: number) {
    if (balance !== this.shownBalance) {
      const up = balance > this.shownBalance
      gsap.killTweensOf(this.proxy, 'balance')
      gsap.to(this.proxy, {
        balance,
        duration: 0.6,
        ease: 'power2.out',
        onUpdate: () => (this.balanceText.text = fmt(this.proxy.balance)),
        onComplete: () => (this.balanceText.text = fmt(balance)),
      })
      if (up) {
        this.balanceText.style.fill = Theme.win
        gsap.delayedCall(0.9, () => (this.balanceText.style.fill = 0xffffff))
        gsap.fromTo(this.balanceText.scale, { x: 1.12, y: 1.12 }, { x: 1, y: 1, duration: 0.4 })
      }
      this.shownBalance = balance
    }
    if (bet !== this.shownBet) {
      gsap.killTweensOf(this.proxy, 'bet')
      gsap.to(this.proxy, {
        bet,
        duration: 0.3,
        onUpdate: () => (this.betText.text = fmt(this.proxy.bet)),
        onComplete: () => (this.betText.text = fmt(bet)),
      })
      this.shownBet = bet
    }
  }
}
