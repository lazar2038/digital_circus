import * as T from 'three'
import { pomni, type PomniPose } from './characters'
import { bake, group, mesh, shadow, v } from './geometry'
import { Props } from './interaction'
import { makeFriend } from './adventure-cast'
import { makeProp, propColor, propMotion, propSound, star } from './adventure-props'
import { lightSet, makeSet } from './adventure-sets'
import { stepId, type Action, type Chapter, type Kind, type Motion, type Point, type Scene } from './levels/types'

export type AdventureView = {time:number,elapsed:number,since:number,menu:boolean,hint:boolean,immersive:boolean}
const required=(ids:string[]|undefined,flags:Set<string>)=>!ids||ids.some(id=>flags.has(id))
const glyphSize=(kind:Kind)=>['door','curtain'].includes(kind)?.93:['dot','star','hand','plate','firefly','key'].includes(kind)?1.16:1.00
const workY=(kind:Kind)=>['shoes','chair','cart','train','base','tower'].includes(kind)?.60:kind==='curtain'?1.28:1.08
const chapterMotion=(motion:Motion|undefined)=>motion==='honk'||motion==='music'||motion==='ring'||motion==='wave'

type PendingReaction={action:Action,scene:number}

export function releaseObjects(root:T.Object3D){
  root.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    if(node.geometry.userData.stageOwned||node.geometry.userData.adventureOwned||node instanceof T.SkinnedMesh)node.geometry.dispose()
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(material.userData.adventureOwned||node instanceof T.SkinnedMesh)material.dispose()
    }
    if(node instanceof T.SkinnedMesh)node.skeleton.dispose()
  })
}

export async function createAdventureStage(scene:T.Scene,chapter:Chapter){
  const actor=await pomni()
  scene.add(actor.root)
  const actorShade=shadow(scene,0,0,1.07,.76,.105)
  const aim=lightSet(scene)
  const cameraAt=v(0,2.97,7.16),cameraLook=v(0,1.31,-.42),xrAnchor=v(0,1.57,3.71),xrYaw=0
  const spots=new Map<string,T.Vector3>()
  const flags=new Set<string>()
  const picked=new Set<string>()
  let section=0,index=0,last:PendingReaction|undefined,pending=false
  let board:ReturnType<typeof mount>|undefined
  let aspect=1.91

  function mount(def:Scene){
    const root=group(scene), set=makeSet(root,def.room), work=group(root)
    const cast=def.cast.map(member=>({
      member, figure:makeFriend(root,member.who,member.mirror),
      shade:shadow(root,member.at[0],member.at[2],.94*member.size!,.64*member.size!,.092),
    }))
    const decor=def.decor.map(item=>({def:item,root:makeProp(root,item.kind,item.at,item.size,item.color)}))
    const modelDefs:ConstructorParameters<typeof Props>[1]={}
    const actionModels=new Map<string,{root:T.Group,def:Action,at:Point,size:number,support?:T.Group}>()
    for(const [i,beat] of def.beats.entries())for(const [slot,item] of beat.actions.entries()){
      const x=beat.actions.length===1?[.53,-.62,.22,1.08,-.27][i%5]: (slot-(beat.actions.length-1)/2)*1.54
      const at:Point=item.at??[x,workY(item.kind),.48+(slot%2)*.09]
      const size=item.size??glyphSize(item.kind)
      const object=makeProp(work,item.kind,at,size,item.color)
      if(item.id==='foundHand')makeProp(object,'hand',[.36,-.16,.12],.48,'#f2af77')
      if(item.id==='ribbonChair')makeProp(object,'bow',[0,.35,-.14],.45,'#efb1ca')
      if(item.id==='markedFan')makeProp(object,'bow',[.29,.35,.05],.49,'#f0b2c9')
      if(item.id==='gangleTea')makeProp(object,'plate',[0,-.256,0],.75,'#f0caad')
      let support:T.Group|undefined
      if(!item.at&&!['arc','line','dot','star','firefly','hand','ghost','fish','curtain','rattle','ball','thread','key'].includes(item.kind)){
        const ground=def.room==='field'||def.room==='beach'?.075:.085
        const bottom=new T.Box3().setFromObject(object).min.y
        if(bottom-ground>.07){
          support=group(work,at[0],ground,at[2])
          const floor=bottom-ground
          const color=def.room==='office'?'#7b9899':def.room==='field'?'#9b9e80':def.room==='stairs'?'#69647e':'#835d76'
          mesh(support,'tube',color,[0,floor*.47,0],[.28,floor*.94,.235])
          mesh(support,'tube','#d6af8e',[0,floor-.041,0],[.329,.077,.283])
          mesh(support,'tube',color,[0,.024,0],[.34,.052,.29])
          bake(support)
          support.visible=false
        }
      }
      object.visible=false
      modelDefs[item.id]=[object,item.color??propColor(item.kind),propSound(item.kind),.60*size]
      actionModels.set(item.id,{root:object,def:item,at,size,support})
      spots.set(item.id,v(...at))
    }
    const particles=group(root)
    for(let i=0;i<9;i++){
      const chip=star(particles,i%3===0?'#ffc188':i%3===1?'#f2a6bd':'#ffe3a8',.046+(i%4)*.008)
      chip.position.set(Math.sin(i*2.34)*.44,Math.cos(i*2.01)*.38,i*.04)
    }
    particles.visible=false
    const props=new Props(scene,modelDefs,spots)
    aim(def.room,set.sky,flags)
    return {root,set,cast,decor,actionModels,particles,props}
  }
  function showRoom(){
    if(board){
      board.props.dispose()
      releaseObjects(board.root)
      board.root.removeFromParent()
      spots.clear()
    }
    board=mount(chapter.scenes[section])
  }
  const getBeat=()=>chapter.scenes[section].beats[index]
  const key=()=>stepId(chapter.id,section,index)
  const nextKey=()=>{
    const steps=chapter.scenes[section].beats
    if(index+1<steps.length)return stepId(chapter.id,section,index+1)
    return section+1<chapter.scenes.length?stepId(chapter.id,section+1,0):undefined
  }
  const available=()=>{
    const beat=getBeat()
    if(pending)return []
    return beat.actions.filter(item=>required(item.when,flags)&&
      !picked.has(item.id)&&(!item.advance||picked.size>=(beat.count??1)))
  }
  function take(id:string){
    const item=available().find(item=>item.id===id)
    if(!item)return
    last={action:item,scene:section}
    if(item.retry){if(item.once)picked.add(id);return {item,changed:false}}
    flags.add(id)
    picked.add(id)
    const beat=getBeat()
    const exclusive=beat.actions.some(action=>action.advance)
    if(!item.advance&&(exclusive||beat.count!==undefined&&beat.actions.filter(a=>!a.retry&&picked.has(a.id)).length<beat.count))return {item,changed:false}
    if(index+1===chapter.scenes[section].beats.length){pending=true;return {item,changed:false}}
    index++
    picked.clear()
    return {item,changed:true}
  }
  function advanceRoom(since:number){
    if(!pending||since<1.28)return false
    pending=false
    section++
    index=0
    picked.clear()
    showRoom()
    return true
  }
  function reset(){
    const needsMount=section!==0||!board
    section=index=0
    last=undefined
    pending=false
    flags.clear();picked.clear()
    if(needsMount)showRoom()
  }
  showRoom()
  let lightAgain=-1
  function update(s:AdventureView,dt:number){
    const layout=board!,def=chapter.scenes[section],beat=getBeat()
    const t=s.time,e=s.elapsed
    const selected=last?.scene===section?last.action:undefined
    const reacting=selected&&s.since<1.5
    const motion=reacting?selected.motion:undefined
    const power=reacting?Math.max(0,1-s.since/1.5):0
    // Echoes of the action stay on stage while the next prompt appears.
    const ids=new Set(s.menu?[]:available().map(item=>item.id))
    for(const [id,item] of layout.actionModels){
      const chosen=reacting&&selected.id===id
      const live=ids.has(id)&&e>(index===0?.28:.19)
      item.root.visible=Boolean(chosen||live)
      if(item.support)item.support.visible=item.root.visible
      if(!item.root.visible)continue
      item.root.position.set(...item.at)
      item.root.rotation.set(0,0,0)
      item.root.scale.setScalar(item.size)
      if(chosen&&item.def.kind==='ball'&&motion==='fly'){
        const flight=Math.min(1,s.since/1.05)
        const endpoint=selected.id==='passJax'?[-2.58,1.22,-.52]:selected.id==='passKing'?[1.52,1.26,-.77]:selected.id==='finalPass'?[2.83,1.21,-.19]:[0,1.29,-1.03]
        item.root.position.lerp(v(endpoint[0],endpoint[1],endpoint[2]),flight)
        item.root.position.y+=4*flight*(1-flight)*.93
        item.root.rotation.x=flight*8.2
      }else if(chosen)propMotion(item.root,motion,power,s.since*6.4)
      else if(s.hint&&!item.def.retry)propMotion(item.root,'glow',.38,t*3.45)
      else if(beat.cue&&e<2.15)propMotion(item.root,beat.cue,.49,e*5)
      spots.get(id)!.copy(item.root.position)
    }
    for(const item of layout.decor){
      const def=item.def
      item.root.visible=required(def.after,flags)&&(!def.until||!required(def.until,flags))
      if(def.after?.includes('crankAudio')&&selected?.id==='crankAudio'){
        const starts=def.kind==='clock'?.13:def.kind==='board'?.88:1.58
        item.root.visible=s.since>=starts
      }
      if(!item.root.visible)continue
      item.root.position.set(...def.at)
      item.root.rotation.set(0,0,0)
      item.root.scale.setScalar(def.size??1)
      const play=chapterMotion(def.motion)?(chapterMotion(motion)||beat.cue===def.motion?Math.max(power,.45):.13):.18
      propMotion(item.root,def.motion,play,chapterMotion(def.motion)&&reacting?s.since*6.9:t*2.4+def.at[0])
      if(def.kind==='bow'&&chapter.id===1&&section===3&&def.at[0]<-1.9&&flags.has('firstMark'))item.root.scale.y*=1.48
      if(def.kind==='arc'&&flags.has('narrowGrip')&&def.at[0]>1)item.root.scale.x*=.66
      if(def.kind==='door'&&chapter.id===8&&flags.has('narrowGrip'))item.root.scale.x*=.91
      if(def.kind==='shoes'&&chapter.id===6)item.root.scale.z*=.075
    }
    const focus=available().find(item=>!item.retry)
    const pos=focus&&spots.get(focus.id)
    const direction=pos?T.MathUtils.clamp(pos.x*.32,-.5,.5):0
    const sit=flags.has('sitDinner')&&chapter.id===1||flags.has('gangleTea')&&chapter.id===4||chapter.id===9&&section===2&&flags.has('sitShadow')
    const authored=reacting?selected.pose:undefined
    const pose:PomniPose=authored??(sit?'sit':s.hint&&pos?'reach':beat.who==='Помни'&&e<3.8&&!s.menu?'talk':beat.end?'smile':'stand')
    const x=s.menu?2.0:section===4&&chapter.id===1?-1.57:-1.78
    const beginning=chapter.id===1&&section===0
    const enter=beginning&&!s.menu?flags.has('shoes')?T.MathUtils.smoothstep(s.since,0,1.05):0:1
    const actorZ=beginning?T.MathUtils.lerp(.39,1.12,beginning&&index>1?1:enter):def.room==='theater'?1.03:1.12
    actor.root.position.set(x-(beginning?(.09*(1-enter)):0),sit?.26:.078,actorZ)
    actor.root.rotation.set(0,s.menu?-.32:.36+direction*.36,0)
    actorShade.position.x=x
    actorShade.position.z=actor.root.position.z
    const reach=v(x,.72,actor.root.position.z).lerp(pos??v(x+.45,.87,actor.root.position.z+.37),.40)
    actor.update(t,dt,pose,pose==='reach'?reach:undefined,s.hint?direction:direction*.25,
      motion==='bounce'?power*.055*Math.abs(Math.sin(s.since*10)):0,pose==='sit'?1:0,
      reacting&&selected.id==='shoes'?power*.35*Math.sin(s.since*5):0)
    for(const {member,figure,shade} of layout.cast){
      figure.root.visible=required(member.after,flags)&&(!member.until||!required(member.until,flags))
      shade.visible=figure.root.visible
      if(!figure.root.visible)continue
      figure.root.position.set(...member.at)
      if(def.room==='theater'&&member.at[2]<-1.04){
        const balcony=Math.abs(member.at[0])>2.64&&member.at[2]<-1.95
        figure.root.position.y+=balcony?1.21:.52
        shade.position.y=figure.root.position.y+.02
      }
      figure.root.rotation.set(0,-member.at[0]*.1,0)
      figure.root.scale.setScalar(member.size??1)
      if(member.who==='Тень Джекса'){
        figure.root.scale.set(1.40,1.23,1.16)
        if(flags.has('wideEntry'))figure.root.position.z-=.55
      }
      if(member.who==='Рагата'&&flags.has('inviteRagatha')&&chapter.id===5)figure.root.position.set(2.82,.055,-.30)
      const speaking=beat.who===member.who&&e<4.8
      figure.update(t,speaking,s.hint?direction:.25*Math.sin(t),reacting&&speaking?power:s.hint&&speaking?.46:0)
    }
    layout.set.update(t,selected?.id??'',flags,s.since)
    const starTarget=selected&&layout.actionModels.get(selected.id)
    layout.particles.visible=Boolean(reacting&&!selected.retry&&(motion&&['glow','flash','draw','fly','music','honk'].includes(motion)))
    if(starTarget&&layout.particles.visible){
      layout.particles.position.copy(starTarget.root.position)
      layout.particles.position.y+=.40+s.since*.23
      layout.particles.rotation.z=s.since*.58
      layout.particles.scale.setScalar(.35+Math.min(1,s.since*2.5))
    }
    if(lightAgain!==section||last&&s.since<.055){aim(def.room,layout.set.sky,flags);lightAgain=section}
    const overhead=flags.has('mapField')&&chapter.id===5&&section===3
    const distance=aspect<1.05?(1.05/aspect-1)*2.25:0
    const detail=def.room==='office'?[-.95,-.07,.86,.75,.11,-.76,.62,.06,-.7][index]??0:(index%3-1)*.20
    cameraAt.set(s.menu?-.66:detail,overhead?4.60:def.at?.[1]??2.59,(def.at?.[2]??6.65)+distance+(overhead?.48:0))
    cameraLook.set(s.menu?.08:0,overhead?.99:def.at?.[0]??1.27,-.60)
    scene.updateMatrixWorld()
  }
  return {chapter,actor,spots,reset,update,available,take,advanceRoom,key,nextKey,flags,
    get beat(){return getBeat()},get section(){return section},get index(){return index},
    get props(){return board!.props},cameraAt,cameraLook,xrAnchor,xrYaw,speed:0,
    resize(value:number){aspect=value},
    dispose(){board?.props.dispose();releaseObjects(scene)},
  }
}
