import * as T from 'three'
import { drawIcon } from './icons'
import { v } from './geometry'

export type XRSide = 'left'|'right'
export type XRTask = {id:string, icon:string, label:string, at:T.Vector3}
type HandView = {
  joints:T.InstancedMesh, controller:T.Group, beam:T.Line, tip:T.Mesh, palm:T.Mesh,
  ray:T.Ray, tracked:boolean, near?:T.Vector3,
}
const fingers: XRHandJoint[] = ['wrist','thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip',
  ...(['index','middle','ring','pinky'] as const).flatMap(finger=>[
    (finger+'-finger-metacarpal') as XRHandJoint,(finger+'-finger-phalanx-proximal') as XRHandJoint,
    (finger+'-finger-phalanx-intermediate') as XRHandJoint,(finger+'-finger-phalanx-distal') as XRHandJoint,(finger+'-finger-tip') as XRHandJoint,
  ])]
const settings: [string,string,string][] = [['xrHint','hint','Подсказка'],['xrMute','sound','Звук'],['xrPause','pause','Пауза'],['xrMode','circle','Режим выбора'],['xrExit','exit','Выйти']]
const colors:Record<XRSide,string>={left:'#c596fb',right:'#ffd08b'}
const object = new T.Object3D()
const position = v(0,0,0)
const dir = v(0,0,-1)
const quat = new T.Quaternion()
const matrix = new T.Matrix4()
const identity = new T.Quaternion()
const down = v(0,1,0)
const jointShape = new T.SphereGeometry(1,8,5)

function badge(name:string) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const small=document.createElement('canvas')
  small.width=small.height=65
  drawIcon(small,name)
  ctx.beginPath()
  ctx.arc(64,64,59,0,Math.PI*2)
  ctx.fillStyle='#362641'
  ctx.fill()
  ctx.lineWidth=5
  ctx.strokeStyle='#ffda99'
  ctx.stroke()
  ctx.drawImage(small,31.5,31.5)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

export class Quest {
  private session?:XRSession
  private offset?:T.Vector3
  private stageKey=''
  private views:Record<XRSide,HandView>
  private targetLayer=new T.Group()
  private markers=new Map<string,{sprite:T.Sprite,icon:string}>()
  private maps=new Map<string,T.CanvasTexture>()
  private active:{id:string,center:T.Vector3,radius:number}[]=[]
  private opacity=0
  private frameTime=0
  private lastEye?:T.Vector3
  private pending?:{anchor:T.Vector3,yaw:number,pivot?:T.Vector3,time:number,commit:boolean}
  onTurn=(side:XRSide,degrees:number,source:'trigger'|'stick')=>{void side;void degrees;void source}
  onVisibility=(visible:boolean)=>{void visible}
  private stickHeld:Record<XRSide,boolean>={left:false,right:false}
  private comfort:T.Mesh
  lastHand:XRSide='right'
  objectMode=false
  objectHover:string[]=[]
  pickObject=(_ray:T.Ray,_near?:T.Vector3):string|undefined=>undefined
  private objectTargets:{id:string,center:T.Vector3}[]=[]
  private aimWorld=new T.Ray()
  onSelect=(id:string,side:XRSide)=>{ void id; void side }
  onSession=(active:boolean)=>{void active }
  onTracking=(side:XRSide,type:'hand'|'controller')=>{void side;void type}
  private selectListener=(event:XRInputSourceEvent)=>this.select(event)

  constructor(private renderer:T.WebGLRenderer, private rig:T.Group, scene:T.Scene){
    renderer.xr.enabled=true
    renderer.xr.setReferenceSpaceType('local')
    renderer.xr.setFramebufferScaleFactor(.84)
    renderer.xr.setFoveation(.75)
    scene.add(this.targetLayer)
    this.targetLayer.visible=false
    this.views={left:this.makeHand('left'),right:this.makeHand('right')}
    const shade=new T.MeshBasicMaterial({color:'#20182c',transparent:true,opacity:0,depthTest:false,depthWrite:false,side:T.BackSide})
    this.comfort=new T.Mesh(new T.SphereGeometry(14,12,8),shade)
    this.comfort.renderOrder=300
    this.comfort.visible=false
    rig.add(this.comfort)
  }
  get activeSession(){return this.session}
  attach(scene:T.Scene){scene.add(this.targetLayer)}
  async available(){
    if (!isSecureContext || !navigator.xr) return false
    return await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false)
  }
  async enter(){
    if(this.session || !navigator.xr)return
    const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local'],optionalFeatures:['hand-tracking']})
    this.session=session
    session.addEventListener('select',this.selectListener)
    const visibility=()=>this.onVisibility(session.visibilityState==='visible')
    session.addEventListener('visibilitychange',visibility)
    session.addEventListener('end',()=>{
      session.removeEventListener('select',this.selectListener)
      session.removeEventListener('visibilitychange',visibility)
      this.session=undefined
      this.offset=undefined
      this.stickHeld={left:false,right:false}
      this.lastEye=undefined
      this.stageKey=''
      this.pending=undefined
      this.active=[]
      this.objectTargets=[]
      this.objectHover=[]
      this.opacity=0
      this.comfort.visible=false
      this.targetLayer.visible=false
      for(const view of Object.values(this.views)){
        view.joints.visible=view.controller.visible=view.beam.visible=view.tip.visible=view.palm.visible=false
        view.tracked=false
        view.near=undefined
      }
      this.rig.position.set(0,0,0)
      this.rig.rotation.set(0,0,0)
      this.onSession(false)
    },{once:true})
    try {
      await this.renderer.xr.setSession(session)
    } catch (error) {
      await session.end().catch(()=>{})
      throw error
    }
    if(this.session!==session)return
    this.targetLayer.visible=true
    this.onSession(true)
    visibility()
  }
  exit(){void this.session?.end().catch(()=>{})}

  private makeHand(side:XRSide):HandView{
    const material=new T.MeshStandardMaterial({color:colors[side],roughness:.63})
    const joints=new T.InstancedMesh(jointShape,material,fingers.length)
    joints.frustumCulled=false
    const palm=new T.Mesh(jointShape,material)
    const controller=new T.Group()
    const body=new T.Mesh(new T.CapsuleGeometry(.032,.076,4,10),material)
    body.rotation.x=-1.0
    body.position.z=.031
    controller.add(body)
    const nose=new T.Mesh(new T.SphereGeometry(.036,10,8),new T.MeshStandardMaterial({color:'#49324d'}))
    nose.position.set(0,.027,-.019)
    nose.scale.set(1,.56,1.2)
    controller.add(nose)
    const button=new T.Mesh(new T.SphereGeometry(.009,8,6),material)
    button.position.set(side==='left'?-.013:.013,.045,-.023)
    controller.add(button)
    const beam=new T.Line(new T.BufferGeometry().setFromPoints([v(0,0,0),v(0,0,-1)]),new T.LineBasicMaterial({color:colors[side],opacity:.62,transparent:true,depthWrite:false}))
    const tip=new T.Mesh(jointShape,new T.MeshBasicMaterial({color:colors[side],depthTest:false}))
    tip.scale.setScalar(.016)
    this.rig.add(joints,palm,controller,beam,tip)
    joints.visible=palm.visible=controller.visible=beam.visible=tip.visible=false
    return {joints,controller,beam,tip,palm,ray:new T.Ray(),tracked:false}
  }

  private select(event:XRInputSourceEvent){
    const source=event.inputSource
    if(source.handedness!=='left'&&source.handedness!=='right')return
    const side=source.handedness
    const space=this.renderer.xr.getReferenceSpace()
    if(!space || this.session?.visibilityState!=='visible' || this.opacity>.63)return
    this.updateInput(event.frame,space,source,side,false)
    const view=this.views[side]
    if(!view.tracked)return
    const id=this.hit(view)
    if (!id) {
      if(!source.hand && source.targetRayMode==='tracked-pointer')this.turn(side)
      return
    }
    this.lastHand=side
    this.onTracking(side,source.hand?'hand':'controller')
    this.onSelect(id,side)
    const actuator=(source.gamepad as (Gamepad & {hapticActuators?:{pulse:(intensity:number,ms:number)=>Promise<boolean>}[]})|undefined)?.hapticActuators?.[0]
    void actuator?.pulse(.34,45).catch(()=>{})
  }

  private turn(side:XRSide,degrees=side==='left'?30:-30,source:'trigger'|'stick'='trigger'){
    if(!this.lastEye||this.pending)return false
    const pivot=this.lastEye.clone()
    this.pending={
      anchor:this.rig.localToWorld(pivot.clone()),
      yaw:this.rig.rotation.y+T.MathUtils.degToRad(degrees),pivot,time:this.frameTime,commit:false,
    }
    this.onTurn(side,degrees,source)
    return true
  }

  private pollStick(input:XRInputSource,side:XRSide){
    const axes=input.hand?undefined:input.gamepad?.axes
    const x=axes?.[axes.length>=4?2:0]??0
    const y=axes?.[axes.length>=4?3:1]??0
    if(Math.abs(x)<.30){
      this.stickHeld[side]=false
      return
    }
    if(this.session?.visibilityState==='visible'&&!this.stickHeld[side]&&
      Math.abs(x)>.68&&Math.abs(x)>Math.abs(y)*1.12){
      this.stickHeld[side]=this.turn(side,x<0?30:-30,'stick')
    }
  }

  carryPosition(side:XRSide): T.Vector3|undefined {
    const view=this.views[side]
    if(!view.tracked)return
    return this.rig.localToWorld((view.near ?? view.ray.at(.12,v(0,0,0))).clone())
  }

  private updateInput(frame:XRFrame, reference:XRReferenceSpace, source: XRInputSource, side:XRSide, draw=true){
    const hand=this.views[side]
    const rayPose=frame.getPose(source.targetRaySpace,reference)
    hand.tracked=Boolean(rayPose)
    hand.near=undefined
    if(rayPose){
      hand.ray.origin.copy(rayPose.transform.position)
      hand.ray.direction.copy(dir).applyQuaternion(quat.copy(rayPose.transform.orientation)).normalize()
    }
    if(!draw){
      const index=source.hand?.get('index-finger-tip')
      const tip=index ? frame.getJointPose?.(index,reference):undefined
      if(tip)hand.near=position.clone().copy(tip.transform.position)
      return
    }
    hand.controller.visible=false
    hand.joints.visible=hand.palm.visible=false
    if(source.hand){
      let count=0
      for(let i=0;i<fingers.length;i++){
        const joint=source.hand.get(fingers[i])
        const pose=joint?frame.getJointPose?.(joint,reference):undefined
        if(pose){
          object.position.copy(pose.transform.position);object.quaternion.copy(identity)
          object.scale.setScalar(Math.max(.006,pose.radius??.008))
          if (fingers[i]==='index-finger-tip') hand.near=object.position.clone()
          if(fingers[i]==='wrist'){
            hand.palm.position.copy(object.position)
            hand.palm.quaternion.copy(pose.transform.orientation)
            hand.palm.scale.set(.034,.026,.047)
            hand.palm.translateZ(-.028)
            hand.palm.visible=true
          }
        } else object.scale.setScalar(0)
        object.updateMatrix()
        hand.joints.setMatrixAt(i,object.matrix)
        if(pose)count++
      }
      hand.joints.instanceMatrix.needsUpdate=true
      hand.joints.visible=count>0
    } else if(source.gripSpace){
      const grip=frame.getPose(source.gripSpace,reference)
      if(grip){
        hand.controller.visible=true
        hand.controller.position.copy(grip.transform.position)
        hand.controller.quaternion.copy(grip.transform.orientation)
      }
    }
    const hit=this.hit(hand)
    hand.beam.visible=hand.tip.visible=hand.tracked
    if(hand.tracked){
      hand.beam.position.copy(hand.ray.origin)
      hand.beam.quaternion.setFromUnitVectors(dir,hand.ray.direction)
      const target=this.active.find(t=>t.id===hit)??this.objectTargets.find(t=>t.id===hit)
      const length=target?Math.max(.14,target.center.clone().sub(hand.ray.origin).dot(hand.ray.direction)):.92
      hand.beam.scale.set(1,1,length)
      hand.ray.at(length,hand.tip.position)
    }
  }

  private hit(hand:HandView){
    if(hand.near){
      const near=this.active.find(t=>t.center.distanceTo(hand.near!)<t.radius*.85)
      if(near)return near.id
    }
    let best=1e9, key:string|undefined
    for(const target of this.active){
      const depth=target.center.clone().sub(hand.ray.origin).dot(hand.ray.direction)
      if(depth<0)continue
      if(hand.ray.distanceSqToPoint(target.center)<target.radius*target.radius&&depth<best){best=depth;key=target.id}
    }
    if(!this.objectMode||!this.objectTargets.length)return key
    const control=key&&this.active.find(target=>target.id===key)
    if(control&&hand.ray.distanceToPoint(control.center)<.055)return key
    this.aimWorld.copy(hand.ray).applyMatrix4(this.rig.matrixWorld)
    const near=hand.near?.clone().applyMatrix4(this.rig.matrixWorld)
    return this.pickObject(this.aimWorld,near)??key
  }

  update(frame:XRFrame|undefined,anchor:T.Vector3,yaw:number,key:string,time:number,tasks:XRTask[],muted:boolean,paused:boolean,ended:boolean,hasNext=false){
    const reference=this.renderer.xr.getReferenceSpace()
    if(!frame || !reference || !this.session) return
    const viewer=frame.getViewerPose(reference)
    if(!viewer)return
    const eye=position.clone().copy(viewer.transform.position)
    const viewOrientation=new T.Quaternion().copy(viewer.transform.orientation)
    this.lastEye=eye
    this.frameTime=time
    const first=!this.offset
    this.offset??=eye.clone()
    const apply=(where:T.Vector3,turn:number,pivot=this.offset!)=>{
      this.rig.rotation.set(0,turn,0)
      this.rig.position.copy(where).sub(pivot.clone().applyAxisAngle(down,turn))
      this.rig.updateMatrixWorld(true)
    }
    if(first){
      this.stageKey=key
      apply(anchor,yaw)
    } else if(this.stageKey!==key){
      this.pending={anchor:anchor.clone(),yaw,time,commit:false}
      this.stageKey=key
    }
    if(this.pending){
      const delta=time-this.pending.time
      this.opacity=T.MathUtils.clamp(delta<.16?delta/.16:(.48-delta)/.24,0,1)
      if(delta>=.17&&!this.pending.commit){
        this.pending.commit=true
        apply(this.pending.anchor,this.pending.yaw,this.pending.pivot)
      }
      if(delta>.49)this.pending=undefined
    }else this.opacity=0
    this.comfort.position.copy(eye)
    this.comfort.visible=this.opacity>.005
    ;(this.comfort.material as T.MeshBasicMaterial).opacity=this.opacity
    matrix.copy(this.rig.matrixWorld).invert()
    const headPoint=(point:T.Vector3)=>point.applyQuaternion(viewOrientation).add(eye).sub(this.offset!)
    const viewInverse=viewOrientation.clone().invert()
    this.objectTargets=this.objectMode&&!paused&&!ended?tasks.map(task=>({id:task.id,center:task.at.clone().applyMatrix4(matrix)})):[]
    const mTasks=paused||ended ? [
      {id:ended?'xrReplay':'xrResume',icon:ended?'replay':'play',label:ended?'Играть снова':'Продолжить',at:headPoint(v(0,-.1,-1.30))}
    ] : this.objectMode?[]:tasks.map((task,i)=>{
      const local=task.at.clone().applyMatrix4(matrix)
      const relative=local.clone().sub(eye).applyQuaternion(viewInverse)
      if(relative.z>-.7||relative.z<-2.75||Math.abs(relative.x)>-relative.z*.74||relative.y<-.30||relative.y>.59){
        const sign=tasks.length>1?(i===0?-.40:.40):T.MathUtils.clamp(relative.x*.32,-.42,.42)
        return {...task,at:headPoint(v(sign,T.MathUtils.clamp(relative.y*.38,-.25,.31),-1.36))}
      }
      return {...task,at:local.sub(this.offset!).add(v(0,.10,0))}
    })
    if(paused){
      mTasks.push({id:'xrCircles',icon:'circle',label:'Кружочки',at:headPoint(v(-.28,.14,-1.30))})
      mTasks.push({id:'xrGlow',icon:'star',label:'Свечение',at:headPoint(v(.28,.14,-1.30))})
    }
    if(ended&&hasNext)mTasks.push({id:'xrNextLevel',icon:'next',label:'Следующий уровень',at:headPoint(v(.30,-.1,-1.3))})
    if(paused||ended)mTasks.push({id:'xrLevels',icon:'levels',label:'Уровни',at:headPoint(v(-.30,-.10,-1.30))})
    settings.forEach(([id,icon,label],i)=>mTasks.push({
      id,icon:id==='xrMute'&&muted?'mute':id==='xrMode'&&this.objectMode?'star':icon,label,
      at:headPoint(v((i-(settings.length-1)/2)*.190+.19,-.74,-1.34)),
    }))
    const live=new Set<string>()
    this.active=[]
    for(const task of mTasks){
      live.add(task.id)
      let entry=this.markers.get(task.id)
      if(!this.maps.has(task.icon))this.maps.set(task.icon,badge(task.icon))
      if(!entry){
        const sprite=new T.Sprite(new T.SpriteMaterial({map:this.maps.get(task.icon),depthTest:false,depthWrite:false,fog:false,toneMapped:false}))
        sprite.renderOrder=150
        this.targetLayer.add(sprite)
        entry={sprite,icon:task.icon}
        this.markers.set(task.id,entry)
      } else if(entry.icon!==task.icon){
        entry.icon=task.icon
        entry.sprite.material.map=this.maps.get(task.icon)!
      }
      const local=task.at.clone().add(this.offset!)
      const scale=task.id.startsWith('xr')?.153:.234*Math.max(1,eye.distanceTo(local)/1.55)
      entry.sprite.position.copy(this.rig.localToWorld(local.clone()))
      entry.sprite.scale.setScalar(scale)
      entry.sprite.visible=true
      this.active.push({id:task.id,center:local,radius:scale*.62})
    }
    for(const [id,{sprite}] of this.markers)if(!live.has(id))sprite.visible=false
    const hands=new Set<XRSide>()
    for(const source of this.session.inputSources){
      const side=source.handedness
      if(side==='left'||side==='right'){
        hands.add(side)
        this.updateInput(frame,reference,source,side)
        this.pollStick(source,side)
      }
    }
    for(const side of ['left','right'] as const)if(!hands.has(side)){
      const hand=this.views[side]
      this.stickHeld[side]=false
      hand.joints.visible=hand.palm.visible=hand.controller.visible=hand.beam.visible=hand.tip.visible=hand.tracked=false
      hand.near=undefined
    }
    this.objectHover=this.objectMode?[...new Set(
      Object.values(this.views).filter(hand=>hand.tracked).map(hand=>this.hit(hand)).filter((id):id is string=>Boolean(id&&!id.startsWith('xr')))
    )]:[]
    for(const target of this.active){
      const marker=this.markers.get(target.id)!
      const hovered=Object.values(this.views).some(hand=>hand.tracked&&this.hit(hand)===target.id)
      marker.sprite.material.color.set(hovered?'#fff5c2':'#ffffff')
    }
  }

  /** Stage centers in the XR reference space, exposed only by the QA overlay. */
  testTargets(){return [...this.active,...this.objectTargets].map(target=>({id:target.id,center:target.center.toArray()}))}
}
