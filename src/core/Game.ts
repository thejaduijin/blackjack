import * as PIXI from 'pixi.js'
import { Config } from './Config'
import { GameScene } from '../scenes/GameScene'
import { resize } from './Resize'
import { manifest } from '../assets/manifest'
import { loadFonts } from '../ui/Theme'

export class Game {
    public app: PIXI.Application

    constructor() {
        this.app = new PIXI.Application()

        this.init()
    }

    async init() {
        await this.app.init({
            width: Config.width,
            height: Config.height,
            background: Config.background,
            antialias: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2),
            autoDensity: true,
            // resizeTo: window,
        })

        document.body.appendChild(this.app.canvas)

        await PIXI.Assets.init({ manifest })

        await Promise.all([PIXI.Assets.loadBundle('cards'), loadFonts()])

        resize(this.app)

        const gameScene = new GameScene(this.app)

        this.app.stage.addChild(gameScene)
    }
}
