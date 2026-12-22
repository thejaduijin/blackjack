import * as PIXI from 'pixi.js'

export const Theme = {
  gold: 0xf5c542,
  goldLight: 0xffe9a8,
  goldDark: 0xa87a14,
  win: 0x3ddc84,
  lose: 0xff5a4d,
  push: 0xb9c4cf,
  fontTitle: 'Cinzel, Georgia, serif',
  fontUI: 'Poppins, "Segoe UI", Arial, sans-serif',
}

export function linearGradient(
  stops: Array<[number, string]>,
  horizontal = false
): PIXI.FillGradient {
  return new PIXI.FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: horizontal ? { x: 1, y: 0 } : { x: 0, y: 1 },
    colorStops: stops.map(([offset, color]) => ({ offset, color })),
    textureSpace: 'local',
  })
}

/** Dark glass panel with soft shadow and a gold border. */
export function drawPanel(
  g: PIXI.Graphics,
  w: number,
  h: number,
  radius = 16,
  border: number = Theme.gold,
  alpha = 0.92
) {
  g.clear()
  g.roundRect(0, 6, w, h, radius).fill({ color: 0x000000, alpha: 0.35 })
  g.roundRect(0, 0, w, h, radius).fill({
    fill: linearGradient([
      [0, '#16301f'],
      [1, '#07110b'],
    ]),
    alpha,
  })
  g.roundRect(0, 0, w, h, radius).stroke({ width: 2, color: border, alpha: 0.9 })
  g.roundRect(4, 4, w - 8, h - 8, Math.max(radius - 4, 2)).stroke({
    width: 1,
    color: 0xffffff,
    alpha: 0.07,
  })
  return g
}

export function goldTextFill(): PIXI.FillGradient {
  return linearGradient([
    [0, '#fff3c4'],
    [0.5, '#f5c542'],
    [1, '#b8860b'],
  ])
}

export async function loadFonts() {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('700 24px "Cinzel"'),
        document.fonts.load('600 16px "Poppins"'),
        document.fonts.load('700 16px "Poppins"'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ])
  } catch {
    /* fall back to system fonts */
  }
}
