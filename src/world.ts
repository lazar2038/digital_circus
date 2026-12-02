import * as T from 'three'
import { bake, candy, candyCastle, cube, drop, group, lollipop, mesh, shadow, stick, stripedPost, tuft, v, village, waffle } from './geometry'

function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function sky(parent: T.Object3D) {
  const uniforms = {
    high: { value: new T.Color('#a171b3') },
    middle: { value: new T.Color('#f7a99b') },
    low: { value: new T.Color('#ffdbab') },
    sun: { value: new T.Color('#ffefc3') },
    cool: {value: 0},
  }
  const shader = new T.ShaderMaterial({
    uniforms, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 high; uniform vec3 middle; uniform vec3 low; uniform vec3 sun; uniform float cool;
      void main(){ vec3 n=normalize(p); float y=n.y; vec3 c=mix(low,middle,smoothstep(-.17,.27,y));
      c=mix(c,high,smoothstep(.08,.81,y)); float d=length(n-normalize(vec3(-.65,.39,-.72)));
      c+=sun*(.31*exp(-d*d*14.)+.62*smoothstep(.102,.084,d))*(1.-cool);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const m = new T.Mesh(new T.SphereGeometry(125, 32, 16), shader)
  m.frustumCulled = false
  m.renderOrder = -50
  parent.add(m)
  return { m, set(isCool: boolean) {
    uniforms.high.value.set(isCool ? '#283358' : '#9f7eb4')
    uniforms.middle.value.set(isCool ? '#527a94' : '#f8a999')
    uniforms.low.value.set(isCool ? '#72a6ab' : '#ffcf9c')
    uniforms.cool.value = isCool ? 1 : 0
  }}
}

function verge(parent: T.Object3D, z: number, seed: number, side: number, low: boolean) {
  const rand = random(seed)
  const g = group(parent, 0, 0, z)
  for (let i = 0; i < (low?5:8); i++) {
    const x = side*(6.3 + rand()*14)
    const q = (rand()-.5)*17
    mesh(g, 'low', i%2 ? '#e49a86' : '#efac8d', [x, -.22, q], [1.1+rand()*1.6, .60+rand()*.52, 1.13+rand()*1.73], [0,rand()*2,0])
    if (i < (low?3:4)) lollipop(g, x, q, 1.45+rand()*2.3, candy[i%5], !low&&(i===0 || i===3))
    else if (i < 7) tuft(g, x, .17, q, rand()*.57+.36, '#f6baa5', i%3)
  }
  for (let i = 0; i < 3; i++) stripedPost(g, side*4.72, 0, 5-i*5, .66, .13)
  for (let i = 0; i < (low?4:7); i++) {
    const x = side*(17+rand()*19)
    const h = 1.3+rand()*4.5
    const r = 1.8+rand()*3.3
    const q = (rand()-.5)*22
    for (let j = 0; j < 3; j++) mesh(g, 'low', ['#b75f82','#cb7a87','#e3988b'][j], [x, h*(j/3+.10)-.2, q], [r*(1-j*.11), h*.34, r*.72*(1-j*.14)], [0,.18*i,0])
  }
  bake(g)
  return g
}

export function outdoors(parent: T.Object3D, low: boolean) {
  const root = group(parent)
  mesh(root, 'box', '#dc917f', [0,-.42,-24], [140,.79,180])
  const land = group(root)
  const rand = random(11)
  for (const s of [-1,1]) for (let i = 0; i < 11; i++) {
    const x = s*(8.6+i*2.5+rand()*4.2)
    const z = -28-i*.92+rand()*10
    const h = 2+rand()*6
    const r = 2+rand()*4.2
    for (let a = 0; a < 4; a++) mesh(land, 'low', ['#b56382','#cd778a','#e58a87','#ea9b91'][a], [x,h*(a/4+.11)-.23,z], [r*(1-.09*a),h*.27,r*.72*(1-.075*a)], [0,.19*i,0])
  }
  for (let i = 0; i < 11; i++) {
    const x = -34 + i*7.3 + rand()*7
    const z = -30-rand()*42
    const h = 9.5+rand()*9
    tuft(land, x,h,z,1.6+rand()*2.8,'#fdd6be',i%3)
  }
  bake(land)
  const staticRoad = group(root)
  mesh(staticRoad, 'box', '#bd715f', [0,-.014,-5], [8.8,.06,55])
  mesh(staticRoad, 'box', '#f4bf81', [0,.018,-5], [8.04,.025,56])
  for (let i = 0; i < 17; i++) {
    mesh(staticRoad, 'box', '#ffe3a7', [0,.036,15-i*2.7], [.11,.012,1.4])
    for (const s of [-1,1]) mesh(staticRoad, 'box', '#fbe1ac', [s*3.83,.038,15-i*2.7], [.185,.012,2.56])
  }
  bake(staticRoad)
  const castle = candyCastle(root,-2.2,-5.5,1.02)
  const sides = group(root)
  const river = group(sides)
  mesh(river, 'ball', '#d77856', [-8.5,-.065,1.1], [4.2,.061,14.2])
  mesh(river, 'ball', '#eab25c', [-8.5,-.026,1.1], [3.9,.029,13.9])
  for (let i=0; i<18; i++) {
    const x = -8.5+(rand()-.5)*5
    const z = -8+i*.92
    mesh(river,'ball',i%2?'#fdd888':'#fbc871',[x,.007,z],[.12+rand()*.20,.005,.26+rand()*.28],[0,.09,0])
  }
  const scenery = group(sides)
  for (const [i, x, z, h] of [[0,-5,6,4.5],[1,-11,-2,6],[2,5,-4,4.6],[3,7.9,3,5.2],[4,9,-8,3],[5,-7,-15,4],[6,12,-2,3.3],[7,-10,7,3.1]]) {
    lollipop(scenery,x,z,h,candy[i%5])
    tuft(scenery,x,.23,z,.8,'#fbb4b6',i%3)
  }
  for (let i=0;i<8;i++) for(const s of [-1,1]) stripedPost(scenery,s*4.24,0,7-i*2.35,.71,.117)
  for (let i=0;i<15;i++) {
    const x=(i%2?-1:1)*(5.2+rand()*10), z=9-rand()*27
    mesh(scenery,'ball',i%3?'#ffca97':'#f8add0',[x,.07,z],[.17+rand()*.34,.12+rand()*.18,.21+rand()*.36])
  }
  bake(scenery)
  bake(river)
  const moving = group(root)
  const chunks = Array.from({length:4},(_,i) => {
    const g = group(moving,0,0,-i*18)
    const track = group(g)
    mesh(track,'box','#a57069',[0,-.012,-8.98],[9.69,.08,18])
    mesh(track,'box','#eead76',[0,.036,-8.99],[9.04,.029,18])
    for(let k=0;k<6;k++){
      mesh(track,'box','#fff0b6',[0,.053,-k*3-1.1],[.156,.012,1.48])
      for (const s of [-1,1]) {
        mesh(track,'box','#fdd595',[s*4.19,.051,-k*3-1.5],[.16,.014,2.94])
        mesh(track,'box','#f9ca89',[s*3.98,.051,-k*3-1.4],[.045,.014,2.81])
      }
    }
    bake(track)
    verge(g,-8,23+i*5,1,low)
    verge(g,-8,8+i*4,-1,low)
    return g
  })
  const bridge = waffle(moving,0,.029,-14,9.2,9.6)
  for (const s of [-1,1]) for (let i=0;i<5;i++) stripedPost(bridge,s*4.40,.17,(i-2)*2.05,.66,.13,'#a85b80')
  bake(bridge)
  const bend = group(moving,0,.06,-4)
  for(let i=0;i<11;i++){
    const z=-i*.65,h=i*i*.022
    mesh(bend,'box',i%2?'#f8c184':'#f4ba7d',[0,h,z],[8.5,.25,.80],[-.29*i/10,0,0])
    mesh(bend,'box','#ffe6a6',[0,h+.135,z],[.13,.012,.69],[-.29*i/10,0,0])
  }
  bake(bend)
  const delivery = group(root)
  const homes = village(delivery,6.9,-4.7,1.38)
  const portal = group(delivery,0,0,-5.1)
  mesh(portal,'ring','#c2548b',[0,1.64,0],[1.37,1.62,1.30])
  mesh(portal,'ring','#f5a881',[0,1.64,.092],[1.47,1.70,1.37])
  mesh(portal,'ball','#6b538e',[0,1.64,-.084],[1.26,1.56,.15])
  mesh(portal,'ball','#b588c2',[0,1.64,.054],[1.13,1.43,.064])
  mesh(portal,'ball','#d0a5d6',[.12,1.66,.097],[.89,1.25,.036])
  for(let i=0;i<11;i++){
    const a=i*2.4
    mesh(portal,'diamond','#ffe5af',[Math.sin(a)*(.22+i*.051),1.62+Math.cos(a)*(.22+i*.064),.14],[.044,.059,.021],[0,0,a])
  }
  bake(portal)
  return {root,land,staticRoad,castle,sides,moving,chunks,bridge,bend,delivery,homes,portal}
}

export function backstage(parent:T.Object3D) {
  const root=group(parent)
  const architecture=group(root)
  mesh(architecture,'box','#507c86',[0,-.27,-10],[60,.49,75])
  for(const [x,z,w,d] of [[-11.0,-9,18,44],[11.0,-9,18,44],[0,-15.3,4.01,21.40],[0,9.7,4.01,13.0]]){
    mesh(architecture,'box','#567589',[x,5.77,z],[w,.28,d])
    mesh(architecture,'box','#6f93a1',[x,5.55,z],[w,.18,d])
  }
  const paper=group(root,0,5.52,-4.60)
  mesh(paper,'box','#7896a3',[0,0,3.90],[4.02,.14,7.80])
  mesh(paper,'box','#a5a8a7',[0,-.074,3.88],[3.95,.018,.045])
  bake(paper)
  for(let i=0;i<10;i++){
    const z=4-i*3.6
    if(z>-4.63&&z<3.22){
      for(const s of [-1,1])mesh(architecture,'box','#8a716f',[s*9.79,5.37,z],[15.48,.26,.20])
    }else mesh(architecture,'box','#8a716f',[0,5.37,z],[35,.26,.20])
    for(const s of [-1,1]){
      mesh(architecture,'box','#ad8980',[s*3.36,5.17,z],[.19,.22,.19])
      mesh(architecture,'box','#658193',[s*7.35,.024,z],[.047,.029,3.49])
    }
  }
  for(let i=0;i<6;i++) for(const s of [-1,1]){
    const x=s*(5.1+i%2*.98),z=3.3-i*3.7
    stick(architecture,'#a78172',[x,.0,z],[x,5.47,z],.13,'box')
    stick(architecture,'#d0a084',[x,.0,z-.76],[x,4.75,z+.57],.115,'box')
    mesh(architecture,'box','#745d66',[x,.16,z],[.44,.29,.53])
    mesh(architecture,'box','#886969',[x,4.81,z],[.39,.30,.53])
  }
  for(let i=0;i<8;i++){
    const x=(i%2?-1:1)*(4.6+(i%3)*1.14),z=-3-(i*1.49)
    mesh(architecture,'round','#987b78',[x,.32,z],[.78,.66,.80],[0,.28*i,0])
    mesh(architecture,'box','#cb9e7e',[x,.61,z],[.82,.10,.85],[0,.28*i,0])
    mesh(architecture,'box','#cfab91',[x,.35,z+.40],[.61,.069,.06],[0,.28*i,.74])
  }
  bake(architecture)
  const scenery=group(root)
  const castle = candyCastle(scenery,-4.9,-7.6,.61)
  castle.g.position.y=.61
  castle.g.rotation.y=.29
  const props=group(scenery)
  for(let i=0;i<4;i++){
    const x=-7.1+i*1.36
    stick(props,'#ab897d',[x,.02,-6.85],[x,.95,-6.39],.09,'box')
    stick(props,'#bb9381',[x-.24,.02,-8.32],[x,.77,-7.99],.09,'box')
  }
  bake(props)
  const cloud=group(root,-2.9,4.3,-2.9)
  const cloudBody=group(cloud,0,-.52,0)
  const points=[[-1.1,0],[-.70,.2],[-.24,.46],[.25,.24],[.67,.38],[1.03,.02]]
  for(const [x,y] of points)mesh(cloudBody,'ball','#e2cabc',[x,y,0],[.48,.44,.11])
  const trace=new T.CatmullRomCurve3([v(-1.45,-.08,.13),v(-.99,-.29,.13),v(-.43,-.24,.13),v(.10,-.29,.13),v(.57,-.23,.13),v(1.18,-.19,.13),v(1.44,.02,.13),v(1.18,.21,.13),v(.84,.57,.13),v(.48,.51,.13),v(.11,.40,.13),v(-.20,.72,.13),v(-.61,.50,.13),v(-.98,.30,.13),v(-1.42,.11,.13)])
  const line=new T.Mesh(new T.TubeGeometry(trace,44,.024,5,true),new T.MeshStandardMaterial({ color:'#8e7e85' }))
  cloudBody.add(line)
  stick(cloud,'#d3b69c',[-.72,1.2,0],[-.72,-.37,0],.016,'low')
  stick(cloud,'#d3b69c',[.72,1.2,0],[.72,-.37,0],.016,'low')
  bake(cloud)
  const wheels=group(root)
  for(const x of [-2.05,2.05]){
    const w=group(wheels,x,5.29,-3)
    mesh(w,'tube','#474364',[0,0,0],[.47,.29,.47],[0,0,Math.PI/2])
    mesh(w,'tube','#71617e',[.155,0,0],[.27,.05,.27],[0,0,Math.PI/2])
    for(let i=0;i<7;i++)mesh(w,'ball','#b09999',[.188,.18*Math.sin(i*.898),.18*Math.cos(i*.898)],[.036,.036,.036])
    bake(w)
  }
  const puzzle=group(root)
  const board=waffle(puzzle,2.48,.44,-.18,1.65,1.28)
  board.rotation.z=.085
  bake(board)
  shadow(puzzle,2.55,-.18,2.12,1.75)
  const mirror=group(puzzle,-2.70,.83,1.04)
  const mirrorBack=group(mirror)
  mesh(mirrorBack,'round','#d89c68',[0,.02,-.05],[1.12,1.34,.13])
  mesh(mirrorBack,'round','#9dd2dd',[0,.05,.034],[.93,1.13,.055])
  mesh(mirrorBack,'round','#c1e5df',[-.20,.06,.071],[.11,.99,.016],[0,0,-.31])
  mesh(mirrorBack,'round','#e7f8e8',[-.054,.137,.07],[.061,.81,.016],[0,0,-.31])
  mesh(mirrorBack,'tube','#947574',[0,-.77,0],[.48,.14,.35])
  bake(mirrorBack)
  const reflected=cube(mirror,.19,-.34,.08,'#78d6ca',.28)
  reflected.rotation.set(.16,-.11,.18)
  const sockets=[-1,0,1].map((_,i)=>{
    const g=group(puzzle,0,.12,2.19)
    g.position.x=(i-1)*.64
    mesh(g,'round','#967eb3',[0,0,0],[.54,.14,.55])
    mesh(g,'round','#e9c3d4',[0,.08,0],[.43,.043,.46])
    bake(g)
    return g
  })
  const shadows=[shadow(root,0,0,1.18,1.36,5.446),shadow(root,0,0,1.18,1.36,5.446)]
  shadows.forEach(shadow=>{shadow.rotation.x=Math.PI/2})
  return {root,architecture,cloud,wheels,board,mirror,reflected,puzzle,sockets,paper,shadows,supports:props}
}

export function trail(parent:T.Object3D,x:number,z:number) {
  const g=group(parent,x,0,z)
  for(let i=0;i<6;i++){
    mesh(g,'ball','#bc8464',[Math.sin(i*1.77)*.18,.065,-i*.55],[.23,.03,.27],[0,0,0])
    const d=drop(g,Math.sin(i*1.77)*.17,.133,-i*.55,.20+.045*Math.sin(i*2))
    d.rotation.x=Math.PI/2.9
  }
  bake(g)
  return g
}
