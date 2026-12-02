import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bake, group, horn, material, mesh, stick, travelHat, v } from './geometry'

export type PomniPose = 'stand' | 'sit' | 'horn' | 'reach' | 'wave' | 'hide' | 'talk' | 'think' | 'smile'
export async function pomni() {
  const gltf = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'assets/pomni.glb')
  const root = new T.Group()
  const model = gltf.scene
  const scalar = .325
  model.scale.setScalar(scalar)
  model.rotation.y = -Math.PI / 2
  root.add(model)
  let skin: T.SkinnedMesh | undefined
  model.traverse(o => {
    if (o instanceof T.SkinnedMesh) {
      skin = o
      // The stage animates far away from the bind pose during the stretched reach.
      o.frustumCulled = false
    }
  })
  if (!skin) throw new Error('Помни. Скелет не найден')
  const bones = new Map(skin.skeleton.bones.map(b => [b.name, b]))
  const bone = (name: string) => bones.get(name)!
  const rotations = new Map([...bones].map(([name, b]) => [name, b.quaternion.clone()]))
  const bRest = bone('body').position.clone()
  const smilePath = new T.QuadraticBezierCurve3(v(.884,.270,-.207),v(.989,.055,0),v(.884,.270,.207))
  const grin = new T.Mesh(new T.TubeGeometry(smilePath,14,.025,7),material('#632e42'))
  bone('head').add(grin)
  const lashes = group(bone('head'))
  for (const side of [-1,1]) for(let i=0;i<2;i++){
    stick(lashes,'#593643',[.892,.985-i*.055,side*(.61+i*.039)],[.889,.999-i*.041,side*(.71+i*.039)],.016,'low')
  }
  bake(lashes)
  const mixer = new T.AnimationMixer(model)
  const blink = mixer.clipAction(gltf.animations.find(c => c.name === 'Blink')!)
  blink.setLoop(T.LoopOnce, 1)
  let nextBlink = 2.9
  let reach = 0
  let wristGap: number | undefined
  let last = ''
  const q = new T.Quaternion()
  const origin = new T.Vector3()
  const endpoint = new T.Vector3()
  function orient(name: string, child: string, target: T.Vector3) {
    const current = bone(name)
    const parent = current.parent!
    parent.updateWorldMatrix(true, false)
    endpoint.copy(target)
    parent.worldToLocal(endpoint).sub(current.position).normalize()
    origin.copy(bone(child).position).normalize().applyQuaternion(rotations.get(name)!)
    q.setFromUnitVectors(origin, endpoint)
    current.quaternion.copy(rotations.get(name)!).premultiply(q)
  }

  return {
    root, model, skin,
    landmarks(){
      return Object.fromEntries(['head','hat','body','hip_l','hip_r','shoe_l','shoe_r'].map(key=>[key,bone(key).getWorldPosition(v(0,0,0))]))
    },
    get wristGap(){return wristGap}, clips: gltf.animations.map(clip => clip.name), bones: bones.size,
    update(time: number, dt: number, pose: PomniPose, target?: T.Vector3, look = 0, bounce = 0, seatBlend?:number, step = 0) {
      if (time > nextBlink) {
        nextBlink = time + 3.7 + .75 * Math.sin(time * 1.32)
        blink.reset().play()
      }
      mixer.update(dt)
      if (last !== pose && pose === 'hide') reach = 0
      last = pose
      const seated = seatBlend ?? (['sit','horn','reach','talk','think'].includes(pose) ? 1 : 0)
      model.position.y = -.29*seated + bounce
      const body = bone('body')
      body.position.copy(bRest)
      bone('head').rotation.set(0, look, -.035 + Math.sin(time * 1.6) * .034 + (pose === 'think' ? -.11 : 0))
      bone('hat').rotation.z = .033 * Math.sin(time * 4.5) + bounce * 1.1
      const smiling=pose==='smile'||pose==='wave'
      grin.visible=smiling
      bone('smile').scale.setScalar(smiling?.001:1)
      if(pose==='talk')bone('smile').scale.y=.88+.31*Math.sin(time*15)
      for (const side of ['r', 'l']) {
        bone('hip_' + side).rotation.z = 1.03*seated + (side==='r'?.62:.22)*step
        bone('knee_' + side).rotation.z = -1.20*seated - (side==='r'?.96:.46)*step
        bone('shoe_' + side).rotation.z = .18*seated+.22*step
        bone('upper_' + side).quaternion.copy(rotations.get('upper_' + side)!)
        bone('fore_' + side).quaternion.copy(rotations.get('fore_' + side)!)
        bone('palm_' + side).quaternion.copy(rotations.get('palm_' + side)!)
        bone('upper_' + side).rotateZ(-.025+.385*seated+.3*step)
        bone('fore_' + side).rotateZ(.12+.34*seated+.24*step)
      }
      root.visible = pose !== 'hide'
      reach = T.MathUtils.damp(reach, (target && (pose === 'horn' || pose === 'reach')) ? 1 : 0, 13, dt)
      wristGap=undefined
      if (target && reach > .005) {
        // Solve the reaching arm in a slightly outward elbow plane. Preserve both segment lengths.
        const left = bone('upper_l').getWorldPosition(v(0, 0, 0))
        const right = bone('upper_r').getWorldPosition(v(0, 0, 0))
        const side = left.distanceToSquared(target)<right.distanceToSquared(target)?'l':'r'
        const shoulder = side==='l'?left:right
        const upper='upper_'+side, fore='fore_'+side, palm='palm_'+side
        const naturalPalm = bone(palm).getWorldPosition(v(0, 0, 0))
        const to = naturalPalm.lerp(target, reach)
        const a = bone(fore).position.length() * scalar
        const b = bone(palm).position.length() * scalar
        const dir = to.clone().sub(shoulder)
        const distance = T.MathUtils.clamp(dir.length(), .055, a + b - .001)
        dir.normalize()
        const offset = v(side==='l'?.55:-.55, -1, -.29).applyQuaternion(root.getWorldQuaternion(q))
        offset.addScaledVector(dir, -offset.dot(dir)).normalize()
        const along = (a*a + distance*distance - b*b) / (2 * distance)
        const elbow = shoulder.clone().addScaledVector(dir, along).addScaledVector(offset, Math.sqrt(Math.max(0, a*a - along*along)))
        const wrist = shoulder.clone().addScaledVector(dir, distance)
        orient(upper, fore, elbow)
        orient(fore, palm, wrist)
        wristGap=bone(palm).getWorldPosition(v(0,0,0)).distanceTo(target)
      }
      if (pose === 'wave') {
        bone('upper_l').rotateX(-1.32)
        bone('upper_l').rotateZ(.52)
        bone('fore_l').rotateX(-1.13 + Math.sin(time * 7) * .25)
      }
    },
  }
}

export function gummigoo(parent: T.Object3D, hatOn = true) {
  const root = group(parent)
  const trunk = group(root)
  const lime = '#b7c34f', yellow = '#eed16a', amber = '#edac55', shadowGreen = '#83a95a'
  mesh(trunk, 'ball', lime, [0, .88, 0], [.42, .59, .30])
  mesh(trunk, 'ball', yellow, [0, .79, .232], [.31, .42, .111])
  mesh(trunk, 'round', '#b58242', [0, .53, 0], [.74, .115, .60])
  mesh(trunk, 'round', '#f3cb72', [.015, .53, .312], [.14, .125, .04])
  mesh(trunk, 'ball', '#acce65', [0, 1.26, 0], [.27, .30, .25])
  bake(trunk)
  const head = group(root, 0, 1.36, .03)
  const skull = group(head)
  mesh(skull, 'ball', '#c3cf59', [0, .25, 0], [.36, .36, .37])
  mesh(skull, 'round', amber, [0, .128, .34], [.65, .27, .76], [-.10, 0, 0])
  mesh(skull, 'round', '#f1bb5d', [0, .226, .65], [.64, .19, .27], [-.13, 0, 0])
  mesh(skull, 'round', '#885e42', [0, .035, .46], [.54, .052, .45])
  for (const s of [-1, 1]) {
    mesh(skull, 'ball', '#735846', [s * .17, .245, .782], [.059, .032, .019])
    mesh(skull, 'ball', '#f5e995', [s * .218, .384, .17], [.176, .18, .147], [0, 0, -.25 * s])
    mesh(skull, 'ball', '#fff9df', [s * .212, .409, .272], [.123, .143, .059])
    mesh(skull, 'ball', '#513950', [s * .195, .404, .324], [.048, .093, .029])
    mesh(skull, 'ball', '#fff8df', [s * .195 - .015, .436, .350], [.019, .024, .015])
    mesh(skull, 'ball', '#93a44c', [s * .212, .534, .23], [.145, .048, .077], [0, 0, -.19*s])
    mesh(skull, 'cone', '#fff3bd', [s * .219, .025, .465], [.052, .087, .054], [0, 0, Math.PI])
    mesh(skull, 'cone', '#fff3bd', [s * .159, .032, .653], [.036, .067, .043], [0, 0, Math.PI])
    mesh(skull, 'ball', '#f29b6a', [s * .293, .154, .295], [.067, .092, .111])
  }
  bake(skull)
  const jaw = group(head, 0, .009, .18)
  mesh(jaw, 'round', '#e7bf61', [0, -.013, .248], [.59, .13, .63])
  bake(jaw)
  const hat = travelHat(head, -.034, .59, -.022, .89)
  hat.rotation.z = -.075
  hat.visible = hatOn
  const tail = group(root, 0, .48, -.19)
  const tailCurve = new T.CatmullRomCurve3([v(0, .04, 0), v(.12, -.17, -.37), v(.42, -.22, -.79), v(.80, -.16, -1.08), v(1.12, -.02, -1.14)])
  for (let i = 0; i < 10; i++) {
    const p = tailCurve.getPoint(i/9)
    const s = .19 - .149*i/9
    mesh(tail, 'ball', i > 6 ? '#e7aa4b' : lime, p.toArray(), [s*1.32, s, s*1.34])
    if (i > 1 && i < 9) mesh(tail, 'cone', shadowGreen, [p.x, p.y + s*.67, p.z], [s*.58, s*.88, s*.64])
  }
  bake(tail)
  const legs = [-1, 1].map(s => {
    const g = group(root, s * .24, .47, .011)
    mesh(g, 'ball', lime, [s * .06, -.20, .048], [.158, .26, .163])
    mesh(g, 'round', '#cbbe5f', [s * .085, -.374, .135], [.29, .149, .42])
    bake(g)
    return g
  })
  const arms = [-1, 1].map(s => {
    const g = group(root, s*.35, 1.17, .01)
    const lower = group(g, s*.16, -.21, .035)
    const sleeve=group(g)
    stick(sleeve, lime, [0, 0, 0], [s*.16, -.21, .04], .102)
    bake(sleeve)
    stick(lower, lime, [0, 0, 0], [s*.079, -.18, .077], .09)
    mesh(lower, 'ball', yellow, [s*.095, -.22, .102], [.13, .118, .087])
    for (let i = -1; i <= 1; i++) mesh(lower, 'ball', yellow, [s*.097 + i*.065, -.264, .158], [.042, .056, .045])
    bake(lower)
    return { arm: g, lower }
  })
  return { root, head, hat, tail, arms, peek(peeking:boolean){
    head.visible=trunk.visible=!peeking
    legs.forEach(leg=>{leg.visible=!peeking})
    arms.forEach(({arm})=>{arm.visible=!peeking})
  }, update(time: number, sit = false, wave = false, talk = false) {
    tail.rotation.y = .145*Math.sin(time*2.8)
    head.rotation.z = .035*Math.sin(time*1.95)
    jaw.rotation.x = talk ? .12+.09*Math.sin(time*13) : 0
    legs.forEach((leg, i) => { leg.rotation.x = sit ? -1.43 + i*.13 : 0 })
    arms.forEach(({arm, lower}, i) => {
      arm.rotation.x = wave && i === 1 ? -1.58 : sit ? -.62 : -.08
      arm.rotation.z = wave && i === 1 ? -.73 + .24*Math.sin(time*7) : 0
      lower.rotation.x = wave && i === 1 ? -1.16 : sit ? -.48 : 0
    })
  }}
}

export function gangle(parent: T.Object3D) {
  const root = group(parent)
  const staticParts = group(root)
  for (let i = 0; i < 10; i++) {
    const angle = i*.46
    mesh(staticParts, 'round', '#bb4162', [Math.sin(angle)*.24, .26+i*.083, 0], [.27, .10, .24], [0, angle, Math.sin(angle)*.51])
  }
  stick(staticParts, '#d85370', [-.13, .75, .02], [-.40, .48, .26], .047)
  stick(staticParts, '#d85370', [.11, .71, .02], [.39, .56, .27], .052)
  stick(staticParts, '#d85370', [-.40, .48, .26], [-.24, .55, .53], .038)
  stick(staticParts, '#d85370', [.39, .56, .27], [.31, .62, .53], .038)
  bake(staticParts)
  const face = group(root, 0, 1.13, .12)
  mesh(face, 'ball', '#fff4df', [0, 0, 0], [.295, .355, .111])
  for (const s of [-1, 1]) {
    mesh(face, 'ball', '#57384b', [s*.111, .075, .101], [.045, .085, .025], [0, 0, s*-.24])
    mesh(face, 'ball', '#ffbdc3', [s*.15, -.067, .096], [.071, .037, .014])
  }
  mesh(face, 'ball', '#713952', [0, -.13, .096], [.101, .046, .021])
  mesh(face, 'ball', '#fff4df', [0, -.104, .119], [.081, .022, .013])
  bake(face)
  return { root, face }
}

function doll(parent: T.Object3D, princess: boolean) {
  const root = group(parent)
  const trunk = group(root)
  const main = princess ? '#f78ba7' : '#9870bd', edge = princess ? '#fff0ba' : '#c6a0d4'
  const skin = princess ? '#f5bead' : '#f3c9ae'
  mesh(trunk, 'cone', main, [0, .52, 0], [.53, .95, .42])
  mesh(trunk, 'tube', edge, [0, .107, 0], [.51, .095, .42])
  mesh(trunk, 'ball', main, [0, .96, 0], [.305, .35, .227])
  mesh(trunk, 'round', edge, [0, 1.02, .221], [.32, .24, .07])
  mesh(trunk, 'tube', skin, [0, 1.23, 0], [.099, .21, .10])
  for (const s of [-1, 1]) {
    mesh(trunk, 'ball', '#9f5969', [s*.18, .066, .17], [.14, .077, .196])
    mesh(trunk, 'ball', edge, [s*.288, 1.03, 0], [.16, .189, .16])
  }
  for (let i = 0; i < 5; i++) mesh(trunk, 'ball', princess ? '#f66b8b' : '#eec2d1', [Math.sin((i-2)*.42)*.40, .27 + i%2*.12, .30], [.066, .082, .057])
  bake(trunk)
  const head = group(root, 0, 1.46, .018)
  const hc = princess ? '#f0a84c' : '#b84a5b'
  mesh(head, 'ball', hc, [0, .046, -.087], [.359, .402, .278])
  mesh(head, 'ball', skin, [0, 0, .053], [.312, .309, .245])
  for (const s of [-1, 1]) {
    mesh(head, 'ball', '#ff8f9d', [s*.206, -.066, .228], [.087, .056, .023])
    mesh(head, 'ball', '#684055', [s*.12, .033, .277], [princess ? .046 : .064, .071, .033])
    mesh(head, 'ball', '#fff3db', [s*.125-.014, .055, .307], [.018, .026, .014])
    for (let i = 0; i < 4; i++) mesh(head, 'ball', hc, [s*(.24+i*.024), .205-i*.107, -.015], [.12, .157, .157], [0, 0, s*.33])
  }
  mesh(head, 'ball', '#aa4e66', [0, -.117, .279], [.077, .032, .017])
  mesh(head, 'ball', hc, [-.024, .235, .154], [.28, .112, .138], [0, 0, -.25])
  if (princess) {
    mesh(head, 'tube', '#ffd270', [0, .37, -.018], [.205, .12, .196])
    for (let i = -1; i < 2; i++) {
      mesh(head, 'cone', '#ffd270', [i*.134, .45, .055], [.088, .18+(.07*(1-Math.abs(i))), .085])
      mesh(head, 'ball', '#ed668e', [i*.134, .486+(.074*(1-Math.abs(i))), .09], [.046, .043, .033])
    }
  } else {
    mesh(head, 'ball', '#71518c', [-.277, .27, .019], [.145, .075, .061], [0, 0, -.42])
  }
  bake(head)
  const arm = group(root, .30, 1.02, .029)
  stick(arm, skin, [0, 0, 0], [.23, -.25, .15], .064)
  mesh(arm, 'ball', edge, [.242, -.242, .163], [.094, .071, .073])
  bake(arm)
  const reply = princess ? undefined : horn(root, .42, .91, .25, .56, true)
  if (reply) reply.g.rotation.set(.28, 0, -.78)
  return { root, head, arm, reply }
}

export const ragatha = (parent: T.Object3D) => doll(parent, false)
export const princess = (parent: T.Object3D) => doll(parent, true)

export function stretchArm(parent: T.Object3D) {
  const g = group(parent)
  const geometry=new T.CylinderGeometry(1,1,1,12,1)
  const sleeves=[new T.InstancedMesh(geometry,material('#fff0bb'),8),new T.InstancedMesh(geometry,material('#ef4b6b'),7)]
  sleeves.forEach(sleeve=>{sleeve.frustumCulled=false;g.add(sleeve)})
  const sleevePose=new T.Object3D()
  const palm = group(g)
  mesh(palm, 'ball', '#e95273', [0,0,0], [.18,.11,.11])
  for (let i = 0; i < 3; i++) mesh(palm, 'ball', '#f26983', [.12,(i-1)*.077,.084], [.126,.039,.053])
  bake(palm)
  g.visible = false
  return { g, update(start: T.Vector3, end: T.Vector3, t: number) {
    if (!g.visible) return
    const curve = new T.QuadraticBezierCurve3(start, start.clone().lerp(end, .5).add(v(0,.61*Math.sin(t),.36)), end)
    for(let i=0;i<15;i++){
      const a=curve.getPoint(i/15),b=curve.getPoint((i+1)/15)
      sleevePose.position.copy(a).lerp(b,.5)
      sleevePose.scale.set(.081,a.distanceTo(b)+.031,.085)
      sleevePose.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize())
      sleevePose.updateMatrix()
      sleeves[i%2].setMatrixAt(Math.floor(i/2),sleevePose.matrix)
    }
    sleeves.forEach(sleeve=>{sleeve.instanceMatrix.needsUpdate=true})
    palm.position.copy(end)
    palm.rotation.z = .4*Math.sin(t)
  }}
}
