import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'

const width = Number(process.env.WIDTH ?? 1366)
const height = Number(process.env.HEIGHT ?? 768)
const base = process.env.GAME_URL ?? 'http://localhost:4173/'
const paced = process.env.PACE==='story'?'story':Number(process.env.PACE ?? 0)
const software = process.env.SOFTWARE === '1'
const screenshots = process.env.SCREENSHOTS === '1'
const lone = process.env.DRAW_ONLY === '1'
const lateral = process.env.SIDE === '1'
const glowMode = process.env.GLOW === '1'
const mode = process.env.ROUTE ?? 'both'
const report = process.env.REPORT ?? 'screenshots/verification.json'
const browser = process.env.CDP
  ? await chromium.connectOverCDP(process.env.CDP)
  : await chromium.launch({ executablePath: process.env.CHROME, args: software ? ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--no-sandbox'] })
await mkdir('screenshots', { recursive: true })
const byId = id => '[data-action="'+id+'"]'
const routeFor = route => [
  'pedestal','lookout','door','horn','ribbon','go','survey','dry','trail','bend',route,route==='hills'?'bump':'wiper','syrupAgain','bridge','tankMark','hat','rail','catch',
  'cloud','wheels','support','tail',route==='hills'?'returnHat':'hand','village','spare','testCube','take1','place1','reflect','mirror','take2','place2','board',
  'take3','place3','suspension','answer','tap1','tap2','wrongHome','gateSign','mountCastle','wrongCastle','homeSign','mountHome','princess','pourCastle','home','waveVillage','lastHorn','goodbye',
]

async function run(route, touch, shots) {
  const viewport = touch ? {width: 844,height: 390} : {width,height}
  const ctx=await browser.newContext({viewport,deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url())})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  const url=new URL(base)
  url.searchParams.set('qa','')
  if(lateral)url.searchParams.set('angle','side')
  if(software || process.env.QUALITY==='low')url.searchParams.set('quality','low')
  page.setDefaultTimeout(30000)
  await page.goto(url.toString())
  await page.waitForFunction(()=>Boolean(window.pomniQA),null,{timeout:30000})
  await page.waitForTimeout(800)
  assert(await page.locator('.bottom-bar .toolbar').isVisible())
  const device=await page.evaluate(()=>({
    browser:navigator.userAgent,renderer:window.pomniQA.renderer,rig:window.pomniQA.rig,
    initialBytes: performance.getEntriesByType('resource').reduce((n,r)=>n+r.encodedBodySize,performance.getEntriesByType('navigation')[0].encodedBodySize),
    transfers: performance.getEntriesByType('resource').map(r=>[new URL(r.name).pathname,r.encodedBodySize]),
    canvas:window.pomniQA.stageSize,deviceDPR:devicePixelRatio,renderDPR:window.pomniQA.dpr,
  }))
  assert(device.rig.bones>=16 && device.rig.skin && device.rig.colors && device.rig.clips.includes('Blink'))
  if(touch){
    await page.addStyleTag({content: '.speech,.scene-tag{visibility:hidden} .chapter>span:last-child{font-size:0}'})
  }
  const click=async selector=>{
    const item=page.locator(selector)
    if(selector.startsWith('[data-action')){
      const box=await item.boundingBox()
      assert(box)
      const x=box.x+box.width/2, y=box.y+box.height/2
      if(touch)await page.touchscreen.tap(x,y)
      else await page.mouse.click(x,y)
    } else if(touch) await item.tap()
    else await item.click()
  }
  if(glowMode)await click('.titlecard [data-picking=glow]')
  if(touch)await click('#sound')
  await click('#start')
  const playStart=performance.now()
  let perfStart=0
  let chaseMeasure
  let wristGap
  let lastInput=performance.now()
  const testInput=async id=>{
    const target=page.locator(byId(id))
    if(glowMode)await page.waitForFunction(id=>window.pomniQA.directTargets.some(t=>t.id===id),id)
    else await target.waitFor({state:'visible'})
    const chapter=await page.locator('.chapter.current').evaluate(el=>[...el.parentElement.children].indexOf(el))
    const pace=paced==='story'?[9600,11100,14600,11800,7200][chapter]:paced
    let wait = Math.max(320,pace-(performance.now()-lastInput))
    if(shots&&id==='horn')wait=Math.max(900,wait)
    if(touch||paced||wait>330)await page.waitForTimeout(wait)
    const placement=await page.evaluate(()=>window.pomniQA.placement)
    assert.deepEqual(placement.intersections,[], 'Character intersects a vehicle at '+id)
    if(placement.role==='seat'){
      assert(placement.local[0]>.40&&placement.local[0]<.78,'Passenger stays on the seat at '+id)
      assert(placement.bones.shoe_l[1]>1.07&&placement.bones.shoe_r[1]>1.07,'Feet clear the footwell at '+id)
    }
    const count=await page.evaluate(()=>window.pomniQA.events.length)
    for(let retry=0;retry<4;retry++){
      if(glowMode){
        const canvas=await page.locator('.viewport canvas').boundingBox()
        const point=await page.evaluate(id=>window.pomniQA.directTargets.find(t=>t.id===id)?.p,id)
        assert(point&&canvas)
        const [x,y]=point
        assert(x>=0&&x<canvas.width&&y>=0&&y<canvas.height,`Action ${id} outside view at ${point}`)
        if(touch)await page.touchscreen.tap(canvas.x+x,canvas.y+y)
        else {
          let hit=false
          for(const [dx,dy] of [[0,0],[12,0],[-12,0],[0,12],[0,-12],[25,0],[-25,0],[0,25],[0,-25]]){
            await page.mouse.move(canvas.x+x+dx,canvas.y+y+dy)
            await page.waitForTimeout(145)
            hit=await page.evaluate(id=>window.pomniQA.hover.includes(id),id)
            if(hit){await page.mouse.down();await page.mouse.up();break}
          }
          assert(hit,`Hover missed ${id}`)
        }
      }else await click(byId(id))
      await page.waitForTimeout(55)
      if(await page.evaluate(()=>window.pomniQA.events.length)>count)break
      await page.waitForTimeout(200)
    }
    assert.equal(await page.evaluate(()=>window.pomniQA.events.length),count+1,'Activation '+id)
    if(!touch&&paced===0)await page.waitForTimeout(225)
    lastInput=performance.now()
  }
  try {
    for(const id of routeFor(route)){
      if(id==='pedestal'&&touch){
        await click('#pause')
        const was=await page.evaluate(()=>window.pomniQA.elapsed)
        await page.waitForTimeout(500)
        assert.equal(await page.evaluate(()=>window.pomniQA.elapsed),was)
        await click('#continue')
        await click('#hint')
        assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
      }
      if(id==='survey'){
        const limit=await page.evaluate(()=>window.pomniQA.fps.length)
        perfStart=limit
      }
      if(id==='catch'){
        const begin=performance.now()
        const collected=await page.evaluate(n=>window.pomniQA.fps.slice(n),perfStart)
        const elapsed=collected.reduce((m,f)=>m+f.ms,0)
        if(!touch&&elapsed<33200)await page.waitForTimeout(33200-elapsed)
        const frames=(await page.evaluate(n=>window.pomniQA.fps.slice(n),perfStart))
        let ts=0
        const tested=frames.filter(f=>{ts+=f.ms;return ts>=2000&&ts<=33150})
        if(!touch)assert(tested.reduce((m,f)=>m+f.ms,0)>=30000)
        const sorted=tested.map(f=>f.ms).sort((a,b)=>a-b)
        const percentile=p=>Number(sorted[Math.floor(p*(sorted.length-1))]?.toFixed(2))
        chaseMeasure={
          duration:Number((tested.reduce((m,f)=>m+f.ms,0)/1000).toFixed(2)), n:tested.length,
          medianMs:percentile(.5),p95Ms:percentile(.95),
          maxCalls:Math.max(...tested.map(f=>f.calls)),maxTriangles:Math.max(...tested.map(f=>f.triangles)),
          fullChaseMaxCalls:Math.max(...frames.map(f=>f.calls)),fullChaseMaxTriangles:Math.max(...frames.map(f=>f.triangles)),
          overhead:Number((performance.now()-begin).toFixed(1)),
        }
        if(lone)break
      }
      await testInput(id)
      if(id==='horn'){
        await page.waitForTimeout(530)
        wristGap=await page.evaluate(()=>window.pomniQA.wristGap)
        assert(Number.isFinite(wristGap)&&wristGap<.075,'Wrist-to-horn gap '+wristGap)
        if(shots)await page.screenshot({path:lateral?'screenshots/rig-side.png':'screenshots/01-cab.png'})
        if(lateral)break
      }
      if(shots&&id==='tankMark'){
        await page.waitForTimeout(6650)
        await page.screenshot({path:'screenshots/02-chase.png'})
      }
      if(shots&&id==='tail'){
        await page.waitForTimeout(2250)
        await page.screenshot({path:'screenshots/03-backstage.png'})
      }
    }
    if(lateral)return {wristGap,device}
    if(!lone){
      await page.waitForFunction(()=>window.pomniQA.ended)
      const inGame=await page.evaluate(()=>({events:window.pomniQA.events, marks:window.pomniQA.chapterMark}))
      assert.deepEqual(inGame.events.map(event=>event.id),routeFor(route))
      assert.equal(inGame.marks.length,6)
      const sections=inGame.marks.slice(1).map((mark,i)=>Number(((mark-inGame.marks[i])/1000).toFixed(2)))
      await click('#credit-button')
      assert(await page.locator('#credits').isVisible())
      await click('#credit-close');await click('#replay');await click('#start')
      if(glowMode)await page.waitForFunction(()=>window.pomniQA.directTargets.some(t=>t.id==='pedestal'))
      else await page.locator(byId('pedestal')).waitFor({state:'visible'})
      assert.equal(await page.evaluate(()=>window.pomniQA.ended),false)
      assert.deepEqual(errors,[])
      return {route,touch,picking:glowMode?'glow':'circles',viewport,device,sections,wristGap,total:Number((inGame.marks.at(-1)/1000).toFixed(2)),actions:inGame.events.length,chaseMeasure,errors}
    }
    assert.deepEqual(errors,[])
    return {route,touch,viewport,device,chaseMeasure,seconds:Number(((performance.now()-playStart)/1000).toFixed(2)),errors}
  } catch(error) {
    console.error('State',await page.evaluate(()=>({beat:window.pomniQA?.beat,elapsed:window.pomniQA?.elapsed,events:window.pomniQA?.events.slice(-3)})),errors)
    await page.screenshot({path:'screenshots/failure.png'})
    throw error
  } finally {await ctx.close()}
}
try {
  const results=[]
  if(mode!=='cotton') {results.push(await run('hills',false,screenshots));console.log(JSON.stringify(results.at(-1),null,2))}
  if(mode!=='hills'&&!lone){results.push(await run('cotton',true,false));console.log(JSON.stringify(results.at(-1),null,2))}
  await writeFile(report,JSON.stringify(results,null,2)+'\n')
} finally {await browser.close()}
