import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { plan, touchVariant } from './campaign-paths.mjs'

const levels=(process.env.LEVELS??'1,3,4,5,6,7,8,9').split(',').map(Number)
const useChain=process.env.XR_CHAIN==='1'
const paths=useChain?[[8,9]]:levels.map(id=>[id])
const glow=process.env.GLOW==='1'
const base=process.env.GAME_URL??'http://localhost:4173/'
const script=await readFile('node_modules/iwer/build/iwer.min.js','utf8')
const browser=process.env.CDP?await chromium.connectOverCDP(process.env.CDP):await chromium.launch({args:['--no-sandbox']})
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))

async function aim(page,id,side,mode){
  await page.waitForFunction(id=>window.pomniQA.xrTargets.some(target=>target.id===id),id,{timeout:18000})
  await delay(600)
  return await page.evaluate(({id,side,mode})=>{
    const device=window.questDevice
    const target=window.pomniQA.xrTargets.find(task=>task.id===id)
    if(!target)throw Error('Target disappeared '+id)
    device.primaryInputMode=mode
    const input=mode==='hand'?device.hands[side]:device.controllers[side]
    input.connected=true
    const eyeY=device.headsetPosition?.y??1.6
    const x=side==='left'?-.23:.23,y=eyeY-.26,z=-.18
    input.position.set(x,y,z)
    let dx=target.center[0]-x,dy=target.center[1]+eyeY-y,dz=target.center[2]-z
    const length=Math.hypot(dx,dy,dz)
    dx/=length;dy/=length;dz/=length
    input.quaternion.set(dy,-dx,0,1-dz).normalize()
    return target.center
  },{id,side,mode})
}
async function select(page,id,side,mode,game=true){
  const count=await page.evaluate(()=>pomniQA.events.length)
  const at=await aim(page,id,side,mode)
  await page.evaluate(({side,mode})=>{
    const d=questDevice
    if(mode==='hand')d.hands[side].updatePinchValue(1)
    else d.controllers[side].updateButtonValue('trigger',1)
  },{side,mode})
  await delay(135)
  await page.evaluate(({side,mode})=>{
    const d=questDevice
    if(mode==='hand')d.hands[side].updatePinchValue(0)
    else d.controllers[side].updateButtonValue('trigger',0)
  },{side,mode})
  if(game){
    try{await page.waitForFunction(count=>pomniQA.events.length===count+1,count,{timeout:2800})}
    catch(error){throw Error(`${side} ${mode} missed ${id} at ${at}`,{cause:error})}
    assert.equal(await page.evaluate(()=>pomniQA.events.at(-1).id),id)
  }
}
async function stick(page){
  await page.evaluate(()=>{
    questDevice.controllers.left.connected=true
    questDevice.controllers.right.connected=true
    questDevice.controllers.left.updateAxes('thumbstick',-.96,0)
  })
  await delay(830)
  await page.evaluate(()=>{
    questDevice.controllers.left.updateAxes('thumbstick',0,0)
    questDevice.controllers.right.updateAxes('thumbstick',.96,0)
  })
  await delay(600)
  await page.evaluate(()=>questDevice.controllers.right.updateAxes('thumbstick',0,0))
  assert.deepEqual(await page.evaluate(()=>pomniQA.turns),[
    {side:'left',degrees:30,source:'stick'},{side:'right',degrees:-30,source:'stick'},
  ])
}
async function run(ids){
  const context=await browser.newContext({viewport:{width:960,height:640}})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  try{
    await page.addInitScript({content:script})
    await page.addInitScript(()=>{
      const start=()=>{
        if(globalThis.questDevice||!globalThis.IWER)return
        const {XRDevice,metaQuest2}=globalThis.IWER
        globalThis.questDevice=new XRDevice(metaQuest2)
        globalThis.questDevice.installRuntime({forceInstall:true,polyfillLayers:false})
      }
      start()
      document.addEventListener('readystatechange',start,{once:true})
    })
    const url=new URL(base)
    url.searchParams.set('qa','campaign-quest')
    url.searchParams.set('quality','low')
    url.searchParams.set('level',ids[0])
    await page.goto(url.toString())
    await page.locator('#quest:enabled').click()
    await page.waitForFunction(()=>pomniQA.immersive)
    await stick(page)
    if(glow){
      await select(page,'xrMode','right','controller',false)
      await page.waitForFunction(()=>pomniQA.picking==='glow')
    }
    const results=[]
    for(const [index,id] of ids.entries()){
      if(index){
        await select(page,'xrNextLevel','right','controller',false)
        await page.waitForFunction(id=>pomniQA.level===id&&pomniQA.immersive&&!pomniQA.ended,id)
      }
      const start=performance.now()
      let n=0,resumed=false
      for(const scene of plan[id])for(const target of scene.split(' ')){
        const next=glow?touchVariant[target]??target:target
        await select(page,next,n%2===0?'left':'right',n%4<2?'controller':'hand')
        n++
        if(n===2&&index===0){
          await page.evaluate(()=>questDevice.activeSession.end())
          await page.waitForFunction(()=>!pomniQA.immersive&&pomniQA.paused)
          const saved=await page.evaluate(()=>[pomniQA.beat,pomniQA.elapsed])
          await delay(380)
          assert.deepEqual(await page.evaluate(()=>[pomniQA.beat,pomniQA.elapsed]),saved)
          await page.locator('#return-vr').click()
          await page.waitForFunction(()=>pomniQA.immersive&&!pomniQA.paused)
          assert.equal(await page.evaluate(()=>pomniQA.beat),saved[0])
          resumed=true
        }
      }
      await page.waitForFunction(()=>pomniQA.ended)
      const outcome=await page.evaluate(()=>({tracking:pomniQA.tracking,turns:pomniQA.turns,events:pomniQA.events,flags:pomniQA.flags}))
      for(const type of ['hand','controller'])for(const side of ['left','right'])assert(outcome.tracking.some(entry=>entry.type===type&&entry.side===side))
      const summary={level:id,actions:n,seconds:Number(((performance.now()-start)/1000).toFixed(2)),resumed,
        turns:outcome.turns,flags:outcome.flags,picking:glow?'glow':'circles',immersive:true}
      console.log(JSON.stringify({level:id,actions:n,seconds:summary.seconds,resumed}))
      results.push(summary)
    }
    assert.deepEqual(errors,[])
    await select(page,'xrExit','right','controller',false)
    await page.waitForFunction(()=>!pomniQA.immersive)
    return results
  }catch(error){
    console.error('XR campaign failure',ids,await page.evaluate(()=>({level:window.pomniQA?.level,beat:window.pomniQA?.beat,events:window.pomniQA?.events.slice(-4)})),errors)
    throw error
  }finally{await context.close()}
}
try{
  const output=[]
  const parallel=Number(process.env.PARALLEL??3)
  for(let i=0;i<paths.length;i+=parallel){
    const runs=await Promise.allSettled(paths.slice(i,i+parallel).map(run))
    for(const result of runs)if(result.status==='fulfilled')output.push(...result.value)
    const failure=runs.find(result=>result.status==='rejected')
    if(failure)throw failure.reason
  }
  await writeFile(process.env.REPORT??'screenshots/campaign-quest.json',JSON.stringify({levels:output,transition:useChain?'8 → 9':undefined,device:'Meta Quest 2 emulator (IWER)'},null,2)+'\n')
}finally{await browser.close()}
