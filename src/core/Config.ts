const winW = window.innerWidth
const winH = window.innerHeight
const portrait = winW < winH

// Landscape uses a fixed 720px-tall design space (width follows the screen shape),
// so the same layout works on desktops and short phone screens; Resize.ts scales it to fit.
const ratio = Math.min(2.4, Math.max(1.2, winW / winH))

export const Config = {
  portrait,
  width: portrait ? winW : Math.round(720 * ratio),
  height: portrait ? winH : 720,
  background: 0x07130c,
}
