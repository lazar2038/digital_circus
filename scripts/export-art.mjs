import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const browser = process.env.CDP
  ? await chromium.connectOverCDP(process.env.CDP)
  : await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
const context = await browser.newContext()
const page = await context.newPage()
try{
  const url = new URL(process.env.ART_URL ?? 'http://localhost:4174/')
  await page.route(url.href, route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>GLB export</title>'}))
  await page.goto(url.href)
  for(const name of ['gummigoo','gangle','ragatha','loolilalu','truck-cherry','truck-syrup','truck-spare']){
    const transfer = await page.evaluate(async name => {
      const { makeArt } = await import('/src/art-export.ts')
      const blob = new Blob([await makeArt(name)],{type:'model/gltf-binary'})
      return await new Promise(resolve => {
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result)
        reader.readAsDataURL(blob)
      })
    },name)
    const data=Buffer.from(transfer.split(',')[1],'base64')
    await writeFile('art/'+name+'.glb',data)
    console.log(name,data.length)
  }
}finally{
  await context.close()
  await browser.close()
}
