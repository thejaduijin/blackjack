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
            // design space is scaled to the window, so render at the on-screen density
            resolution: Math.min(
                3,
                (window.devicePixelRatio || 1) *
                Math.max(1, Math.min(window.innerWidth / Config.width, window.innerHeight / Config.height))
            ),
            autoDensity: true,
            // resizeTo: window,
        })

        document.body.appendChild(this.app.canvas)

        await PIXI.Assets.init({ manifest })

        await Promise.all([PIXI.Assets.loadBundle('cards'), loadFonts()])

        resize(this.app)

        // layouts differ per orientation, so rebuild when the device is rotated
        window.addEventListener('resize', () => {
            if ((window.innerWidth < window.innerHeight) !== Config.portrait) location.reload()
        })

        const gameScene = new GameScene(this.app)

        this.app.stage.addChild(gameScene)
    }
}
