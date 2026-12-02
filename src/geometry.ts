import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const palette = new Map<string, T.MeshStandardMaterial>()
const baked = new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 })
const glassMat = new T.MeshPhysicalMaterial({ color: '#abe8fa', transparent: true, opacity: .17, roughness: .21, metalness: .09, depthWrite: false, side: T.DoubleSide })
const shapes = {
  box: new T.BoxGeometry(1, 1, 1),
  round: new RoundedBoxGeometry(1, 1, 1, 1, .13),
  ball: new T.SphereGeometry(1, 12, 8),
  smooth: new T.SphereGeometry(1, 20, 12),
  tube: new T.CylinderGeometry(1, 1, 1, 16, 1),
  low: new T.CylinderGeometry(1, 1, 1, 9, 1),
  cone: new T.ConeGeometry(1, 1, 16, 1),
  ring: new T.TorusGeometry(1, .12, 7, 26),
  diamond: new T.OctahedronGeometry(1, 0),
}
export type Shape = keyof typeof shapes
type XYZ = [number, number, number]
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function material(color: string) {
  if (!palette.has(color)) palette.set(color, new T.MeshStandardMaterial({ color, roughness: .68 }))
  return palette.get(color)!
}
export function mesh(parent: T.Object3D, shape: Shape, color: string | T.Material, at: XYZ, size: XYZ, rot: XYZ = [0, 0, 0]) {
  const m = new T.Mesh(shapes[shape], typeof color === 'string' ? material(color) : color)
  m.position.set(...at)
  m.scale.set(...size)
  m.rotation.set(...rot)
  parent.add(m)
  return m
}
export function stick(parent: T.Object3D, color: string, a: XYZ, b: XYZ, radius: number, shape: Shape = 'tube') {
  const from = v(...a), to = v(...b)
  const m = mesh(parent, shape, color, from.clone().lerp(to, .5).toArray(), [radius, from.distanceTo(to), radius])
  m.quaternion.setFromUnitVectors(v(0, 1, 0), to.sub(from).normalize())
  return m
}

/** Bake colored, stationary parts into one draw call. Animated children live outside the batch. */
export function bake(g: T.Group) {
  g.updateMatrixWorld(true)
  const local = g.matrixWorld.clone().invert()
  const parts: T.BufferGeometry[] = []
  g.traverse(obj => {
    if (!(obj instanceof T.Mesh) || !(obj.material instanceof T.MeshStandardMaterial)) return
    const source = obj.geometry as T.BufferGeometry
    const geo = source.index ? source.toNonIndexed() : source.clone()
    geo.applyMatrix4(local.clone().multiply(obj.matrixWorld))
    geo.deleteAttribute('uv')
    const count = geo.attributes.position.count
    const color = obj.material.color
    const colors = new Float32Array(count * 3)
    for (let index = 0; index < count; index++) color.toArray(colors, index * 3)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(geo)
  })
  if (!parts.length) return
  const merged = mergeGeometries(parts)
  parts.forEach(part => part.dispose())
  g.clear()
  merged.userData.stageOwned=true
  g.add(new T.Mesh(merged, baked))
}

const shadowCanvas = document.createElement('canvas')
shadowCanvas.width = shadowCanvas.height = 64
const ink = shadowCanvas.getContext('2d')!
const gradient = ink.createRadialGradient(32, 32, 2, 32, 32, 31)
gradient.addColorStop(0, 'rgba(65,18,55,.55)')
gradient.addColorStop(.58, 'rgba(65,18,55,.26)')
gradient.addColorStop(1, 'rgba(65,18,55,0)')
ink.fillStyle = gradient
ink.fillRect(0, 0, 64, 64)
const shadowMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
const plane = new T.PlaneGeometry(1, 1)
export function shadow(parent: T.Object3D, x: number, z: number, width: number, length: number, y = .071) {
  const m = new T.Mesh(plane, shadowMat)
  m.rotation.x = -Math.PI / 2
  m.position.set(x, y, z)
  m.scale.set(width, length, 1)
  parent.add(m)
  return m
}

export const creams = ['#fff4d4', '#fff9e7', '#f9d38f', '#ffdfab']
export const candy = ['#ef507d', '#fd826f', '#f5ad51', '#64b59e', '#9c79c9']
const half = Math.PI / 2

export function drop(parent: T.Object3D, x: number, y: number, z: number, size = 1, color = '#f7a93c') {
  const g = group(parent, x, y, z)
  const points = [[0, -.68], [.30, -.62], [.48, -.43], [.52, -.13], [.44, .14], [.29, .40], [.14, .67], [0, .95]]
  const geom = new T.LatheGeometry(points.map(([a, b]) => new T.Vector2(a, b)), 16)
  const body = new T.Mesh(geom, material(color))
  g.add(body)
  mesh(g, 'ball', '#ffe4a1', [-.18, .02, .43], [.085, .18, .047], [0, 0, -.42])
  g.scale.setScalar(size)
  return g
}

export function lollipop(parent: T.Object3D, x: number, z: number, height: number, color: string, swirled = true) {
  const g = group(parent, x, 0, z)
  g.rotation.y = Math.sin(z + x) * .5
  mesh(g, 'tube', '#fff1c7', [0, height * .42, 0], [height * .036, height * .88, height * .036])
  mesh(g, 'ball', color, [0, height * .87, 0], [height * .24, height * .247, height * .09])
  if (swirled) {
    const points = Array.from({ length: 38 }, (_, i) => {
      const a = i / 37 * Math.PI * 4.3, r = (1 - i / 38) * height * .214
      return v(Math.cos(a) * r, height * .87 + Math.sin(a) * r, height * (.031 + .062 * (i / 37) ** .5))
    })
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 38, height * .022, 5, false), material('#fff8db')))
  }
  return g
}

export function stripedPost(parent: T.Object3D, x: number, y: number, z: number, height: number, radius: number, color = '#df5682') {
  mesh(parent, 'tube', '#fff0ce', [x, y + height / 2, z], [radius, height, radius])
  for (let i = 0; i < 5; i++) mesh(parent, 'tube', color, [x, y + height * (.14 + i * .18), z], [radius * 1.012, height * .092, radius * 1.012])
  mesh(parent, 'ball', '#fff1cf', [x, y + height, z], [radius * 1.16, radius, radius * 1.16])
}

export function tuft(parent: T.Object3D, x: number, y: number, z: number, scale: number, color: string, variant = 0) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(scale)
  const a = ['#fff3d4', '#ffd9e0', '#e5afd9']
  for (let i = 0; i < 5; i++) {
    const c = Math.sin(i * 32.1 + variant)
    mesh(g, 'ball', i % 3 === 2 ? a[variant % a.length] : color, [(i - 2) * .45, (1 - Math.abs(i - 2) * .25) * .24 + c * .12, c * .16], [.46, .44 + c * .06, .40])
  }
  return g
}

export function waffle(parent: T.Object3D, x: number, y: number, z: number, w: number, depth: number, hidden = false) {
  const g = group(parent, x, y, z)
  mesh(g, 'round', '#ad5d41', [0, -.12, 0], [w, .29, depth])
  mesh(g, 'round', '#edaa56', [0, .01, 0], [w * .99, .19, depth * .99])
  if (!hidden) {
    for (let i = 1; i < 8; i++) mesh(g, 'box', '#f7c279', [(i / 8 - .5) * w, .102, 0], [.048 * w, .035, depth * .96])
    for (let i = 1; i < 7; i++) mesh(g, 'box', '#f7c279', [0, .104, (i / 7 - .5) * depth], [w * .96, .037, .056 * depth])
  }
  return g
}

export function candyCastle(parent: T.Object3D, x = 0, z = -6, scale = 1) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(scale)
  for (const side of [-1,1]) mesh(g, 'round', '#ed86a4', [side*2.98, 1.6, 0], [2.71, 3.18, 1.0])
  mesh(g, 'round', '#ed86a4', [0, 3.06, 0], [3.60, .48, 1.0])
  mesh(g, 'round', '#ff9bb5', [0, 3.4, -.64], [5.1, 2.45, 1.8])
  mesh(g, 'round', '#fac089', [0, 3.55, .58], [7.5, .24, .38])
  for (const [tx, h, r, tz] of [[-4.4, 3.5, .86, .08], [4.4, 3.5, .86, .08], [-2.5, 5.3, .85, -.75], [2.5, 5.3, .85, -.75], [0, 6.25, 1.0, -1.1]]) {
    mesh(g, 'tube', '#f9a589', [tx, h / 2, tz], [r, h, r])
    mesh(g, 'tube', '#ffddad', [tx, h - .35, tz], [r * 1.09, .18, r * 1.09])
    mesh(g, 'cone', '#c6447b', [tx, h + .65, tz], [r * 1.27, 1.62, r * 1.27])
    mesh(g, 'ball', '#e5497c', [tx, h + 1.47, tz], [.17, .17, .17])
    mesh(g, 'round', '#9c637c', [tx, h - .93, tz + r * .94], [.27, .61, .10])
    mesh(g, 'round', '#ffdbb3', [tx, h - 1.22, tz + r * 1.01], [.35, .12, .16])
  }
  for (const sign of [-1, 1]) for (let i = 0; i < 3; i++) mesh(g, 'round', '#ffe9c8', [sign * (1.7 + i * .48), 3.18, .57], [.23, .36, .22])
  const arch = new T.Shape()
  arch.moveTo(-1.62, 0); arch.lineTo(-1.62, 1.52)
  arch.absarc(0, 1.52, 1.62, Math.PI, 0, true); arch.lineTo(1.62, 0); arch.lineTo(1.38, 0); arch.lineTo(1.38, 1.52)
  arch.absarc(0, 1.52, 1.38, 0, Math.PI, false); arch.lineTo(-1.38, 0); arch.closePath()
  const doorFrame = new T.Mesh(new T.ExtrudeGeometry(arch, { depth: .15, bevelSize: .07, bevelThickness: .07, bevelSegments: 2, curveSegments: 14 }), material('#fff0cc'))
  doorFrame.position.z = .57
  g.add(doorFrame)
  mesh(g, 'ball', '#864974', [0, 1.52, .51], [1.40, 1.48, .15])
  for (let i = 0; i < 9; i++) {
    const a = i / 8 * Math.PI
    mesh(g, 'ball', i % 2 === 0 ? '#e34a71' : '#ffc779', [1.52 * Math.cos(a), 1.52 + 1.52 * Math.sin(a), .79], [.14, .14, .085])
  }
  bake(g)
  const left = group(g, -1.33, .05, .77)
  const right = group(g, 1.33, .05, .77)
  for (const [door, sign] of [[left, 1], [right, -1]] as const) {
    mesh(door, 'round', '#b74679', [sign * .65, 1.12, 0], [1.29, 2.22, .17])
    for (let i = 0; i < 4; i++) mesh(door, 'box', '#d96388', [sign * (.18 + i * .3), 1.14, .105], [.045, 2.05, .025])
    mesh(door, 'ball', '#ffe19d', [sign * 1.04, 1.06, .18], [.13, .13, .10])
    bake(door)
  }
  return { g, doors: [left, right] as const }
}

export function horn(parent: T.Object3D, x: number, y: number, z: number, scale = 1, handHeld = false) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(scale)
  const body = group(g)
  const points = [[0, .26], [.10, .24], [.13, .11], [.12, -.10], [.17, -.22], [.26, -.32], [.30, -.39]]
  const geo = new T.LatheGeometry(points.map(([a, b]) => new T.Vector2(a, b)), 22)
  const bell = new T.Mesh(geo, material('#f6bb56'))
  bell.rotation.x = Math.PI
  bell.position.set(0, .16, -.06)
  body.add(bell)
  mesh(body, 'tube', '#8a4938', [0, .548, -.06], [.255, .027, .255])
  mesh(body, 'ring', '#ffe6a2', [0, .56, -.06], [.25, .25, .24], [half, 0, 0])
  const bulb = mesh(body, 'smooth', '#e82d59', [0, -.20, .015], [.244, .273, .242])
  mesh(body, 'ball', '#ff7184', [-.123, -.106, .202], [.066, .107, .031], [0, 0, -.3])
  let ribbon: T.Group | undefined
  if (handHeld) {
    ribbon = group(g, 0, .24, .05)
    mesh(ribbon, 'round', '#fa517e', [-.075, -.17, .045], [.13, .47, .05], [0, 0, -.30])
    mesh(ribbon, 'round', '#fdc956', [.092, -.16, 0], [.12, .42, .045], [0, 0, .33])
    mesh(ribbon, 'ball', '#ff758e', [0, -.027, .05], [.12, .094, .052])
    bake(ribbon)
  }
  return { g, bulb, ribbon }
}

export function travelHat(parent: T.Object3D, x: number, y: number, z: number, scale = 1) {
  const h = group(parent, x, y, z)
  h.scale.setScalar(scale)
  mesh(h, 'smooth', '#9b5b35', [0, 0, 0], [.67, .088, .52])
  mesh(h, 'round', '#bc8051', [0, .155, -.03], [.72, .38, .65], [0, 0, -.11])
  mesh(h, 'tube', '#6f4333', [0, .058, -.03], [.376, .076, .339])
  mesh(h, 'round', '#e2a65f', [.22, .16, .27], [.12, .12, .055])
  bake(h)
  return h
}

export function cube(parent: T.Object3D, x: number, y: number, z: number, color: string, size = .48) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(size)
  mesh(g, 'round', '#7343af', [0, 0, 0], [1, 1, 1])
  for (const [pos, rot] of [
    [[0, 0, .5], [0, 0, 0]], [[.5, 0, 0], [0, half, 0]], [[-.5, 0, 0], [0, -half, 0]], [[0, .5, 0], [-half, 0, 0]],
  ] as [XYZ, XYZ][]) {
    const face = group(g, ...pos)
    face.rotation.set(...rot)
    mesh(face, 'round', color, [0, 0, 0], [.83, .83, .085])
    mesh(face, 'box', '#fff4cc', [0, .075, .047], [.29, .28, .02], [0, 0, Math.PI / 4])
    mesh(face, 'box', '#fff4cc', [0, -.11, .047], [.14, .22, .02])
  }
  bake(g)
  return g
}

export function village(parent: T.Object3D, x: number, z: number, scale = 1) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(scale)
  for (const [i, px, pz] of [[0, -1.75, .1], [1, .12, -.72], [2, 1.65, .26]]) {
    const h = i === 1 ? 1.72 : 1.27
    mesh(g, 'round', '#ffe6b7', [px, h * .45, pz], [1.27, h, 1.05])
    const roof = mesh(g, 'cone', ['#e1617c', '#e8a84d', '#6faba3'][i], [px, h + .2, pz], [.99, .90, .88])
    roof.rotation.y = Math.PI / 4
    mesh(g, 'round', '#a56575', [px, .23, pz + .54], [.30, .54, .12])
    for (const d of [-.37, .37]) mesh(g, 'round', '#ffc568', [px + d, .76, pz + .55], [.20, .27, .12])
  }
  bake(g)
  return g
}

export function truck(parent: T.Object3D, color: string, tankColor: string, chase = false) {
  const g = group(parent)
  const shade = shadow(g, 0, -.62, 4.7, 7.6)
  const suspension = group(g)
  const body = group(suspension)
  const cream = '#ffebbc', dark = '#634058', trim = '#d49a53'
  mesh(body, 'round', dark, [0, .55, -.38], [2.38, .43, 5.65])
  mesh(body, 'round', color, [0, .84, .63], [2.43, .43, 1.64])
  mesh(body, 'round', color, [0, .94, 2.04], [2.43, .61, 1.26])
  mesh(body, 'round', cream, [0, 1.25, 1.79], [2.45, .48, 1.68], [-.035, 0, 0])
  mesh(body, 'round', color, [0, 1.37, 2.18], [2.35, .22, .93])
  mesh(body, 'round', '#ebac72', [0, .59, 2.67], [2.60, .24, .29])
  mesh(body, 'round', dark, [0, 1.0, 2.59], [.91, .34, .14])
  for (let i = 0; i < 7; i++) mesh(body, 'round', '#efb77a', [.108 * (i - 3), 1.0, 2.68], [.043, .25, .035])
  mesh(body, 'round', '#ffda9c', [0, 1.42, 2.55], [.18, .086, .14])
  mesh(body, 'round', '#e8ba83', [0, 1.29, .29], [2.18, .48, .21])
  mesh(body, 'round', dark, [0, 1.62, 1.37], [2.13, .24, .47], [-.13, 0, 0])
  mesh(body, 'round', color, [0, 3.10, .88], [2.49, .20, 1.62], [-.06, 0, 0])
  mesh(body, 'round', cream, [0, 2.98, 1.46], [2.52, .15, .44], [-.15, 0, 0])
  mesh(body, 'round', color, [0, 1.98, .37], [2.39, 1.88, .25])
  for (const s of [-1, 1]) {
    stick(body, cream, [s * 1.11, 1.65, 1.54], [s * 1.13, 3.00, 1.30], .058, 'low')
    mesh(body, 'round', cream, [s * 1.13, 2.36, 1.38], [.083, 1.38, .076], [.18, 0, 0])
    mesh(body, 'round', cream, [s * 1.12, 2.36, .34], [.095, 1.35, .084])
    mesh(body, 'round', color, [s * 1.1, .96, 1.9], [.38, .49, .95])
    mesh(body, 'round', '#644e70', [s * .63, 1.31, .71], [.78, .22, .65])
    mesh(body, 'round', '#815976', [s * .63, 1.65, .43], [.74, .75, .21], [.09, 0, 0])
    for (const d of [-.23, .23]) {
      mesh(body, 'round', '#b58396', [s * .63 + d, 1.71, .546], [.022, .53, .022], [.09, 0, 0])
      mesh(body, 'round', '#b58396', [s * .63 + d, 1.42, .78], [.022, .024, .45])
    }
    mesh(body, 'round', '#a6786d', [s * 1.30, .61, .78], [.36, .15, 1.22])
    for (let i = 0; i < 5; i++) mesh(body, 'box', '#e3b58b', [s * 1.36, .691, .42 + i * .17], [.17, .024, .042])
    mesh(body, 'round', '#efbd7b', [s * 1.31, 2.25, 1.47], [.16, .075, .22])
    mesh(body, 'round', color, [s * 1.39, 2.29, 1.47], [.14, .31, .25])
    mesh(body, 'round', '#92d5db', [s * 1.39, 2.29, 1.35], [.108, .24, .027])
  }
  const steering=group(suspension,-.62,1.96,1.43)
  mesh(steering, 'ring', '#58445d', [0,0,0], [.27,.27,.26], [-.29,0,0])
  mesh(steering, 'round', '#f6bb76', [0,0,0], [.21,.075,.10])
  bake(steering)
  mesh(body, 'round', '#f7cc8d', [.22, 1.58, 1.442], [.17, .13, .22])
  const h = horn(suspension, .34, 1.81, 1.09, .47)
  h.g.rotation.set(-.63, 0, .36)
  if (!chase) {
    mesh(body, 'tube', tankColor, [0, 1.49, -1.58], [1.02, 2.88, 1.02], [half, 0, 0])
    for (const p of [-2.99, -.15]) mesh(body, 'smooth', tankColor, [0, 1.49, p], [1.016, 1.016, .56])
    for (const p of [-2.63, -.68]) mesh(body, 'tube', cream, [0, 1.49, p], [1.045, .17, 1.045], [half, 0, 0])
    mesh(body, 'tube', dark, [0, 2.48, -1.59], [.35, .12, .35])
    mesh(body, 'tube', '#f9cc85', [0, 2.55, -1.59], [.37, .11, .37])
    for (const s of [-1, 1]) {
      mesh(body, 'ball', '#fff0c6', [s * .986, 1.58, -1.65], [.088, .47, .48])
      const d = drop(body, s * 1.063, 1.57, -1.65, .42)
      d.rotation.y = s * half
    }
    for (const x of [-.37, .37]) stick(body, '#e7bd89', [x, .72, -3.40], [x, 2.23, -3.36], .047, 'low')
    for (let i = 0; i < 6; i++) stick(body, '#ffdd9f', [-.39, .82 + i * .25, -3.42], [.39, .82 + i * .25, -3.42], .044, 'low')
    const hose = new T.CatmullRomCurve3([v(1.01, .95, -2.60), v(1.23, .79, -2.27), v(1.23, .77, -1.07), v(1.12, 1.0, -.76)])
    body.add(new T.Mesh(new T.TubeGeometry(hose, 16, .069, 8, false), material('#4e5261')))
  }
  bake(body)
  const glass = mesh(suspension, 'box', glassMat, [0, 2.33, 1.434], [2.17, 1.30, .027], [-.182, 0, 0])
  const reflection = group(suspension, -.36, 2.36, 1.46)
  const glare = new T.MeshBasicMaterial({ color: '#fff2d4', transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide })
  mesh(reflection, 'box', glare, [0, 0, 0], [.064, .91, .007], [-.182, 0, -.31])
  mesh(reflection, 'box', glare, [.15, 0, 0], [.028, .81, .007], [-.182, 0, -.31])
  const wiper = group(suspension, -.49, 1.72, 1.536)
  stick(wiper, '#59405b', [0, 0, 0], [.49, .15, -.025], .025, 'low')
  stick(wiper, '#59405b', [.19, .104, -.012], [.72, .178, -.029], .028, 'low')
  bake(wiper)
  const headlights = [-1, 1].map(s => {
    const lamp = group(suspension, s * .89, 1.06, 2.59)
    mesh(lamp, 'tube', '#da9a68', [0, 0, 0], [.278, .16, .278], [half, 0, 0])
    mesh(lamp, 'ball', '#fff1b0', [0, 0, .095], [.23, .231, .084])
    mesh(lamp, 'ball', '#fffbe0', [-.055, .063, .162], [.072, .072, .021])
    bake(lamp)
    return lamp
  })
  const door = group(suspension, 1.16, 1.05, 1.33)
  mesh(door, 'round', color, [0, .33, -.48], [.15, .69, .97])
  mesh(door, 'round', cream, [.071, .59, -.49], [.072, .12, .94])
  mesh(door, 'round', trim, [.108, .48, -.66], [.073, .071, .26])
  bake(door)
  const wheels: T.Group[] = []
  for (const s of [-1, 1]) for (const z of [1.7, -1.74, -2.72]) {
    if (chase && z === -2.72) continue
    const wheel = group(suspension, s * 1.18, .49, z)
    mesh(wheel, 'tube', '#392e48', [0, 0, 0], [.47, .31, .47], [0, 0, half])
    mesh(wheel, 'ring', '#4d3e56', [s * .153, 0, 0], [.414, .414, .42], [0, half, 0])
    mesh(wheel, 'tube', '#6f5365', [s * .167, 0, 0], [.274, .075, .274], [0, 0, half])
    mesh(wheel, 'tube', '#d8a579', [s * .210, 0, 0], [.19, .033, .19], [0, 0, half])
    mesh(wheel, 'tube', '#705464', [s * .232, 0, 0], [.076, .022, .076], [0, 0, half])
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3
      mesh(wheel, 'ball', '#fff0c4', [s * .244, Math.sin(a) * .127, Math.cos(a) * .127], [.024, .024, .024])
    }
    bake(wheel)
    wheels.push(wheel)
  }
  const tap = group(suspension, 1.06, .91, -2.58)
  const tapMetal = group(tap)
  mesh(tapMetal, 'tube', trim, [.08, 0, 0], [.117, .22, .117], [0, 0, half])
  mesh(tapMetal, 'tube', cream, [.22, -.123, 0], [.102, .24, .102])
  bake(tapMetal)
  const handle = group(tap, .21, .13, 0)
  mesh(handle, 'ring', '#e8496d', [0, 0, 0], [.146, .146, .148], [half, 0, 0])
  mesh(handle, 'box', '#e8496d', [0, 0, 0], [.276, .04, .045])
  mesh(handle, 'box', '#e8496d', [0, 0, 0], [.045, .04, .276])
  bake(handle)
  const drips = drop(tap, .22, -.26, 0, .19)
  drips.visible = false
  tap.visible = !chase
  const moustache = tuft(suspension, 0, 1.15, 2.77, .57, '#fff8e6')
  bake(moustache)
  moustache.visible = false
  return { g, shade, suspension, body, horn: h, door, wheels, glass, wiper, steering, headlights, tap, handle, drips, moustache }
}
