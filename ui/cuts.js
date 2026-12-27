import {box, group, loft, poly, rod} from './mini.js'

export const sides = [-1, 1]
export const tau = Math.PI * 2
export const brass = 0xd7ab62
export const leather = 0x4a3433
export const steel = 0x9296a7
export const charcoal = 0x272734

// Keep scaling on the actual garment. Bone transforms stay rigid, including the
// separately bound elbow/knee rings and the grips of equipped weapons.
export function fit(bone, width, height, depth = width) {
  const g = group(bone)
  g.scale.set(width, height, depth)
  return g
}

// Pattern with a ruled surface. Drapery, fins and folds are sewn from patches
// that share the same edge samples, even around the back of the figure.
export function patch(node, color, columns, rows, sample) {
  const points = [], faces = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const n = points.length
      points.push(sample(i / columns, j / rows))
      if (i && j) faces.push([n-columns-2, n-columns-1, n, n-1])
    }
  }
  return poly(node, color, points, faces, true)
}

// A hard-edged raised facet with an offset ridge. Use outward normals for
// tapered metal plates, fur tufts, scales and stones on angled surfaces.
export function facet(node, color, start, end, width, relief, normal = [0,0,1]) {
  const [x,y,z] = start, [u,v,w] = end, [a,b,c] = normal
  const dx = u-x, dy = v-y, dz = w-z
  const tx = dy*c-dz*b, ty = dz*a-dx*c, tz = dx*b-dy*a
  const scale = width / Math.hypot(tx,ty,tz)
  const point = (t,d,h) => [x+t*dx+tx*scale*d+a*relief*h,
    y+t*dy+ty*scale*d+b*relief*h, z+t*dz+tz*scale*d+c*relief*h]
  return poly(node, color, [start,point(.37,-1,0),end,point(.37,1,0),point(.46,0,1)],
    [[0,1,4],[1,2,4],[2,3,4],[3,0,4]])
}

export function band(node, color, y, rx, rz, h = .025, x = 0, z = 0) {
  return loft(node, color, [[y-h/2,rx*.96,rz*.96,x,z],[y,rx,rz,x,z],[y+h/2,rx*.96,rz*.96,x,z]], 10)
}

export function clasp(node, metal, core, x, y, z, radius) {
  const r = radius
  rod(node, metal, [x,y,z-r*.24], [x,y,z+r*.18], r, r*.91)
  rod(node, core, [x,y,z+r*.19], [x,y,z+r*.45], r*.73, r*.43)
}

export function buckle(node, color, x, y, z, k = 1) {
  const g = group(node,x,y,z)
  g.scale.setScalar(k)
  box(g, leather,0,0,0,.087,.054,.01)
  for (const s of sides) {
    box(g,color,0,s*.03,.01,.094,.012,.014)
    box(g,color,s*.042,0,.01,.011,.055,.012)
  }
  box(g,color,-.02,0,.012,.057,.008,.008)
}

export function pelt(node, outer, inner, length = .2) {
  for (let j=0; j<8; j++) {
    const a = j * Math.PI / 4, x = Math.sin(a), z = Math.cos(a)
    facet(node, j%2 ? outer : inner, [.026*x,.064,.028*z],
      [.154*x,-length+.043*(j%2),.158*z], .081,.073, [x,.05,z])
    facet(node, outer, [.034*x,.076,.034*z],
      [.198*x,-length*.44+.052*((j+1)%3),.182*z], .065,.034, [x,.3,z])
  }
}
