import * as T from 'three'
import { gangle, gummigoo, pomni, princess, ragatha, stretchArm, type PomniPose } from './characters'
import { bake, cube, drop, group, horn, mesh, stick, travelHat, shadow, truck, tuft, v, village } from './geometry'
import { backstage, outdoors, sky, trail } from './world'
import { type Beat, story } from './story'
import { Props } from './interaction'

export type PlayState = {
  beat: Beat, elapsed: number, time: number, last: string, since: number, path: 'hills'|'cotton',
  placed: number, held: number, help: string, menu: boolean, hint: boolean, immersive: boolean
}

const pi = Math.PI
const p = (x: number,y: number,z: number) => v(x,y,z)
const after = (value: number, a: number, b: number) => T.MathUtils.smoothstep(value,a,b)
const point = (obj:T.Object3D,x=0,y=0,z=0) => obj.localToWorld(v(x,y,z))

function placard(parent:T.Object3D, x:number, y:number, z:number, home:boolean){
  const g=group(parent,x,y,z)
  mesh(g,'round','#975d6b',[0,0,0],[.75,.70,.15])
  mesh(g,'round',home?'#80b99e':'#f4d49c',[0,0,.089],[.63,.574,.061])
  if (home) {
    for(const [jx,jy] of [[-.14,-.08],[.11,.025]]){
      mesh(g,'box','#fff0bf',[jx,jy,.129],[.185,.16,.036])
      mesh(g,'cone','#cf6d69',[jx,jy+.12,.125],[.134,.133,.073],[0,0,.08])
    }
  } else {
    mesh(g,'round','#cb6687',[0,-.07,.14],[.30,.245,.036])
    for(const j of [-1,0,1])mesh(g,'box','#cb6687',[j*.125,.092,.14],[.074,.143,.036])
    mesh(g,'round','#965478',[0,-.119,.163],[.095,.13,.014])
  }
  bake(g)
  return g
}

export async function createStage(scene:T.Scene, low=false) {
  const timeSky = sky(scene)
  const light=new T.HemisphereLight('#fff0db','#a65c89',1.92)
  const sun=new T.DirectionalLight('#fff1bc',2.55)
  sun.position.set(-5,8,5.2)
  const rim=new T.DirectionalLight('#ffd0b3',1.48)
  rim.position.set(6,5,-7)
  scene.add(light,sun,rim)
  scene.fog = new T.FogExp2('#e7a38e',.027)
  const surface=outdoors(scene,low)
  const under=backstage(scene)
  const cast=group(scene)
  const cherry=truck(cast,'#c24473','#e8b478',true)
  const original=truck(cast,'#b35c7e','#e3a76e')
  const found=truck(cast,'#629b92','#e4b27b')
  const principal=p(0,0,0)
  const actor=await pomni()
  cast.add(actor.root)
  const ribbonG=ragatha(cast)
  const royal=princess(cast)
  const ribbon=ribbonG.reply!
  const driver=gangle(cast)
  const gummy=gummigoo(cast)
  const hat=travelHat(cast,0,0,0,.84)
  const arm=stretchArm(cast)
  const empty=group(cast,-2.55,0,.72)
  mesh(empty,'round','#bd6e79',[0,.17,0],[.92,.31,.79])
  mesh(empty,'tube','#f8c084',[0,.36,0],[.39,.22,.33])
  mesh(empty,'tube','#fff2c7',[0,.50,0],[.48,.12,.44])
  mesh(empty,'ball','#c58371',[0,.57,0],[.24,.035,.22])
  const medallion=drop(empty,0,.34,.398,.16)
  medallion.rotation.y=-.08
  bake(empty)
  const routes=group(cast)
  const amber=trail(routes,2.33,-1.5)
  const dry=group(routes,-2.57,.07,-1.7)
  for(let i=0;i<8;i++)for(const s of [-1,1])mesh(dry,'box','#bf876e',[s*.18,0,-i*.36],[.075,.02,.25],[0,.11*i,0])
  bake(dry)
  const bumps=group(routes)
  const wisps=group(routes)
  for(let i=0;i<7;i++){
    mesh(bumps,'round',i%2?'#ffd6cd':'#f5c4c2',[-2.30+Math.sin(i)*.34,.13,-1.4-i*1.21],[1.43,.36,.68],[0,i*.33,0])
    tuft(wisps,2.13+(i%2)*.57,.53,-1.14-i*1.30,i%2?.89:.68,'#fff2e2',i%3)
  }
  bake(bumps); bake(wisps)
  const rail=group(original.suspension,1.39,1.70,.39)
  stick(rail,'#ffe7a6',[0,0,-.23],[0,0,.30],.048,'low')
  for(const z of [-.22,.29])stick(rail,'#ddb17c',[-.27,0,z],[0,0,z],.048,'low')
  bake(rail)
  const ceilingHorn=horn(under.root,-.87,4.40,-.45,.67,true)
  stick(ceilingHorn.g,'#ccb197',[0,.64,.02],[0,1.73,.02],.023,'low')
  ceilingHorn.g.rotation.z=.63
  const cubes=[cube(cast,0,0,0,'#f4a95f'),cube(cast,0,0,0,'#63c7bb'),cube(cast,0,0,0,'#ed8ba9')]
  const littleVillage=village(cast,0,0,.35)
  const castleSign=placard(cast,0,0,0,false),homeSign=placard(cast,0,0,0,true)
  const farewell=horn(cast,0,0,0,.83,true)
  farewell.g.rotation.z=-.35
  const seatCrate=group(under.root,-.59,0,1.28)
  mesh(seatCrate,'round','#8d6b63',[0,.185,0],[.64,.37,.61])
  mesh(seatCrate,'round','#bd9579',[0,.38,0],[.67,.10,.63])
  for(const side of [-1,1])mesh(seatCrate,'box','#d2aa88',[side*.22,.20,.304],[.077,.35,.035])
  bake(seatCrate)
  const groundShadows=[shadow(cast,0,0,1.15,1.02),shadow(cast,0,0,1.85,1.63),shadow(cast,0,0,1.40,1.04)]
  const flourish=drop(cast,0,0,0,.49)
  const confetti=group(cast)
  const chips=Array.from({length:30},(_,i)=>mesh(confetti,'box', ['#ffd39a','#ea7a9a','#a9d7c8','#ead5aa'][i%4],[0,0,0],[.074,.033,.095]))
  let progress=0
  let wheelsPhase=0
  let reveal=0
  let activeStep: Beat = 'pedestal'
  const cameraAt=p(7,4.5,9)
  const cameraLook=p(0,1.38,0)
  const spots=new Map<string,T.Vector3>()
  const props=new Props(scene,{
    pedestal:[empty,'#ffc470','candy',0.44],
    lookout:[original.body,'#ec9f65','engine',1.1],
    door:[cherry.door,'#ff7398','metal',0.44],
    horn:[cherry.horn.bulb,'#ff386e','rubber',0.23],
    ribbon:[ribbon.ribbon!,'#fd7f94','fabric',0.28],
    go:[cherry.steering,'#c797d1','engine',.38],
    survey:[amber,'#ffbc41','syrup',0.66],
    dry:[dry,'#dfaa76','sand',0.58],
    trail:[amber,'#ffbe46','syrup',0.58],
    bend:[amber,'#ffbc52','syrup',0.6],
    hills:[bumps,'#ffaac6','squish',0.74],
    cotton:[wisps,'#fff0bd','cotton',0.74],
    bump:[bumps,'#ffc1d5','squish',0.73],
    wiper:[cherry.wiper,'#a5e4f9','rubber',0.36],
    syrupAgain:[amber,'#ffbc41','syrup',0.64],
    bridge:[surface.bridge,'#ffc577','waffle',1.1],
    tankMark:[original.body,'#ffd376','metal',0.65],
    hat:[hat,'#f7ae67','fabric',0.53],
    rail:[rail,'#ffe3a0','metal',0.36],
    catch:[gummy.root,'#d5e683','squish',0.49],
    cloud:[under.cloud,'#eee0ca','paper',0.64],
    wheels:[under.wheels.children[0],'#c1a0d2','rubber',0.67],
    support:[under.supports,'#ffcb91','wood',0.72],
    tail:[gummy.tail,'#e4d15a','squish',0.46],
    returnHat:[hat,'#f5c58e','fabric',0.42],
    hand:[gummy.arms[1].lower,'#efdb75','squish',0.37],
    village:[littleVillage,'#ffd98d','wood',0.41],
    spare:[found.body,'#87dbbb','engine',0.75],
    testCube:[cubes[0],'#ffbe61','crystal',0.32],
    take1:[cubes[0],'#ffbe61','crystal',0.32],
    place1:[under.sockets[0],'#f6b3d8','wood',0.31],
    reflect:[under.mirror,'#9cf0ee','glass',0.46],
    mirror:[under.mirror,'#94edeb','glass',0.46],
    take2:[cubes[1],'#82ffe0','crystal',0.33],
    place2:[under.sockets[1],'#f6b3d8','wood',0.31],
    board:[under.board,'#fbc77b','waffle',0.63],
    take3:[cubes[2],'#ff9da9','crystal',0.33],
    place3:[under.sockets[2],'#f6b3d8','wood',0.31],
    suspension:[found.headlights[1],'#ffdb73','glass',0.38],
    answer:[found.horn.bulb,'#ff3968','rubber',0.24],
    tap1:[original.handle,'#ff6d8e','metal',0.31],
    tap2:[found.handle,'#ff6d8e','metal',0.31],
    gateSign:[castleSign,'#ffd69a','wood',0.43],
    wrongCastle:[castleSign,'#ffd69a','wood',0.43],
    homeSign:[homeSign,'#84e1a9','wood',0.43],
    wrongHome:[homeSign,'#84e1a9','wood',0.43],
    mountCastle:[original.headlights[1],'#ffce79','wood',0.47],
    mountHome:[found.headlights[0],'#b5f5cd','wood',0.47],
    princess:[flourish,'#ffb744','syrup',0.38],
    pourCastle:[flourish,'#ffb744','syrup',0.38],
    home:[surface.homes,'#ffd18a','wood',1.12],
    waveVillage:[surface.homes,'#ffd18a','wood',1.12],
    lastHorn:[farewell.bulb,'#ff3e6d','rubber',0.28],
    goodbye:[farewell.ribbon!,'#f77c9a','fabric',0.4],
  },spots)
  let xrAnchor=p(0,1.7,4.4)
  let xrYaw=0
  let speed=0
  let placementRole='ground'
  let occupiedTruck:typeof cherry|undefined
  const axisY=v(0,1,0)
  const seatYaw=new T.Quaternion()
  function rideRotation(model:T.Object3D,car:typeof cherry,yaw:number){
    model.quaternion.copy(car.suspension.getWorldQuaternion(model.quaternion))
      .multiply(seatYaw.setFromAxisAngle(axisY,yaw-car.g.rotation.y))
  }
  const reset=()=>{progress=0;wheelsPhase=0;reveal=0}

  function update(s:PlayState,dt:number){
    const {beat,elapsed:e,time:t,last,since:a,path,placed,held,help,menu,hint,immersive}=s
    const chapter=story[beat].scene
    const ch=chapter===1
    const cool=chapter===2||chapter===3
    const puzzle=chapter===3
    const finale=chapter===4
    const gate=chapter===0
    const fadeRoad=beat==='yaw'||beat==='slide'
    const motionReady=e < (('wait' in story[beat] ? story[beat].wait as number : 0) ?? 0)
    speed=ch ? motionReady ? .91 : .27 : beat==='launch' ? .58 : 0
    if(s.menu) speed=0
    if (activeStep!==beat) { activeStep=beat; reveal=0 }
    reveal+=dt
    progress+=dt*speed*(immersive?3.0:8.0)
    wheelsPhase-=dt*speed*13
    timeSky.set(cool)
    ;(scene.fog as T.FogExp2).color.set(cool?'#638c9b':'#e5a18f')
    ;(scene.fog as T.FogExp2).density=cool?.047:.025
    light.color.set(cool?'#cdebf2':'#fff0db')
    sun.color.set(cool?'#d4f2ed':'#fff1cd')
    sun.intensity=cool?1.6:2.11
    rim.color.set(cool?'#f6aa82':'#ffd0b3')
    rim.intensity=cool?1.40:1.19
    surface.root.visible=!cool
    surface.sides.visible=!ch
    surface.staticRoad.visible=!ch
    surface.castle.g.visible=gate||finale
    const doorTurn=(menu?.15:gate&&beat==='pedestal'?after(e,0,2.5):1)*1.34
    surface.castle.doors[0].rotation.y=-doorTurn
    surface.castle.doors[1].rotation.y=doorTurn
    surface.moving.visible=ch
    surface.chunks.forEach((chunk,i)=>{
      chunk.position.z=8+((i*18-progress)%72+72)%72-54
    })
    surface.bridge.visible=beat==='bridge'
    surface.bridge.position.z=-10+Math.min(6,e*1.05)
    surface.bend.visible=fadeRoad
    surface.delivery.visible=finale
    surface.portal.visible=beat==='portal'||beat==='goodbye'
    surface.homes.visible=finale
    under.root.visible=cool
    under.puzzle.visible=puzzle
    under.cloud.rotation.z=(last==='cloud'?Math.sin(a*7)*Math.exp(-a*.68)*.27:0)+Math.sin(t*.88)*.026
    under.wheels.position.z=last==='cloud'||last==='wheels'? -5.5+((e*3.1)%11): -3.45
    under.wheels.children.forEach((wheel,i)=>{
      wheel.rotation.x=t*6.9
      under.shadows[i].position.x=wheel.position.x
      under.shadows[i].position.z=under.wheels.position.z+wheel.position.z
    })
    under.paper.rotation.x=beat==='launch'?-1.55*after(e,.59,1.65):0
    under.mirror.rotation.y=last==='mirror'||['take2','place2','board','take3','place3','signal','launch'].includes(beat)?-.76*after(a,0,.74):.18
    under.reflected.visible=['reflect','mirror'].includes(beat)
    under.board.rotation.z=beat==='take3'? .95*after(e,0,.53):['place3','signal','launch'].includes(beat)?.95:.085
    ceilingHorn.g.visible=beat==='signal'||beat==='launch'

    const both=ch&&(beat==='beside'||beat==='rail'||fadeRoad||beat==='tankMark')
    const cab=gate||ch
    const closeCab=gate&&['horn','ribbon','go'].includes(beat)
    const portal=beat==='portal'||beat==='goodbye'
    const boarded=ch||closeCab||puzzle&&['signal','launch'].includes(beat)
    const oVisible=(gate&&['pedestal','lookout','door'].includes(beat))||both||cool&&!puzzle||finale&&!portal
    cherry.g.visible=cab&&!fadeRoad||fadeRoad&&a<1.5
    original.g.visible=oVisible
    found.g.visible=puzzle||beat==='spare'||finale&&!portal
    cherry.g.position.set(gate?1.05:both?1.82:-.78,0,gate?.18:1.2)
    original.g.position.set(gate?(beat==='lookout'?-7.75:-3.0):both?-1.99:cool?-.91:-2.47,0,gate?-5.6-Math.min(e,3.6)*.97:both?.45:cool?-2.4:-.43)
    found.g.position.set(finale?2.66:beat==='spare'?3.17:0,0,finale?-.30:beat==='spare'?-1.72:-.26)
    original.g.rotation.set(0,gate?pi:cool?-.40:finale?-.21:both?.032:0,0)
    found.g.rotation.set(0,finale?.35:0,0)
    cherry.g.rotation.set(0,gate?.33:both?-.04:.08,0)
    if(fadeRoad){
      original.g.position.y=beat==='slide'?-.09*after(e,.3,4.65):0
      if(beat==='slide')original.g.position.z -= 1.55*after(e,.4,4.5)
      original.g.rotation.x=beat==='slide'?.085*after(e,.15,4.6):0
    }
    if(beat==='launch'){
      found.g.position.y=6.8*after(e,.8,3.8)
      found.g.rotation.x=-.25*after(e,.8,3.8)
      found.shade.visible=false
    } else found.shade.visible=true
    if(['princess','pourCastle','home','waveVillage'].includes(beat)){
      const delivered=beat==='pourCastle'||beat==='home'||beat==='waveVillage'
      const visitingHome=beat==='home'||beat==='waveVillage'
      const arrived=beat==='waveVillage'
      original.g.position.x -= 4*(delivered?1:after(e,2.7,6))
      original.g.position.z -= 7*(delivered?1:after(e,0,5.1))
      original.g.rotation.y = -.21-1.55*(delivered?1:after(e,.3,4))
      found.g.position.x += (visitingHome?4.7:1.2)*(arrived?1:after(e,.5,7))
      found.g.position.z -= (visitingHome?13:2.3)*(arrived?1:after(e,.6,7))
      found.g.rotation.y = .35+1.5*(arrived?1:after(e,.3,5))
    }
    const cabHorn=closeCab&&last==='horn'
    const bump=ch&&beat==='bump'?Math.abs(Math.sin(t*6.4))*.11:0
    cherry.door.rotation.y=beat==='horn'?-1.41*after(e,0,.40)*(1-after(e,1.34,1.95)):0
    cherry.wiper.rotation.z=last==='wiper'?Math.sin(Math.min(a,1.10)*5.7)*.98:0
    cherry.moustache.visible=beat==='wiper'||(last==='wiper'&&a<1.1)
    cherry.moustache.scale.setScalar(last==='wiper'?Math.max(.002,.57*(1-after(a,.1,1.04))):.57)
    for(const [i,car] of [cherry,original,found].entries()){
      const pop=i===0&&cabHorn?.125*Math.abs(Math.sin(a*20))*Math.exp(-a*2.8):0
      const underBob=i===2&&puzzle?(placed*.024)*Math.sin(t*(2.9+placed))+(last==='suspension'?.23*Math.abs(Math.sin(a*9))*Math.exp(-a*.8):0):0
      car.suspension.position.y=(ch ? .022*Math.sin(t*8.6+i)+bump*(i===0?1:.23):0)+pop+underBob
      car.suspension.rotation.z=(ch?.012*Math.cos(t*3.2+i):0)+underBob*.29
      car.headlights.forEach(lamp=>{lamp.position.y=1.06+pop*1.3+Math.abs(underBob)*.63})
      car.horn.bulb.scale.y=.273*(last==='horn'||last==='answer'?1-.27*Math.exp(-((a-.15)**2)*39):1)
      car.wheels.forEach(w=>w.rotation.x=wheelsPhase)
      car.handle.rotation.y=last==='tap'+i?1.55*after(a,0,.5):0
      const dripActive=finale && ((i===1&&last==='tap1')||(i===2&&last==='tap2'))&&a<1.9
      car.drips.visible=dripActive
      car.drips.position.y=-.22-((a*1.28)%1)*.65
    }
    routes.visible=ch
    amber.visible=['survey','fork','bend','syrupAgain'].includes(beat)
    amber.position.z=-.4+Math.min(2,e*.39)
    amber.position.x=beat==='syrupAgain'?-3.04:2.33
    dry.visible=beat==='fork'
    bumps.visible=beat==='route'||beat==='bump'
    bumps.position.z=beat==='bump'?Math.min(5,e*1.35):0
    wisps.visible=beat==='route'||beat==='wiper'
    wisps.position.z=beat==='wiper'?Math.min(6,e*1.38):0
    empty.visible=gate&&['pedestal','lookout','door'].includes(beat)
    royal.root.visible=empty.visible||['tap1','tap2','signCastle','mountCastle','signHome','mountHome','princess','pourCastle'].includes(beat)
    royal.root.position.set(gate?-3.6:-5.02,.025,gate?-.45:.80)
    royal.root.rotation.z=.012*Math.sin(t*2)
    royal.head.rotation.y=hint&&gate?.26:.14*Math.sin(t*.79)
    royal.arm.rotation.z=.85+.23*Math.sin(t*2.7)
    royal.arm.rotation.x=-.41
    const echo=beat==='ribbon'?e-.45:beat==='signal'?e-.82:beat==='goodbye'?e-.50:99
    const flick=(d:number)=>d>=0&&d<.34?Math.sin(d*37)*Math.exp(-d*3.5):0
    const response=flick(echo)+flick(echo-.37)
    if(farewell.ribbon)farewell.ribbon.rotation.z=response*.95
    ribbonG.root.visible=gate&&(beat!=='horn'||menu)
    ribbonG.root.position.set(gate&&beat==='ribbon'?-.88:-5.68,.025,gate&&beat==='ribbon'?.60:-3.85)
    ribbonG.root.scale.setScalar(gate&&beat==='ribbon'?1.00:.84)
    ribbonG.root.rotation.y=.34
    ribbonG.head.rotation.y=.13*Math.sin(t*2)
    ribbonG.arm.rotation.x=-response*.39-.53
    ribbon.g.rotation.z=-.78+response*.18
    if(ribbon.ribbon) ribbon.ribbon.rotation.z=.14*Math.sin(t*2.7)+response*.95
    if(ceilingHorn.ribbon) ceilingHorn.ribbon.rotation.z=response*.96
    const driverTruck=finale?original:cherry
    driver.root.visible=driverTruck.g.visible&&(cab||finale&&!portal)
    driver.root.position.copy(point(driverTruck.suspension,-.63,1.23,.72))
    rideRotation(driver.root,driverTruck,driverTruck.g.rotation.y)
    driver.root.scale.setScalar(.92)
    driver.face.rotation.y=.14*Math.sin(t*1.4)+(hint?.38:0)
    gummy.root.visible=both||cool||finale&&!portal
    let gumAt=p(2.26,.028,.02),gumFacing=-.33,gumSit=false
    let gumScale=1
    let gummyTruck:typeof cherry|undefined
    if(both){
      gumAt=point(original.suspension,-.58,1.21,.68)
      gumSit=true; gumScale=.70; gumFacing=original.g.rotation.y+.12;gummyTruck=original
    } else if (chapter===2){
      gumAt=['cloud','wheels','support','tail'].includes(beat)?point(original.suspension,1.60,0,-2.52):p(1.02,-.16,1.18)
      gumSit=true; gumFacing=-.33
    } else if(puzzle&&['signal','launch'].includes(beat)){
      gumAt=point(found.suspension,-.58,1.24,.66)
      gumSit=true; gumScale=.68;gumFacing=.11;gummyTruck=found
    } else if(puzzle&&['board','take3','place3'].includes(beat)){
      gumAt=p(2.88,.025,-1.11); gumFacing=-.45
    } else if(finale){
      gumAt=point(found.suspension,-.55,1.23,.66)
      gumScale=.72;gumSit=true;gumFacing=found.g.rotation.y-.22;gummyTruck=found
    }
    gummy.root.position.copy(gumAt)
    gummy.root.scale.setScalar(gumScale)
    if(gummyTruck)rideRotation(gummy.root,gummyTruck,gumFacing)
    else gummy.root.rotation.set(0,gumFacing,0)
    gummy.head.rotation.y=both?.42:hint?.32:-.09
    gummy.hat.visible=both?beat==='beside'&&e<2 : chapter===2?(['village','spare'].includes(beat)&&!(beat==='village'&&e<.9)):true
    gummy.update(t,gumSit,['board','take3','home','waveVillage','yaw','village','spare'].includes(beat),story[beat].who==='Гаммигу'&&e<3.6)
    const tailPeek=chapter===2&&!['help','village','spare'].includes(beat)
    gummy.tail.rotation.y= tailPeek ? -.18+.12*Math.sin(t*4):gummy.tail.rotation.y
    gummy.peek(tailPeek)

    let pose:PomniPose='stand'
    let pomAt=p(0,0,0)
    let face=.25
    let look=(hint?.32:.12)*Math.cos(t*1.4)
    let reachAt:T.Vector3|undefined
    let seatBlend:number|undefined
    let step=0
    placementRole='ground'
    occupiedTruck=undefined
    seatCrate.visible=false
    if(boarded){
      const car=puzzle?found:beat==='slide'?original:cherry
      occupiedTruck=car
      placementRole='seat'
      pomAt=point(car.suspension,.59,1.36,.73)
      pose='sit'
      face=car.g.rotation.y-.02
      if(beat==='horn'&&e<1.83){
        placementRole='boarding'
        const stepTo=after(e,.34,.86)
        const lift=after(e,.72,1.14)
        const enter=after(e,1.05,1.53)
        const settle=after(e,1.46,1.83)
        pomAt=point(car.suspension,2.22-.68*stepTo-.95*enter,.024+.63*stepTo+.88*lift-.174*settle,.73)
        seatBlend=after(e,.93,1.42)
        step=.76*Math.sin(pi*stepTo)+.43*Math.sin(pi*lift)
        face=car.g.rotation.y-.74*(1-settle)*after(e,.24,.78)
        look=-.47*(1-settle)
      }
      if(beat==='ribbon'&&a<1.85 || beat==='launch'&&a<1.40){
        reachAt=point(car.horn.bulb,.13,.15,0)
        pose='horn'
        look=.37
      }else if(beat==='signal')look=e<4?-.43:.56
      else if(both)look=-.51
      if(beat==='rail')pose='think'
    }else if(cool){
      const nearby=['cloud','wheels','support','tail'].includes(beat)
      const sit=chapter===2&&!nearby
      seatCrate.visible=sit
      pomAt=chapter===2 ? (sit?p(-.59,.285,1.30):p(-.74,.025,1.59)) : p(-2.05,.025,1.48)
      face=.28
      if(sit){pose='sit';placementRole='bench'}
      if(beat==='help')look=.34
      if(beat==='village'&&a<1.37){
        pose='reach'
        seatBlend=1
        reachAt=help==='hand'?p(-.03,.91,1.78):p(-.26,.95,1.83)
      }
      if(puzzle&&['reflect','mirror'].includes(beat)){face=-.27;look=-.64}
    }else if(portal){
      pomAt=p(.64,.025,.53);face=.26
      pose=beat==='goodbye'&&a>3.2?'smile':beat==='goodbye'&&a>.8?'wave':beat==='goodbye'?'horn':'stand'
      if(pose==='horn'){reachAt=point(farewell.bulb,.1,.12,0);look=.21;seatBlend=0}
    }else if(finale){
      pomAt=p(.07,.025,3.06);face=.10
      pose=beat==='home'||beat==='waveVillage'?'wave':'stand'
    }else if(gate){
      pomAt=point(cherry.suspension,2.22,.025,.73)
      face=beat==='door'?-.56:.11
      look=beat==='door'?-.28:hint?-.36:.12
    }
    actor.root.position.copy(pomAt)
    if(occupiedTruck)rideRotation(actor.root,occupiedTruck,face)
    else actor.root.rotation.set(0,face,0)
    actor.update(t,dt,pose,reachAt,look,bump*.38,seatBlend,step)
    const contacts=[actor.root,gummy.root,royal.root]
    groundShadows.forEach((shade,i)=>{
      shade.position.x=contacts[i].position.x
      shade.position.z=contacts[i].position.z
      shade.visible=contacts[i].visible&&contacts[i].position.y<.40
    })
    hat.visible=both&&['beside','rail','yaw'].includes(beat)||beat==='help'||beat==='village'&&e<.9||beat==='goodbye'
    hat.scale.setScalar(beat==='help'||beat==='village'?.63:.84)
    if(beat==='beside'){
      const travel=after(e,1.6,6.2)
      hat.position.copy(gumAt).add(p(1.10+travel*1.69,1.46+Math.sin(Math.min(e,6.2)*2.4)*.18,.71+travel*.55))
      hat.rotation.set(e*.85,e*1.1,e*.57)
      hat.visible=e>1.4
    } else if(beat==='rail'||beat==='yaw'){
      hat.position.copy(pomAt).add(p(.35,.36,.40))
      hat.rotation.set(.05,-.36,-.20)
      hat.visible=beat==='rail'||a<1.8
    } else if(beat==='help'||beat==='village'){
      hat.position.copy(pomAt).add(p(.38,.32,.52))
      if(beat==='village'){
        const give=after(e,help==='hand'?.36:.02,.89)
        hat.position.lerp(point(gummy.head,-.03,.59,-.02),give)
        hat.position.y+=.25*Math.sin(give*pi)
      }
      hat.rotation.set(-.10,-.05,-.19)
    } else if(beat==='goodbye'){
      hat.position.set(-3.1,2.0+Math.max(0, .61-Math.abs(e-1.4))*.77,-4.5)
      hat.rotation.set(.10,.35,-.16)
      hat.visible=e<3.45
    }
    arm.g.visible=beat==='yaw'&&a<2.38
    if(arm.g.visible){
      const start=pomAt.clone().add(p(-.22,.47,.14))
      const end=point(rail,0,0,.08)
      arm.update(start,start.clone().lerp(end,after(a,.05,1.01)),a*5)
    }

    cubes.forEach((item,i)=>{
      item.scale.setScalar(.48)
      item.visible=puzzle&&i<placed||puzzle&&held===i+1||puzzle&&(
        i===0&&['testCube','take1'].includes(beat)||i===1&&beat==='take2'||i===2&&beat==='take3')
      if(i<placed) item.position.copy(point(under.sockets[i],0,.30,0))
      else if(held===i+1) item.position.copy(pomAt).add(p(-.15,.72+i*.025,.67))
      else if(i===0) item.position.copy(point(found.suspension,.58,1.63,2.15)).add(p(0,.47*Math.abs(Math.sin(a*7))*Math.exp(-a*1.23),0))
      else if(i===1) item.position.set(-2.10,.37,1.34)
      else item.position.set(2.52,.27,.33)
      item.rotation.set(i<placed?0:t*.47,i<placed?0:t*.62,i<placed?0:Math.cos(t*3)*.086)
    })
    under.sockets.forEach((socket,i)=>{socket.visible=i<placed+1})
    littleVillage.visible=beat==='village'
    littleVillage.position.set(1.98,.34,1.22)
    castleSign.visible=finale&&!portal&&['signCastle','mountCastle','signHome','mountHome','princess','home'].includes(beat)
    homeSign.visible=castleSign.visible
    castleSign.position.copy(['signCastle','mountCastle'].includes(beat)?p(-.51,1.1,2.66):point(original.suspension,.75,1.50,2.61))
    homeSign.position.copy(['princess','home'].includes(beat)?point(found.suspension,-.78,1.51,2.59):p(.91,1.1,2.60))
    if(beat==='mountCastle')castleSign.position.add(p(.19,.28,.18))
    if(beat==='mountHome')homeSign.position.add(p(-.20,.27,.15))
    farewell.g.visible=portal
    farewell.g.position.copy(pomAt).add(p(.30,.68,.57))
    flourish.visible=beat==='princess'||beat==='pourCastle'
    flourish.position.set(-4.66,beat==='pourCastle'?.76+(.46*(1-(e*.65)%1)):1.10+Math.sin(t*2.1)*.12,1.45)
    flourish.rotation.y=t*.78
    confetti.visible=beat==='launch'||beat==='goodbye'||last.startsWith('place')&&a<.83
    if(confetti.visible){
      chips.forEach((chip,i)=>{
        const life=(e*.62+i*.133)%1
        chip.position.set(Math.sin(i*2.4)*(1+life*4.4),.6+(1-life)*4.7,-2+Math.cos(i*1.7)*2.4+Math.sin(life*3)*.4)
        chip.rotation.set(t*3+i,t*2,i+t*4)
      })
    }

    if(menu){cameraAt.set(5.5,3.05,9.2);cameraLook.set(-1.80,2.0,-.40);xrAnchor=p(0,1.8,4.4);xrYaw=0}
    else if(gate&&['pedestal','lookout'].includes(beat)){cameraAt.set(6.15,3.7,9.27);cameraLook.set(.06,1.64,-.70);xrAnchor=p(-1.32,1.65,2.95);xrYaw=0}
    else if(gate&&beat==='door'){cameraAt.set(5.75,2.91,7.45);cameraLook.set(2.12,1.40,.79);xrAnchor=p(3.04,1.77,3.50);xrYaw=-.02}
    else if(closeCab){
      const boarding=beat==='horn'?1-after(e,1.6,2.06):0
      cameraAt.set(beat==='ribbon'?2.9:3.2+1.75*boarding,2.73-.38*boarding,beat==='ribbon'?5.10:4.96+1.37*boarding)
      cameraLook.set(beat==='ribbon'?.44:1.70+.63*boarding,2.09-.70*boarding,1.04);const atDoor=beat==='horn'&&e<1.93
      xrAnchor=atDoor?p(3.04,1.77,3.50):p(1.73,2.37,2.85);xrYaw=atDoor?-.02:.08
    } else if(ch){
      cameraAt.set(both?-4.9:5.15,3.73,both?8.01:9.15)
      cameraLook.set(both?-.05:-.35,1.13,-.38);xrAnchor=p(.04,2.3,5.35);xrYaw=.08
    } else if(chapter===2){
      cameraAt.set(3.45,2.43,7.25)
      cameraLook.set(-.43,beat==='wheels'?2.21:1.84,-.95)
      if(['help','village','spare'].includes(beat)){ cameraAt.set(2.85,1.81,5.0);cameraLook.set(beat==='spare'?.92:.0,1.08,.23) }
      if(beat==='support'){cameraAt.set(1.7,2.65,5.10);cameraLook.set(-3.45,1.48,-4.55)}
      xrAnchor=p(0,1.56,2.85);xrYaw=0
    } else if(puzzle){
      cameraAt.set(3.88,3.19,7.41);cameraLook.set(-.54,1.46,.17)
      xrAnchor=p(.10,1.85,3.18);xrYaw=0
      if(['signal','launch'].includes(beat)){ cameraAt.set(2.8,2.62,5.33);cameraLook.set(.02,2.27,.59);xrAnchor=p(.60,2.50,2.93) }
    } else if(portal){
      cameraAt.set(2.57,1.95,5.15);cameraLook.set(.00,1.36,-.42);xrAnchor=p(.86,1.76,2.65);xrYaw=.09
      if(beat==='goodbye'&&e>1.8){cameraAt.lerp(p(1.81,1.63,3.15),after(e,1.8,4));cameraLook.lerp(p(.49,1.37,.73),after(e,1.8,4))}
    } else{
      cameraAt.set(6.55,4.70,10.74);cameraLook.set(-.05,1.18,-.36);xrAnchor=p(.24,1.85,4.56);xrYaw=0
    }
    principal.copy(cameraLook)
    scene.updateMatrixWorld(true)
    const place=(id:string,...a:Parameters<typeof p>)=>spots.set(id,p(...a))
    spots.clear()
    for(const [id,obj,offset] of [
      ['pedestal',empty,[0,.62,.15]],['door',cherry.door,[.18,.45,-.53]],['horn',cherry.horn.bulb,[0,0,0]],['ribbon',ribbon.g,[0,.13,.18]],['go',cherry.steering,[0,.04,.11]],
      ['survey',amber,[0,.26,1.8]],['dry',dry,[0,.21,.20]],['trail',amber,[0,.20,.36]],['bend',amber,[-.14,.24,1.14]],
      ['bump',bumps,[-2.25,.40,-.7]],['wiper',cherry.wiper,[.2,.0,.11]],['bridge',surface.bridge,[0,.32,3.89]],['hat',hat,[0,.19,.15]],['rail',rail,[.08,0,.16]],['catch',gummy.root,[.50,.82,.34]],
      ['cloud',under.cloud,[.45,-.48,.13]],['wheels',under.wheels.children[0],[0,-.18,.36]],['tail',gummy.tail,[.80,-.14,-1.00]],['returnHat',hat,[-.16,.06,.28]],['hand',gummy.root,[.14,.87,.64]],['village',littleVillage,[0,.54,.38]],['spare',found.g,[.38,1.49,2.63]],
      ['testCube',cubes[0],[0,.11,.24]],['take1',cubes[0],[0,.03,.24]],['reflect',under.mirror,[0,.12,.24]],['mirror',under.mirror,[.41,.13,.15]],['take2',cubes[1],[0,.09,.26]],['board',under.board,[.12,.05,.43]],['take3',cubes[2],[0,.06,.29]],['answer',found.horn.bulb,[0,0,0]],
      ['tap1',original.tap,[.28,.20,.23]],['tap2',found.tap,[.29,.18,.2]],['gateSign',castleSign,[0,.06,.15]],['wrongCastle',castleSign,[0,.06,.15]],['homeSign',homeSign,[0,.06,.15]],['wrongHome',homeSign,[0,.06,.15]],['mountCastle',original.g,[.68,1.5,2.69]],['mountHome',found.g,[-.72,1.5,2.68]],['princess',flourish,[.12,.21,.29]],['home',surface.homes,[0,1.8,.44]],['lastHorn',farewell.bulb,[0,0,0]],
    ] as [string,T.Object3D,[number,number,number]][])spots.set(id,point(obj,...offset))
    spots.set('lookout',point(original.body,0,1.86,1.05))
    spots.set('syrupAgain',point(amber,0,.24,.38))
    spots.set('tankMark',point(original.suspension,-1.12,1.71,-1.39))
    spots.set('support',point(under.root,-4.78,.73,-6.77))
    spots.set('suspension',point(found.headlights[1],0,.10,.19))
    spots.set('pourCastle',point(flourish,.04,.11,.33))
    spots.set('waveVillage',point(surface.homes,0,1.95,.52))
    place('hills',-2.20,.57,-.57)
    place('cotton',2.58,.98,-1.22)
    place('goodbye',1.62,.94,1.27)
    for(let i=0;i<3;i++)spots.set('place'+(i+1),point(under.sockets[i],0,.18,.18))
  }
  function placement(){
    const trucks=[cherry,original,found]
    const freeActors=[
      ...(placementRole==='ground'||placementRole==='bench'?[['Pomni',actor.root,.33] as const]:[]),
      ...(gummy.root.visible&&gummy.head.visible&&gummy.root.position.y<.4?[['Gummigoo',gummy.root,.40] as const]:[]),
      ...(royal.root.visible?[['Princess',royal.root,.40] as const]:[]),
      ...(ribbonG.root.visible?[['Ragatha',ribbonG.root,.33] as const]:[]),
    ]
    const intersections=freeActors.flatMap(([name,model,radius])=>trucks.flatMap((car,index)=>{
      if(!car.g.visible||!model.visible)return []
      const at=car.suspension.worldToLocal(model.getWorldPosition(v(0,0,0)))
      const rear=index===0?-3.23:-3.6
      return Math.abs(at.x)<1.43+radius&&at.z>rear-radius&&at.z<2.82+radius&&at.y<1.15
        ? [{name,truck:index,at:at.toArray()}]:[]
    }))
    const local=occupiedTruck?.suspension.worldToLocal(actor.root.getWorldPosition(v(0,0,0))).toArray()
    const bones=Object.fromEntries(Object.entries(actor.landmarks()).map(([name,where])=>[name,
      (occupiedTruck?.suspension.worldToLocal(where)??where).toArray()]))
    return {role:placementRole,pomni:actor.root.position.toArray(),local,intersections,bones}
  }

  return {update, reset, spots, props, placement, carry(index:number, at:T.Vector3){
    if(index>0){
      const carried=cubes[index-1]
      carried.position.copy(at)
      carried.scale.setScalar(.21)
    }
  }, cameraAt, cameraLook:principal, actor,
    get speed(){return speed}, get xrAnchor(){return xrAnchor}, get xrYaw(){return xrYaw}, xrLabel:'', }
}
