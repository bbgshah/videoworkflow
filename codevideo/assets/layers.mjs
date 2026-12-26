// Code-drawn SVG source for new artwork. Coordinates are design units.
// Call svg() before rasterization to keep the editable art in the run.
export function svg(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`
}
export function wash(name, colors) {
  return `<defs><linearGradient id="${name}" x1="0" x2="0" y1="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`
}
export function repeat(n, draw) {
  return Array.from({ length: n }, (_, j) => draw(j)).join('')
}
export function place(c, im, x, y, w, h, anchorX = 0.5, anchorY = 0.5) {
  c.drawImage(im, x - w * anchorX, y - h * anchorY, w, h)
}
