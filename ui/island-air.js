// Terrain coordinates, cycle length and initial phase. Stagger particles from the first frame.
const particles = (kind, points) => points.map(([x, y, period, phase, size]) =>
  `<span class="air-${kind}" style="left:${x}%;top:${y}%;--period:${period}s;--phase:-${phase}s;--size:${size}em"></span>`
).join('')

export const islandAir = `<div class="island-air" aria-hidden="true"><div class="air-scene">
  ${particles('petal', [
    [75, 77, 8, 1.2, .85], [79, 76, 9, 5.8, 1], [76, 81, 7, 3.2, .7],
    [81, 79, 8.5, 2.6, .78], [77, 75, 10, 8.4, .95]
  ])}
  ${particles('dust', [
    [29, 67, 6, 2, .23], [32, 60, 8, 6, .16], [34, 72, 7, 4, .2],
    [32, 34, 6, 5, .17], [64, 32, 9, 1, .19], [68, 60, 6, 3, .2],
    [65, 69, 8, 3, .16]
  ])}
</div></div>`
