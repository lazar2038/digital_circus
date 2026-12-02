import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

import { plan, touchVariant } from './campaign-paths.mjs'

const pace={1:[75,110,105,170,80],2:[70,112,115,122,109],3:[75,120,115,140,90],4:[70,110,105,175,80],
  5:[60,120,100,145,85],6:[70,120,120,140,90],7:[80,105,125,125,105],8:[85,115,130,135,105],9:[85,135,135,110,105]}
const portraits={1:['markedFan',false],3:['lampReveal',false],4:['batch',false],5:['inviteRagatha',false],6:['mingBow',false],7:['repeatBoat',false],8:['drawOpen',false],9:['finalStars',true]}
const firstTime=process.env.PACE==='story'
const touch=process.env.TOUCH==='1'
const capture=process.env.SCREENSHOTS
const alternate=process.env.ALTERNATE==='1'
const mode=touch?'touch-glow':'mouse-circles'
const base=process.env.GAME_URL??'http://localhost:4173/'
const timeout=15000
const browser=process.env.CDP?await chromium.connectOverCDP(process.env.CDP):await chromium.launch({args:['--no-sandbox']})
const contextParams=touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1366,height:768}}
const selected=(process.env.LEVELS??'1,3,4,5,6,7,8,9').split(',').map(Number)
const series=process.env.CHAIN==='1'?[[1,2,3],[8,9]]:selected.map(n=>[n])
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,Math.max(0,ms)))
const asUrl=(id)=>{const url=new URL(base);url.searchParams.set('qa','campaign');if(id)url.searchParams.set('level',String(id));return url.toString()}
const errorList=page=>{
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url())})
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  return errors
}
async function click(page,selector){
  if(touch)await page.locator(selector).tap()
  else await page.locator(selector).click()
}
async function use(page,id,circles){
  if(circles){
    const target=page.locator('[data-action="'+id+'"]')
    await target.waitFor({state:'visible',timeout})
    const box=await target.boundingBox()
    assert(box,'Missing circle '+id)
    const x=box.x+box.width/2,y=box.y+box.height/2
    if(touch)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    return
  }
  await page.waitForFunction(id=>window.pomniQA.directTargets.some(t=>t.id===id),id,{timeout})
  const origin=await page.locator('.viewport canvas').boundingBox()
  const point=await page.evaluate(id=>window.pomniQA.directTargets.find(t=>t.id===id)?.p,id)
  assert(origin&&point&&point[0]>=0&&point[0]<origin.width&&point[1]>=0&&point[1]<origin.height,'Offscreen '+id)
  await page.touchscreen.tap(origin.x+point[0],origin.y+point[1])
}
async function chapter(page,id){
  const start=performance.now()
  const shots=portraits[id]
  let chapterIndex=0,actions=0
  for(const scene of plan[id]){
    const sceneStart=performance.now()
    const route=scene.split(' ').filter(id=>!alternate||!['clueWheel','checkBlue','stayShadow'].includes(id))
      .map(id=>alternate&&id==='finalStars'?'finalBell':touch?touchVariant[id]??id:id)
    for(const [index,target] of route.entries()){
      if(firstTime){
        const targetTime=sceneStart+pace[id][chapterIndex]*1000*(index+.80)/route.length
        await sleep(targetTime-performance.now())
      }else if(actions)await sleep(rowWait(id,target))
      const screen=shots&&capture&&!touch&&shots[0]===target
      if(screen&&!shots[1]){
        await page.locator('[data-action="'+target+'"]').waitFor({state:'visible',timeout})
        await page.mouse.move(6,6)
        await sleep(450)
        await page.screenshot({path:capture+'/level-'+id+'.png'})
      }
      const count=await page.evaluate(()=>window.pomniQA.events.length)
      await use(page,target,!touch||id===2)
      await page.waitForFunction(n=>window.pomniQA.events.length===n+1,count,{timeout:4000})
      assert.equal(await page.evaluate(()=>window.pomniQA.events.at(-1)?.id),target)
      if(screen&&shots[1]){
        await page.mouse.move(6,6)
        await sleep(980)
        await page.screenshot({path:capture+'/level-'+id+'.png'})
      }
      actions++
    }
    chapterIndex++
  }
  await page.waitForFunction(()=>window.pomniQA.ended,undefined,{timeout})
  const outcome=await page.evaluate(()=>({marks:window.pomniQA.chapterMark,flags:window.pomniQA.flags,
    complete:JSON.parse(localStorage.getItem('pomni-campaign-v1')).completed,renderer:window.pomniQA.renderer}))
  assert(outcome.complete.includes(id),'Persistence for '+id)
  assert.equal(outcome.marks.length,6,'All five scenes for '+id)
  assert.equal(actions,await page.evaluate(()=>window.pomniQA.events.length))
  const seconds=Number(((performance.now()-start)/1000).toFixed(2))
  const marks=outcome.marks.slice(1).map((m,i)=>Number(((m-outcome.marks[i])/1000).toFixed(2)))
  const row={level:id,mode,pace:firstTime?'scenario-observation':'direct-controls',seconds,actions,marks,flags:outcome.flags,renderer:outcome.renderer}
  console.log(JSON.stringify({level:id,mode:row.mode,seconds:row.seconds,actions:row.actions}))
  return row
}
function rowWait(id,target){
  if(id===2&&target==='catch')return 700
  return 270
}
async function run(ids){
  const context=await browser.newContext(contextParams)
  const page=await context.newPage()
  page.setDefaultTimeout(timeout)
  const errors=errorList(page)
  const rows=[]
  try{
    await page.goto(asUrl(ids[0]))
    await page.waitForFunction(id=>window.pomniQA?.level===id,ids[0])
    if(touch){
      await click(page,'.titlecard [data-picking="glow"]')
      await click(page,'#sound')
      await page.addStyleTag({content:'.speech,.scene-tag,.action-note{visibility:hidden}.chapter>span:last-child{font-size:0}'})
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
    }
    await click(page,'#start')
    if(!firstTime){
      await click(page,'#pause')
      const elapsed=await page.evaluate(()=>pomniQA.elapsed)
      await sleep(300)
      assert.equal(await page.evaluate(()=>pomniQA.elapsed),elapsed)
      await click(page,'#continue')
      await click(page,'#hint')
      await page.waitForFunction(glow=>window.pomniQA.hinted&&(glow||document.querySelector('.target.guided')),touch,{timeout})
    }
    for(const [index,id] of ids.entries()){
      if(index){
        await click(page,'#next-level')
        await page.waitForFunction(id=>window.pomniQA.level===id&&!window.pomniQA.ended,id)
        if(touch&&id===2)throw new Error('Use mouse circles for the campaign chain test')
      }
      rows.push(await chapter(page,id))
    }
    if(!firstTime){
      await click(page,'#pause-levels')
      const tile=page.locator('[data-level="'+ids.at(-1)+'"]')
      await tile.locator('.level-done').waitFor()
      assert.equal(await page.locator('[data-level]').count(),9)
      await click(page,'#close-levels')
      await click(page,'#replay')
      assert(await page.locator('#start').isVisible(),'Level can be replayed')
    }
    assert.deepEqual(errors,[])
    return rows
  }catch(err){
    console.error('Campaign failure',ids,await page.evaluate(()=>({level:window.pomniQA?.level,beat:window.pomniQA?.beat,events:window.pomniQA?.events.slice(-4)})),errors)
    await mkdir('/mnt/data/pomni',{recursive:true})
    await page.screenshot({path:`/mnt/data/pomni/failure-${mode}-${ids.join('-')}.png`}).catch(()=>{})
    throw err
  }finally{await context.close()}
}
async function legacy(){
  const context=await browser.newContext()
  await context.addInitScript(()=>{if(!localStorage.length)localStorage.setItem('pomni-picking','glow')})
  const page=await context.newPage()
  try{
    await page.goto(asUrl())
    await page.waitForFunction(()=>window.pomniQA?.level===2)
    assert.equal(await page.evaluate(()=>window.pomniQA.picking),'glow')
    await click(page,'#level-menu')
    await click(page,'[data-level="1"]')
    await page.waitForFunction(()=>window.pomniQA?.level===1)
    await click(page,'#level-menu')
    assert(await page.locator('[data-level="2"]').isVisible())
    await click(page,'[data-level="2"]')
    await page.waitForFunction(()=>window.pomniQA?.level===2)
    await click(page,'#start')
    await page.waitForFunction(()=>window.pomniQA.directTargets.some(t=>t.id==='pedestal'))
    assert.equal(await page.evaluate(()=>window.pomniQA.picking),'glow')
    return 'Legacy pomni-picking retained and original level 2 opened after selecting level 1'
  }finally{await context.close()}
}
try{
  if(capture)await mkdir(capture,{recursive:true})
  const output=[]
  const parallel=Number(process.env.PARALLEL??2)
  for(let i=0;i<series.length;i+=parallel){
    const runs=await Promise.allSettled(series.slice(i,i+parallel).map(run))
    for(const result of runs)if(result.status==='fulfilled')output.push(...result.value)
    const failed=runs.find(result=>result.status==='rejected')
    if(failed)throw failed.reason
  }
  const result={levels:output,transitions:process.env.CHAIN==='1'?['1 → 2 → 3','8 → 9']:[],legacy:process.env.LEGACY==='1'?await legacy():undefined}
  await writeFile(process.env.REPORT??'screenshots/campaign.json',JSON.stringify(result,null,2)+'\n')
}finally{await browser.close()}
