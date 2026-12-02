import * as T from 'three'
import './style.css'
import { icon } from './icons'
import { Sound } from './audio'
import { createStage, type PlayState } from './stage'
import { locations, story, targets, type Beat, type Step } from './story'
import { Quest, type XRSide } from './xr'
import { v } from './geometry'
import { levelInfo, levels, loadChapter, readProgress, sceneIcons, toLevel, writeProgress, type LevelId } from './campaign'
import { propIcon } from './adventure-props'
import type { Motion } from './levels/types'
import type { createAdventureStage } from './adventure-stage'
import type { Picking } from './interaction'

const query = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!
const app=query('.app'), viewport=query('.viewport'), title=query('.titlecard'), hotspot=query('#targets')
const stageBox=query('.stage'), tag=query('.scene-tag'), speech=query('.speech'), fade=query('.fade')
const start=query<HTMLButtonElement>('#start'), questButton=query<HTMLButtonElement>('#quest')
const returnVR=query<HTMLButtonElement>('#return-vr'), enterVR=query<HTMLButtonElement>('#enter-vr')
const returnStatus=query('#return-vr-status')
const soundButton=query<HTMLButtonElement>('#sound'), pauseButton=query<HTMLButtonElement>('#pause')
const hintButton=query<HTMLButtonElement>('#hint'), credits=query('#credits'), modal=query('#modal')
const picker=query('#level-picker'), levelList=query('#level-list'), levelError=query('#level-error')
const cue=query('#action-cue'), note=query('#action-note')
const nextButton=query<HTMLButtonElement>('#next-level')
const sound=new Sound()
const progress=readProgress()
let level=toLevel(new URLSearchParams(location.search).get('level'))??progress.selected
let changingLevel=false
let noteUntil=-1
const isQA=new URLSearchParams(location.search).has('qa')
const low=new URLSearchParams(location.search).get('quality')==='low'
const sideShot=isQA&&new URLSearchParams(location.search).get('angle')==='side'

document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el=>icon(el,el.dataset.icon!))
const renderer=new T.WebGLRenderer({antialias:!low,powerPreference:'high-performance',alpha:false})
renderer.setPixelRatio(Math.min(devicePixelRatio,low?.60:1.45))
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.05
viewport.append(renderer.domElement)
async function openWorld(id:LevelId){
  const nextScene=new T.Scene()
  if(id===2)return {scene:nextScene,world:await createStage(nextScene,low)}
  const [chapter, stage]=await Promise.all([loadChapter(id),import('./adventure-stage')])
  return {scene:nextScene,world:await stage.createAdventureStage(nextScene,chapter)}
}
let {scene,world}=await openWorld(level)
const adventure=():Awaited<ReturnType<typeof createAdventureStage>>|undefined=>'chapter' in world?world:undefined
const rig = new T.Group()
scene.add(rig)
const camera = new T.PerspectiveCamera(44,1,.055,230)
rig.add(camera)
const xr=new Quest(renderer,rig,scene)
const visit:PlayState = {beat:'pedestal',elapsed:0,time:0,last:'',since:60,path:'hills',placed:0,held:0,help:'',menu:true,hint:false,immersive:false}
const ui=new Map<string,HTMLButtonElement>()
const cameraAim=v(0,1.63,0)
const worldMarker=v(0,0,0)
const pointer=new T.Vector2()
const aimRay=new T.Raycaster()
let pointerActive=false
let hovered:string[]=[]
let hoverStarted=0
const announcedHover=new Set<string>()
let lastPreview=0
let picking:Picking='circles'
try{if(localStorage.getItem('pomni-picking')==='glow')picking='glow'}catch{}
let paused=false, ended=false, xrObscured=false
let startedAt=0, lastNow=0, inputAt=-100, idleAt=0, hintUntil=-1, renderNow=0, autoPerf=0
let sizes={width:0,height:0}
let chapterMark: number[] = []
let xrCarry: XRSide | undefined
let settingsMuted=false
let voicePlayed: string | undefined
let queued: {at:number,beat:Beat,play:()=>void}[]=[]
let currentControls:string[]=[]
let fadeStart=-1
const frames:{ms:number,calls:number,triangles:number,t:number}[]=[]
const events:{id:string,side?:XRSide,at:number}[]=[]
const tracking:{side:XRSide,type:string}[]=[]
const turns:{side:XRSide,degrees:number,source:'trigger'|'stick'}[]=[]
let xrSuitable=false
let xrSeen=false
let enteringXR=false

const resize=()=>{
  const {width,height}=viewport.getBoundingClientRect()
  if(!width||!height)return
  sizes={width,height}
  camera.aspect=width/height
  adventure()?.resize(camera.aspect)
  camera.fov=width/height<.84?61:44
  camera.updateProjectionMatrix()
  if(!renderer.xr.isPresenting)renderer.setSize(width,height,false)
}
new ResizeObserver(resize).observe(viewport)
resize()

const next:Partial<Record<string,Beat>>={
  pedestal:'lookout',lookout:'door',door:'horn',horn:'ribbon',ribbon:'go',go:'survey',
  survey:'fork',trail:'bend',bend:'route',hills:'bump',cotton:'wiper',bump:'syrupAgain',wiper:'syrupAgain',syrupAgain:'bridge',bridge:'tankMark',tankMark:'beside',
  hat:'rail',rail:'yaw',catch:'slide',cloud:'wheels',wheels:'support',support:'tail',tail:'help',returnHat:'village',hand:'village',village:'spare',spare:'testCube',
  testCube:'take1',take1:'place1',place1:'reflect',reflect:'mirror',mirror:'take2',take2:'place2',place2:'board',board:'take3',take3:'place3',place3:'suspension',suspension:'signal',answer:'launch',
  tap1:'tap2',tap2:'signCastle',gateSign:'mountCastle',mountCastle:'signHome',homeSign:'mountHome',mountHome:'princess',princess:'pourCastle',pourCastle:'home',home:'waveVillage',waveVillage:'portal',lastHorn:'goodbye',
}
const sceneSteps=Object.keys(story) as Beat[]
const ready=(step:Pick<Step,'wait'>)=>visit.elapsed>=(step.wait??0)
const sceneStep=():Pick<Step,'scene'|'actions'|'wait'>=>{
  const game=adventure()
  if(!game)return story[visit.beat]
  const beat=game.beat
  return {scene:game.section,actions:game.available().map(item=>item.id),
    wait:beat.wait??(game.index===0?1.42:.88)}
}
const storyKey=()=>adventure()?.key()??visit.beat
const actionInfo=(id:string)=>{
  const action=adventure()?.available().find(item=>item.id===id)
  return action?[propIcon(action.kind),action.label]:targets[id]
}
const following=()=>toLevel(level+1)
const blankNote=()=>{note.hidden=true;noteUntil=-1}
const queue=(delay:number,play:()=>void)=>queued.push({at:visit.time+delay,beat:visit.beat,play})

function setPicking(mode:Picking){
  picking=mode
  app.dataset.picking=mode
  xr.objectMode=mode==='glow'
  hovered=[]
  announcedHover.clear()
  sound.stopPreview()
  try{localStorage.setItem('pomni-picking',mode)}catch{}
  document.querySelectorAll<HTMLButtonElement>('[data-picking]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.picking===mode))
    const mark=button.querySelector<HTMLElement>('[data-icon]')!
    icon(mark,mark.dataset.icon!,button.dataset.picking===mode?'#3b2338':'#ffe3c3')
  })
}
document.querySelectorAll<HTMLButtonElement>('[data-picking]').forEach(button=>{
  button.onclick=()=>setPicking(button.dataset.picking as Picking)
})
setPicking(picking)

function updatePointer(event:PointerEvent){
  const rect=renderer.domElement.getBoundingClientRect()
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1)
  pointerActive=true
}
renderer.domElement.addEventListener('pointermove',updatePointer)
renderer.domElement.addEventListener('pointerleave',()=>{pointerActive=false})
renderer.domElement.addEventListener('pointerdown',event=>{
  if(picking!=='glow'||event.button!==0||visit.immersive)return
  updatePointer(event)
  aimRay.setFromCamera(pointer,camera)
  const selected=world.props.hit(aimRay.ray,currentControls)
  if(selected){
    const prop=world.props.detail(selected)
    if(event.pointerType==='touch'&&prop&&!settingsMuted)sound.preview(prop.sound)
    act(selected)
  }
  if(event.pointerType==='touch')pointerActive=false
})

function toggleMute(){
  settingsMuted=!settingsMuted
  sound.mute(settingsMuted)
  soundButton.setAttribute('aria-pressed',String(settingsMuted))
  soundButton.setAttribute('aria-label',settingsMuted?'Включить звук':'Выключить звук')
  icon(soundButton,settingsMuted?'mute':'sound')
}
function hint(){
  if(visit.menu||paused||ended)return
  hintUntil=visit.time+4.8
  voicePlayed=storyKey()
  sound.line(voicePlayed)
}
function pause(value:boolean){
  if(visit.menu||ended)return
  paused=value
  sound.suspend(paused||xrObscured)
  refreshXRButtons()
  if(value){
    modal.hidden=false
    query('#dialog-title').textContent='Пауза'
    query('#dialog-copy').textContent=''
    query('#continue').hidden=false
    nextButton.hidden=true
    refreshXRButtons()
    query('.dialog-icon').hidden=false
  }else{
    modal.hidden=true
    credits.hidden=true
    returnStatus.hidden=true
  }
}
function finish(){
  ended=true
  progress.completed.add(level)
  writeProgress(progress)
  chapterMark[5]=performance.now()-startedAt
  document.querySelectorAll('.chapter').forEach(el=>{el.classList.remove('current');el.classList.add('done')})
  modal.hidden=false
  query('#dialog-title').textContent=level===2?'Два гудка!':level===9?'Наш цирк!':'Уровень пройден'
  query('#dialog-copy').textContent=adventure()?.chapter.ending??'Сироп добрался до замка и деревни.'
  nextButton.hidden=!following()
  cue.hidden=true
  blankNote()
  query('#continue').hidden=true
  icon(query('.dialog-icon'),levelInfo(level).icon)
  query('.dialog-icon').hidden=false
  hintButton.disabled=pauseButton.disabled=true
  refreshXRButtons()
  if(isQA) console.info('PLAYTHROUGH', chapterMark.slice(1).map((mark,i)=>Number(((mark-chapterMark[i])/1000).toFixed(2))))
}
function prepare(s:Beat){
  const i=sceneSteps.indexOf(s)
  sceneSteps.slice(i,i+3).forEach(key=>sound.preload(key))
}
function showBeat(beat:Beat){
  const from=story[visit.beat].scene
  if(story[beat].scene!==from){
    chapterMark[story[beat].scene]=performance.now()-startedAt
    fadeStart=visit.time
  }
  if(beat==='slide')fadeStart=visit.time
  visit.beat=beat
  visit.elapsed=0
  idleAt=visit.time
  hintUntil=-1
  voicePlayed=undefined
  app.dataset.beat=beat
  query('#location').textContent=locations[story[beat].scene]
  query('#speaker').textContent=story[beat].who
  query('#line').textContent=story[beat].line
  document.querySelectorAll('.chapter').forEach((el,i)=>{
    el.classList.toggle('current',i===story[beat].scene)
    el.classList.toggle('done',i<story[beat].scene)
  })
  prepare(beat)
  if(beat==='ribbon')queue(.45,()=>sound.honk(true))
  if(beat==='signal')queue(.82,()=>sound.honk(true))
  if(beat==='goodbye')queue(.50,()=>sound.honk(true))
  if(beat==='launch')queue(.77,()=>sound.effect('jump'))
}
function levelSound(motion:Motion|undefined){
  if(motion==='honk')sound.honk(true)
  else if(motion==='ring')sound.effect('bell')
  else if(motion==='music')sound.effect('waltz')
  else if(motion==='wave')sound.effect('surf')
}
function showAdventureBeat(){
  const game=adventure()!
  const beat=game.beat
  visit.elapsed=0
  idleAt=visit.time
  hintUntil=-1
  voicePlayed=undefined
  app.dataset.beat=game.key()
  query('#location').textContent=game.chapter.scenes[game.section].name
  query('#speaker').textContent=beat.who
  query('#line').textContent=beat.voice.replace(/[+\u0301]/g,'')
  document.querySelectorAll('.chapter').forEach((el,i)=>{
    el.classList.toggle('current',i===game.section)
    el.classList.toggle('done',i<game.section)
  })
  const upcoming=game.nextKey()
  sound.preload(game.key())
  if(upcoming)sound.preload(upcoming)
  cue.hidden=!beat.goal
  if(beat.goal){
    icon(cue,propIcon(beat.goal))
    cue.setAttribute('aria-label',beat.display??'Ориентир')
  }
}
function begin(){
  if(changingLevel)return
  progress.selected=level
  writeProgress(progress)
  void sound.unlock().catch(()=>{})
  sound.stopVoice()
  sound.stopPreview()
  sound.suspend(false)
  world.reset()
  paused=ended=false
  chapterMark=[0]
  startedAt=performance.now()
  inputAt=-100
  xrCarry=undefined
  queued=[]
  events.length=0
  Object.assign(visit,{elapsed:0,last:'',since:60,path:'hills',placed:0,held:0,help:'',menu:false})
  modal.hidden=credits.hidden=title.hidden=picker.hidden=true
  blankNote()
  tag.hidden=speech.hidden=false
  app.classList.add('in-game')
  icon(query('.dialog-icon'),'pause')
  hintButton.disabled=pauseButton.disabled=false
  if(adventure())showAdventureBeat()
  else showBeat('pedestal')
  refreshXRButtons()
}
function act(id:string,side?:XRSide){
  if(id==='xrMode'){setPicking(picking==='circles'?'glow':'circles');return}
  if(id==='xrCircles'){setPicking('circles');return}
  if(id==='xrGlow'){setPicking('glow');return}
  if(id==='xrHint'){hint();return}
  if(id==='xrMute'){toggleMute();return}
  if(id==='xrPause'){pause(!paused);return}
  if(id==='xrExit'){xr.exit();return}
  if(id==='xrReplay'){begin();return}
  if(id==='xrNextLevel'){void nextLevel();return}
  if(id==='xrLevels'){xr.exit();openLevels();return}
  if(id==='xrResume'){pause(false);return}
  if(changingLevel||paused||xrObscured||ended||visit.menu||!currentControls.includes(id)||visit.time-inputAt<.19)return
  inputAt=visit.time
  idleAt=visit.time
  if(isQA)events.push({id,side,at:performance.now()-startedAt})
  const game=adventure()
  if(game){
    const result=game.take(id)
    if(!result)return
    visit.last=id
    visit.since=0
    const {item}=result
    if(item.sound) sound.effect(item.sound)
    else if(item.motion&&['honk','ring','music','wave'].includes(item.motion))levelSound(item.motion)
    else sound.effect(item.retry?'warn':item.motion==='bounce'?'jump':'yes')
    if(item.note){note.textContent=item.note;note.hidden=false;noteUntil=visit.time+3.4}
    else blankNote()
    if(item.retry)hintUntil=visit.time+3.2
    if(result.changed)showAdventureBeat()
    return
  }
  if(id==='dry'||id==='wrongHome'||id==='wrongCastle'){
    sound.effect('warn')
    hintUntil=visit.time+3
    return
  }
  visit.last=id
  visit.since=0
  if(id==='horn'||id==='answer'||id==='lastHorn') sound.honk()
  else if(id==='wiper')sound.effect('wiper')
  else if(id==='cloud'||id==='wheels')sound.effect('roll')
  else if(id==='tap1'||id==='tap2')sound.effect('drop')
  else if(id==='testCube')sound.effect('jump')
  else sound.effect('yes')
  if(id==='hills'||id==='cotton')visit.path=id
  if(id==='hand'||id==='returnHat')visit.help=id
  if(/^take[123]$/.test(id)){visit.held=Number(id.slice(-1));xrCarry=side}
  if(/^place[123]$/.test(id)){visit.placed=Number(id.slice(-1));visit.held=0;xrCarry=undefined}
  if(id==='goodbye'){finish();return}
  const target=next[id]
  if(target)showBeat(target)
}

function syncTargets(ids:string[],wait:number){
  if(currentControls.join(',')!==ids.join(',')){
    currentControls=ids
    for(const [id,btn] of ui)if(!ids.includes(id)){btn.remove();ui.delete(id)}
    for(const id of ids)if(!ui.has(id)){
      const [glyph,label]=actionInfo(id)
      const button=document.createElement('button')
      button.className='target'
      button.dataset.action=id
      button.setAttribute('aria-label',label)
      hotspot.append(button)
      icon(button,glyph)
      button.addEventListener('click',()=>act(id))
      ui.set(id,button)
    }
  }
  if (visit.immersive || picking==='glow') { hotspot.hidden=true;return }
  hotspot.hidden=false
  for(const [id,button] of ui){
    const spot=world.spots.get(id)
    if(!spot){button.hidden=true;continue}
    button.hidden=false
    worldMarker.copy(spot).project(camera)
    const x=(worldMarker.x*.5+.5)*sizes.width
    const y=(.5-worldMarker.y*.5)*sizes.height
    const boundedX=T.MathUtils.clamp(x,33,sizes.width-33)
    const boundedY=T.MathUtils.clamp(y,39,sizes.height-(sizes.height<340?46:81))
    button.style.left=boundedX+'px'
    button.style.top=boundedY+'px'
    button.classList.toggle('soft',!visit.hint&&visit.elapsed-wait<3.8)
    const retry=adventure()?.available().find(item=>item.id===id)?.retry
    button.classList.toggle('guided',visit.hint&&!retry&&!['dry','wrongCastle','wrongHome'].includes(id))
  }
}
start.onclick=begin
function refreshXRButtons(){
  const capable=xrSuitable||xrSeen
  questButton.disabled=!capable||enteringXR||changingLevel
  start.disabled=changingLevel
  returnVR.hidden=!capable||visit.immersive||visit.menu
  enterVR.hidden=returnVR.hidden||paused||ended
  returnVR.disabled=enterVR.disabled=enteringXR
}

async function enterImmersive(){
  if((!xrSuitable&&!xrSeen)||enteringXR||changingLevel||visit.immersive)return
  enteringXR=true
  refreshXRButtons()
  returnStatus.hidden=true
  void sound.unlock().catch(()=>{})
  try {
    await xr.enter()
    query('#xr-status').textContent='Наводи курком. Стиком можно поворачиваться.'
  } catch (error){
    const reason='Не удалось войти в VR. Закройте системное меню и нажмите ещё раз.'
    if(visit.menu)query('#xr-status').textContent=reason
    else{
      if(!paused)pause(true)
      returnStatus.textContent=reason
      returnStatus.hidden=false
    }
    if(isQA)console.warn(error)
  } finally {
    enteringXR=false
    refreshXRButtons()
  }
}
questButton.onclick=returnVR.onclick=enterVR.onclick=enterImmersive
xr.onSession=active=>{
  visit.immersive=active
  xrObscured=false
  if(active){
    xrSeen=true
    if(visit.menu)begin()
    else if(paused)pause(false)
  }else{
    if(!visit.menu&&!ended)pause(true)
    requestAnimationFrame(resize)
  }
  refreshXRButtons()
}
xr.onVisibility=visible=>{
  xrObscured=!visible
  pointerActive=false
  sound.suspend(paused||xrObscured)
}
xr.pickObject=(ray,near)=>world.props.hit(ray,currentControls,near)
xr.onSelect=act
xr.onTracking=(side,type)=>{ if(isQA)tracking.push({side,type}) }
xr.onTurn=(side,degrees,source)=>{if(isQA)turns.push({side,degrees,source})}
pauseButton.onclick=()=>pause(!paused)
hintButton.onclick=hint
soundButton.onclick=toggleMute
const originalTitle=query('.titlecard h1').innerHTML
const originalSections=[...document.querySelectorAll('.chapter')].map(el=>({name:el.lastElementChild!.textContent!,glyph:(el.firstElementChild as HTMLElement).dataset.icon!}))
function paintLevel(){
  const info=levelInfo(level), game=adventure()
  document.title='Уровень '+level+' · '+info.name
  query('#level-number').textContent='УРОВЕНЬ '+level
  query('#brand-name').textContent=game?'ЦИФРОВОЙ ЦИРК':'ПОМНИ И ГАММИГУ'
  query('.titlecard').classList.toggle('adventure-title',Boolean(game))
  if(game)query('.titlecard h1').textContent=info.name
  else query('.titlecard h1').innerHTML=originalTitle
  query('.titlecard > p').textContent=game?'Цифровой цирк':'Помни и Гаммигу'
  document.querySelectorAll('.chapter').forEach((el,i)=>{
    const span=el.firstElementChild as HTMLElement
    el.lastElementChild!.textContent=game?.chapter.scenes[i].name??originalSections[i].name
    icon(span,game?sceneIcons[game.chapter.id][i]:originalSections[i].glyph)
    el.classList.toggle('current',i===0)
    el.classList.remove('done')
  })
}
function titleScreen(){
  visit.menu=true
  visit.beat='pedestal'
  title.hidden=false
  modal.hidden=credits.hidden=tag.hidden=speech.hidden=cue.hidden=true
  app.classList.remove('in-game')
  paused=ended=false
  world.reset()
  sound.stopVoice();sound.stopPreview();sound.suspend(false)
  blankNote()
  hintButton.disabled=pauseButton.disabled=true
  paintLevel()
  refreshXRButtons()
}
function openLevels(){
  if(!visit.menu&&!paused&&!ended)pause(true)
  levelList.replaceChildren()
  for(const item of levels){
    const button=document.createElement('button')
    button.type='button'
    button.className='level-tile'
    button.dataset.level=String(item.id)
    button.style.setProperty('--level-color',item.color)
    button.setAttribute('aria-pressed',String(item.id===level))
    const marker=document.createElement('span'), name=document.createElement('span'), number=document.createElement('span')
    marker.className='level-glyph'
    icon(marker,item.icon,'#3b283e')
    number.className='level-tile-number'
    number.textContent=String(item.id)
    name.className='level-tile-name'
    name.textContent=item.name
    button.append(marker,number,name)
    if(progress.completed.has(item.id)){
      const done=document.createElement('span')
      done.className='level-done'
      done.setAttribute('aria-label','Пройден')
      icon(done,'check')
      button.append(done)
    }
    button.onclick=()=>void chooseLevel(item.id,false)
    levelList.append(button)
  }
  levelError.hidden=true
  picker.hidden=false
}
async function chooseLevel(id:LevelId,play:boolean){
  if(changingLevel)return
  if(id!==level){
    changingLevel=true
    refreshXRButtons()
    try {
      const replacement=await openWorld(id)
      const previous=adventure()
      if(previous)previous.dispose()
      else{
        world.props.dispose()
        const {releaseObjects}=await import('./adventure-stage')
        releaseObjects(scene)
      }
      scene=replacement.scene
      world=replacement.world
      scene.add(rig)
      xr.attach(scene)
      currentControls=[]
      ui.clear();hotspot.replaceChildren()
      hovered=[];announcedHover.clear()
      level=id
      resize()
    }catch(error){
      console.error(error)
      openLevels()
      levelError.textContent='Не удалось открыть уровень. Попробуйте ещё раз.'
      levelError.hidden=false
      return
    }finally{
      changingLevel=false
      refreshXRButtons()
    }
  }
  progress.selected=id
  writeProgress(progress)
  const url=new URL(location.href)
  url.searchParams.set('level',String(id))
  history.replaceState(null,'',url)
  picker.hidden=true
  paintLevel()
  if(play)begin()
  else titleScreen()
}
async function nextLevel(){const next=following();if(next)await chooseLevel(next,true)}
paintLevel()
query<HTMLButtonElement>('#level-menu').onclick=openLevels
query<HTMLButtonElement>('#pause-levels').onclick=openLevels
query<HTMLButtonElement>('#close-levels').onclick=()=>{picker.hidden=true}
query<HTMLButtonElement>('#continue').onclick=()=>pause(false)
query<HTMLButtonElement>('#replay').onclick=()=>{if(ended&&!visit.immersive)titleScreen();else begin()}
nextButton.onclick=()=>void nextLevel()
query<HTMLButtonElement>('#credit-button').onclick=()=>{credits.hidden=false}
query<HTMLButtonElement>('#credit-close').onclick=()=>{credits.hidden=true}
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return
  if(!picker.hidden)picker.hidden=true
  else if(!visit.menu&&!ended)pause(!paused)
})
start.disabled=false
const updateSupport=async()=>{
  xrSuitable=await xr.available()
  refreshXRButtons()
  questButton.classList.toggle('primary',xrSuitable)
  questButton.classList.toggle('secondary',!xrSuitable)
  start.classList.toggle('primary',!xrSuitable)
  start.classList.toggle('secondary',xrSuitable)
  query('#xr-status').textContent=xrSuitable?'Используй левую и правую руки или оба контроллера.':'VR доступен в Meta Quest Browser.'
}
void updateSupport()
window.addEventListener('pageshow',()=>void updateSupport())

function poseKey(beat:Beat){
  if(['pedestal','lookout'].includes(beat))return 'gate'
  if(beat==='door'||(beat==='horn'&&visit.elapsed<1.93))return 'entry'
  if(['horn','ribbon','go'].includes(beat))return 'cab'
  if(['help','village','spare','cloud','wheels','tail'].includes(beat))return 'backstage'
  if(['signal','launch'].includes(beat))return 'jump'
  if(['portal','goodbye'].includes(beat))return 'portal'
  if(beat==='slide')return 'transfer'
  return String(story[beat].scene)+'/wide'
}
function tick(now:number,frame?:XRFrame){
  const interval=lastNow ? now-lastNow : 0
  lastNow=now
  const dt=Math.min(.45,Math.max(0,interval/1000))
  renderNow+=dt
  const playing=!paused&&!ended&&!xrObscured&&!changingLevel
  if(playing){
    visit.time+=dt
    visit.elapsed+=dt
    visit.since+=dt
  }
  const game=adventure()
  if(game&&playing&&!visit.menu&&game.advanceRoom(visit.since)){
    chapterMark[game.section]=performance.now()-startedAt
    fadeStart=visit.time
    showAdventureBeat()
  }
  const step=sceneStep(), key=storyKey()
  if(!visit.menu&&playing){
    const voiceDelay=game?.beat.voiceDelay??(visit.beat==='signal'?1.9:visit.beat==='goodbye'?1.53:visit.beat==='ribbon'?1.47:.32)
    if(voicePlayed!==key&&visit.elapsed>voiceDelay){
      voicePlayed=key
      sound.line(key)
      if(game?.chapter.id===9&&game.beat.end)sound.honk(true,1.7,.44)
      else if(game)levelSound(game.beat.cue)
    }
    const run=queued.filter(item=>item.at<=visit.time&&item.beat===visit.beat)
    queued=queued.filter(item=>item.at>visit.time&&item.beat===visit.beat)
    run.forEach(item=>item.play())
    if(game?.beat.end&&ready(step))finish()
    if(!game&&visit.beat==='launch'&&ready(step))showBeat('tap1')
    if(!game&&visit.beat==='slide'&&ready(step))showBeat('cloud')
    if(!note.hidden&&visit.time>noteUntil)blankNote()
  }
  const ids=visit.menu||ended||!playing||!ready(step)?[]:step.actions
  const idle=visit.time-idleAt-(step.wait??0)
  visit.hint= !visit.menu&&playing&&(idle>4.5||visit.time<hintUntil)
  world.update(visit,playing?dt:0)
  if(visit.immersive){
    camera.position.set(0,0,0)
    camera.quaternion.identity()
    xr.update(frame,world.xrAnchor,world.xrYaw,game?level+'/'+game.section:poseKey(visit.beat),renderNow,ids.map(id=>{
      const [glyph,label]=actionInfo(id)
      return {id,icon:glyph,label,at:world.spots.get(id)!}
    }),settingsMuted,paused,ended,Boolean(following()))
    const carry=xrCarry && xr.carryPosition(xrCarry)
    if(carry&&'carry' in world)world.carry(visit.held,carry)
  }else{
    if(visit.menu||interval===0) {camera.position.copy(world.cameraAt);cameraAim.copy(world.cameraLook)}
    else{
      const rate=1-Math.exp(-dt*4.9)
      camera.position.lerp(sideShot&&visit.beat==='ribbon'?v(4.45,2.58,3.55):world.cameraAt,rate)
      cameraAim.lerp(world.cameraLook,rate)
    }
    camera.lookAt(cameraAim)
    camera.updateMatrixWorld(true)
  }
  syncTargets(ids,step.wait??0)
  let nextHover:string[]=[]
  if(picking==='glow'&&playing&&!visit.menu){
    if(visit.immersive)nextHover=xr.objectHover
    else if(pointerActive){
      aimRay.setFromCamera(pointer,camera)
      const id=world.props.hit(aimRay.ray,ids)
      if(id)nextHover=[id]
    }
  }
  if(hovered[0]!==nextHover[0])hoverStarted=visit.time
  hovered=nextHover
  renderer.domElement.style.cursor=!visit.immersive&&hovered.length?'pointer':'default'
  const fresh=hovered.find(id=>!announcedHover.has(id))
  if(fresh&&visit.time-hoverStarted>.085&&visit.time-lastPreview>.38){
    const prop=world.props.detail(fresh)
    if(prop){sound.preview(prop.sound);lastPreview=visit.time;announcedHover.add(fresh)}
  }
  if(visit.time-hoverStarted>.18)for(const id of announcedHover)if(!hovered.includes(id))announcedHover.delete(id)
  const suggested=game&&picking==='glow'&&visit.hint?game.available().filter(item=>!item.retry).map(item=>item.id):[]
  world.props.update([...new Set([...hovered,...suggested])],visit.time)
  const d=visit.time-fadeStart
  fade.style.opacity=visit.immersive||fadeStart<0||d>.75?'0':String(Math.max(0,.75-d))
  if(playing&&!visit.menu)sound.update(visit.time,world.speed,visit.beat==='signal'||game?.beat.cue==='music',step.scene)
  renderer.render(scene,camera)
  if(isQA && interval>0){
    const info=renderer.info.render
    frames.push({ms:interval,calls:info.calls,triangles:info.triangles,t:visit.time})
    if(frames.length>36000)frames.splice(0,1000)
  }
  if(!game&&!visit.immersive&&!low&&!isQA&&playing&&story[visit.beat].scene===1){
    autoPerf=autoPerf*.985+interval*.015
    if(autoPerf>29&&renderer.getPixelRatio()>.72){renderer.setPixelRatio(Math.max(.72,renderer.getPixelRatio()-.15));resize();autoPerf=19}
  }
}
renderer.setAnimationLoop(tick)

if(isQA){
  const gl=renderer.getContext()
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  Object.assign(window,{
    pomniQA:{
      get level(){return level},get section(){return sceneStep().scene},get flags(){return [...adventure()?.flags??[]]},get hinted(){return visit.hint},
      get beat(){return storyKey()},get ended(){return ended},get chapterMark(){return [...chapterMark]},
      get fps(){return [...frames]},get events(){return [...events]},get tracking(){return [...tracking]},get turns(){return [...turns]},get yaw(){return rig.rotation.y},
      get elapsed(){return visit.elapsed},get paused(){return paused},get immersive(){return visit.immersive},get xrTargets(){return xr.testTargets()},
      get dpr(){return renderer.getPixelRatio()},get stageSize(){return [renderer.domElement.width,renderer.domElement.height]},
      get renderer(){return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)},
      get picking(){return picking},get hover(){return hovered},get preview(){return sound.lastPreview},
      get directTargets(){return currentControls.map(id=>{
        const prop=world.props.detail(id)
        const p=prop?.at.clone().project(camera)
        return {id,p:p?[(p.x*.5+.5)*sizes.width,(.5-p.y*.5)*sizes.height]:undefined}
      })},
      get wristGap(){return world.actor.wristGap},get placement(){return 'placement' in world?world.placement():undefined},
      get rig(){return {bones:world.actor.bones,clips:world.actor.clips,skin:Boolean(world.actor.skin.geometry.attributes.skinWeight),colors:Boolean(world.actor.skin.geometry.attributes.color)}},
    },
  })
}
