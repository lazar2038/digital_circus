import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const launchArgs=['--no-sandbox']
if(process.env.SOFTWARE==='1')launchArgs.push('--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader')
const browser=process.env.CDP?await chromium.connectOverCDP(process.env.CDP):await chromium.launch({executablePath:process.env.CHROME,args:launchArgs})
const ctx=await browser.newContext({viewport:{width:960,height:640}})
const page=await ctx.newPage()
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
await page.addInitScript({content:await readFile('node_modules/iwer/build/iwer.min.js','utf8')})
await page.addInitScript(()=>{
  const setup=()=>{
    if(globalThis.questDevice||!globalThis.IWER)return
    const {XRDevice,metaQuest2}=globalThis.IWER
    globalThis.questDevice=new XRDevice(metaQuest2)
    globalThis.questDevice.installRuntime({forceInstall:true,polyfillLayers:false})
  }
  setup()
  // Add-init script order is unspecified. This runs before the Vite module at the end of the document.
  document.addEventListener('readystatechange',setup,{once:true})
})
const url=new URL(process.env.GAME_URL??'http://localhost:4173/')
url.searchParams.set('qa','')
url.searchParams.set('quality','low')
await page.goto(url.toString())
await page.locator('#quest:enabled').waitFor({timeout:20000})
await page.click('#quest')
await page.waitForFunction(()=>window.pomniQA.immersive)
async function aim(id,side,mode){
  await page.waitForFunction(id=>window.pomniQA.xrTargets.some(target=>target.id===id),id,{timeout:25000})
  await page.waitForTimeout(610)
  return await page.evaluate(({id,side,mode})=>{
    const device=window.questDevice
    device.primaryInputMode=mode
    const input=mode==='hand'?device.hands[side]:device.controllers[side]
    input.connected=true
    const target=window.pomniQA.xrTargets.find(target=>target.id===id).center
    // Tracking coordinates of a local reference space still use IWER's world-aligned axes.
    const x=side==='left'?-.24:.24,z=-.16
    const y=(device.headsetPosition?.y??1.6)-.25
    input.position.set(x,y,z)
    const centerY=target[1]+(device.headsetPosition?.y??1.6)
    let dx=target[0]-x,dy=centerY-y,dz=target[2]-z
    const length=Math.hypot(dx,dy,dz)
    dx/=length; dy/=length; dz/=length
    input.quaternion.set(dy,-dx,0,1-dz).normalize()
    return {target,position:[x,y,z]}
  },{id,side,mode})
}
async function select(id, side, mode='controller', changes=true) {
  const from=await page.evaluate(()=>window.pomniQA.beat)
  const pose=await aim(id,side,mode)
  await page.evaluate(({side,mode})=>{
    const d=window.questDevice
    if(mode==='hand')d.hands[side].updatePinchValue(1)
    else d.controllers[side].updateButtonValue('trigger',1)
  },{side,mode})
  await page.waitForTimeout(140)
  await page.evaluate(({side,mode})=>{
    const d=window.questDevice
    if(mode==='hand')d.hands[side].updatePinchValue(0)
    else d.controllers[side].updateButtonValue('trigger',0)
  },{side,mode})
  if(changes) {
    try {await page.waitForFunction(step=>window.pomniQA.beat!==step,from,{timeout:3300})}
    catch (error){throw new Error('XR input '+mode+' '+side+' '+id+' from '+from+' '+JSON.stringify(pose),{cause:error})}
  }
}
async function turn(side) {
  await page.evaluate(side=>{
    const device=window.questDevice
    device.primaryInputMode='controller'
    const controller=device.controllers[side]
    controller.connected=true
    controller.position.set(side==='left'?-.24:.24,1.35,-.16)
    controller.quaternion.set(Math.sin(Math.PI/6),0,0,Math.cos(Math.PI/6))
    controller.updateButtonValue('trigger',1)
  },side)
  await page.waitForTimeout(150)
  await page.evaluate(side=>window.questDevice.controllers[side].updateButtonValue('trigger',0),side)
  await page.waitForTimeout(570)
}

try {
  const path=[
    'pedestal','lookout','door','horn','ribbon','go','survey','trail','bend','cotton','wiper','syrupAgain','bridge','tankMark','hat','rail','catch',
    'cloud','wheels','support','tail','hand','village','spare','testCube','take1','place1','reflect','mirror','take2','place2','board','take3','place3','suspension',
    'answer','tap1','tap2','gateSign','mountCastle','homeSign','mountHome','princess','pourCastle','home','waveVillage','lastHorn','goodbye',
  ]
  const facing=await page.evaluate(()=>window.pomniQA.yaw)
  await turn('left')
  assert(Math.abs(await page.evaluate(()=>window.pomniQA.yaw)-facing-Math.PI/6)<.0001)
  await turn('right')
  assert(Math.abs(await page.evaluate(()=>window.pomniQA.yaw)-facing)<.0001)
  assert.deepEqual(await page.evaluate(()=>window.pomniQA.turns),[
    {side:'left',degrees:30,source:'trigger'},{side:'right',degrees:-30,source:'trigger'},
  ])
  await page.evaluate(()=>questDevice.controllers.left.updateAxes('thumbstick',-.96,0))
  await page.waitForTimeout(1010)
  assert(Math.abs(await page.evaluate(()=>window.pomniQA.yaw)-facing-Math.PI/6)<.0001)
  assert.equal(await page.evaluate(()=>window.pomniQA.turns.length),3,'A held stick turns once')
  await page.evaluate(()=>{
    questDevice.controllers.left.updateAxes('thumbstick',0,.95)
    questDevice.controllers.right.updateAxes('thumbstick',.96,0)
  })
  await page.waitForTimeout(650)
  await page.evaluate(()=>{
    questDevice.controllers.left.updateAxes('thumbstick',0,0)
    questDevice.controllers.right.updateAxes('thumbstick',0,0)
  })
  assert(Math.abs(await page.evaluate(()=>window.pomniQA.yaw)-facing)<.0001)
  assert.deepEqual(await page.evaluate(()=>window.pomniQA.turns.slice(2)),[
    {side:'left',degrees:30,source:'stick'},{side:'right',degrees:-30,source:'stick'},
  ])
  await select('xrMute','left','controller',false)
  await select('xrPause','right','controller',false)
  await select('xrResume','left','controller',false)
  const all=process.env.FULL_XR==='1'
  if(process.env.GLOW==='1'){
    await select('xrMode','right','controller',false)
    await page.waitForFunction(()=>window.pomniQA.picking==='glow')
  }
  for(let i=0;i<(all?path.length:4);i++){
    const hand=i%2===0?'left':'right'
    const mode=i%4<2?'controller':'hand'
    await select(path[i],hand,mode,path[i]!=='goodbye')
    if(i===1){
      await page.evaluate(()=>questDevice.activeSession.end())
      await page.waitForFunction(()=>!pomniQA.immersive&&pomniQA.paused)
      const saved=await page.evaluate(()=>[pomniQA.beat,pomniQA.elapsed])
      await page.waitForTimeout(410)
      assert.deepEqual(await page.evaluate(()=>[pomniQA.beat,pomniQA.elapsed]),saved)
      await page.locator('#return-vr:enabled').click()
      await page.waitForFunction(()=>pomniQA.immersive&&!pomniQA.paused)
      assert.equal(await page.evaluate(()=>pomniQA.beat),saved[0])
      console.log('XR resumed at',saved[0])
    }
    if(i%5===4)console.log('XR',i+1,path[i])
  }
  if(all)await page.waitForFunction(()=>window.pomniQA.ended)
  const outcome=await page.evaluate(()=>({beat:window.pomniQA.beat,ended:window.pomniQA.ended,tracking:window.pomniQA.tracking,turns:window.pomniQA.turns,events:window.pomniQA.events,renderer:window.pomniQA.renderer}))
  for(const type of ['hand','controller'])for(const side of ['left','right'])assert(outcome.tracking.some(item=>item.side===side&&item.type===type),type+' '+side)
  assert.deepEqual(errors,[])
  await select('xrExit','right','controller',false)
  await page.waitForFunction(()=>!window.pomniQA.immersive)
  await writeFile(process.env.REPORT??'screenshots/quest-emulator.json',JSON.stringify(outcome,null,2)+'\n')
  console.log(JSON.stringify(outcome,null,2))
} catch(error){
  console.error(errors)
  console.error(await page.evaluate(()=>({beat:window.pomniQA?.beat,tracking:window.pomniQA?.tracking,events:window.pomniQA?.events, targets:window.pomniQA?.xrTargets, position:window.questDevice?.headsetPosition})))
  throw error
} finally {
  await ctx.close()
  await browser.close()
}
