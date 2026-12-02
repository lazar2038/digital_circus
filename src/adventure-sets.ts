import * as T from 'three'
import { bake, group, mesh, stick, v } from './geometry'
import { makeProp, star } from './adventure-props'
import type { Point,Room } from './levels/types'

const palettes:Record<Room,[string,string,string,string]>={
  ring:['#362b53','#f0b786','#b95272','#ffda9b'],office:['#3b566c','#9aadaf','#6a858b','#d5d5ad'],
  dinner:['#51354d','#cd877d','#be697d','#f4c891'],manor:['#342d4c','#987883','#53517a','#c9a087'],
  stairs:['#252c4b','#5f6985','#494763','#a2b4d0'],parlor:['#44334c','#ad8d90','#825383','#e8b99c'],
  diner:['#5c3d60','#e4af90','#926d9a','#ffce87'],line:['#665061','#bb9e95','#799c9a','#edbb7d'],
  sky:['#282852','#515180','#5a4d7a','#c5b7e6'],field:['#426a74','#83ae8b','#48797b','#efd89c'],
  theater:['#432a4a','#ad6379','#7c365e','#f1b681'],beach:['#648ca0','#edc08f','#71a5b9','#f4ddac'],
  pier:['#4e697e','#a3847c','#48809b','#d6b396'],control:['#4b415e','#a998ae','#67678c','#c6b7e0'],
  fort:['#494267','#b394ba','#7f729c','#eed4bb'],sketch:['#3c4065','#9399b6','#675e9a','#d8c7f2'],
  dark:['#2e2b4a','#626189','#4a3c68','#c99ba8'],memory:['#483658','#84708e','#745b92','#d9b4d1'],
  shelter:['#423555','#836993','#6d5384','#dcaac0'],
}

export function makeSet(parent:T.Object3D,room:Room){
  const root=group(parent), fixed=group(root), decor=group(root)
  const [sky,floor,accent,gold]=palettes[room], shade='#4f4059'
  const box=(ink:string,p:Point,s:Point,r:Point=[0,0,0])=>mesh(fixed,'round',ink,p,s,r)
  const cyl=(ink:string,p:Point,s:Point)=>mesh(fixed,'tube',ink,p,s)
  const orb=(ink:string,p:Point,s:Point)=>mesh(fixed,'ball',ink,p,s)
  const bar=(ink:string,a:Point,b:Point,width=.045)=>stick(fixed,ink,a,b,width,'low')
  const arch=(x:number,y:number,z:number,w:number,h:number,color=gold)=>{
    for(const s of [-1,1])bar(color,[x+s*w/2,y,z],[x+s*w/2,y+h-w/2,z],.065)
    const pts:Point[]=Array.from({length:15},(_,i)=>[x+Math.cos(i*Math.PI/14)*w/2,y+h-w/2+Math.sin(i*Math.PI/14)*w/2,z])
    for(let i=1;i<pts.length;i++)bar(color,pts[i-1],pts[i],.067)
  }
  const lamps=(y:number,z:number,count=15)=>{
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*.54, drop=.036*x*x
      orb(gold,[x,y+drop,z],[.057,.073,.052]);
      if(i)bar(shade,[x-.54,y+.036*(x-.54)**2+.065,z],[x,y+drop+.065,z],.017)
    }
  }
  const floorDisc=(r:number,y=.019,ink=accent)=>cyl(ink,[0,y,-.52],[r,.045,r*.68])
  const table=(x=0,z=-1.35,w=2.8,y=.92)=>{
    box(shade,[x,y-.11,z],[w,.19,.92]);box(gold,[x,y,z],[w+.098,.123,.99]);
    for(const s of [-1,1])for(const dz of [-.33,.31])bar(accent,[x+s*(w/2-.27),.052,z+dz],[x+s*(w/2-.23),y,z+dz],.078)
  }
  const checker=(length=9,z=-1)=>{
    for(let i=0;i<length;i++)for(let j=0;j<5;j++)box((i+j)%2?floor:gold,[(i-(length-1)/2)*.74,.014,z+(j-2)*.73],[.741,.038,.735]);
  }
  const wallPanels=(height=3.75)=>{
    mesh(fixed,'box',sky,[0,height/2-.05,-4.12],[30,height,.2]);
    for(let i=-4;i<=4;i++){
      box(i%2?accent:floor,[i*1.025,.68,-3.89],[.97,1.19,.13]);
      box(gold,[i*1.025,1.27,-3.80],[.98,.065,.08]);
    }
    box(accent,[0,.086,-3.71],[12,.19,.22]);
  }
  const curtains=(x:number,z:number,height:number,color=accent)=>{
    for(const s of [-1,1])for(let i=0;i<7;i++)box((i%2)?color:shade,[s*(x+i*.105),height/2,z+Math.sin(i)*.04],[.175,height,.115],[0,0,s*(-.055+i*.016)]);
    for(const s of [-1,1])box(gold,[s*(x+.32),height*.47,z+.121],[.57,.109,.093],[0,0,s*.17]);
  }
  mesh(fixed,'box',floor,[0,-.187,.2],[36,.36,36]);
  let moving:T.Group|undefined
  let flourish:T.Group|undefined
  let stacks:T.Group[]=[]
  switch(room){
    case 'ring': case 'dinner': case 'theater': {
      const isStage=room==='theater'
      mesh(fixed,'box',sky,[0,2,-4.14],[32,4.4,.3]);floorDisc(3.55,.022,shade);floorDisc(3.42,.046,gold);floorDisc(3.27,.061,accent);floorDisc(3.03,.075,floor)
      for(let i=0;i<18;i++){
        const a=i/18*Math.PI*2,x=Math.cos(a)*3.3,z=Math.sin(a)*2.28-.52
        orb(gold,[x,.086,z],[.054,.038,.061])
      }
      for(let i=-6;i<=6;i++){
        const x=i*.80
        const peak=4.48-Math.abs(i)*.115
        box(i%2?accent:shade,[x,3.8,-3.96],[.83,1.12,.172],[0,0,i*.07]);
        bar(i%2?gold:accent,[x,peak,-3.9],[x*.42,4.85,-.95],.066)
      }
      if(isStage){
        box('#f0cdb4',[0,2.12,-2.94],[4.13,2.55,.135]);box(gold,[0,3.48,-2.93],[4.29,.12,.16]);
        box(shade,[0,.28,-2.03],[5.82,.41,2.15]);box(accent,[0,.459,-2.02],[5.97,.116,2.28]);
        for(const s of [-1,1]){
          box(shade,[s*3.26,.65,-2.6],[1.3,1.18,1.5]);box(gold,[s*3.26,1.24,-1.93],[1.41,.094,.16]);
        }
        curtains(2.32,-2.79,3.66,'#a74768')
      }else{
        arch(0,.15,-3.9,3.42,3.5);curtains(3.27,-3.11,4.12);
        for(let i=0;i<11;i++){
          const x=(i-5)*.66, y=3.60-.05*(5-Math.abs(i))
          mesh(fixed,'cone',i%2?accent:gold,[x,y,-3.58],[.17,.26,.09],[0,0,Math.PI])
        }
      }
      if(room==='dinner'){
        table(0,-1.28,4.34,.9)
        for(let i=-3;i<=3;i++){
          cyl(gold,[i*.53,1,-1.37],[.20,.048,.177]);cyl('#fff0d4',[i*.53,1.037,-1.37],[.163,.03,.14]);
          if(i%2)orb('#f4c690',[i*.53,1.083,-1.27],[.105,.074,.083])
        }
      }
      lamps(3.68,-3.49);break
    }
    case 'office':
      wallPanels();checker(12,-1.62)
      for(let i=-1;i<=1;i++){
        const x=i*3.12
        box(i%2?'#648690':'#789a9c',[x,2.42,-3.79],[2.91,2.08,.13]);arch(x,.1,-3.57,1.20,2.59,'#e0cb9f');
        box('#7e9da0',[x,1.28,-3.55],[.99,2.27,.15]);orb(gold,[x+.32,1.18,-3.427],[.056,.055,.040]);
        table(x,-2.28,2.00,.80);box('#c7d2b8',[x,3.05,-3.26],[1.72,.115,.48]);
      }
      for(const x of [-1.56,1.56])box(accent,[x,1.48,-2.9],[.168,2.87,1.6]);
      break
    case 'manor': case 'stairs': case 'parlor':
      wallPanels(4.4);floorDisc(3.5,.014,'#5f4b71');floorDisc(3.18,.041,'#816087');
      for(let i=-4;i<=4;i++)for(const s of [-1,1])box(gold,[i*.78,.083,s*1.85-.4],[.25,.026,.055]);
      for(const s of [-1,1]){
        arch(s*2.44,1.36,-3.79,1.44,1.99,gold);box(accent,[s*2.44,2.3,-3.84],[1.20,1.50,.14]);
        box(gold,[s*2.44,2.36,-3.72],[.039,1.31,.06]);box(gold,[s*2.44,2.40,-3.72],[1.04,.046,.06]);
      }
      curtains(3.75,-3.74,3.65)
      if(room==='stairs'){
        for(let i=0;i<9;i++){
          const y=.13+i*.14,z=-1.40-i*.20
          box(i%2?accent:shade,[0,y,z],[3.35,.15,1.10]);box(gold,[0,y+.075,z+.45],[3.42,.035,.07]);
          for(const s of [-1,1])bar(gold,[s*1.68,y,z+.23],[s*1.68,y+.58,z+.23],.041)
        }
        for(const s of [-1,1])bar(gold,[s*1.68,.65,-1.16],[s*1.68,1.77,-2.78],.051)
      }else{
        table(0,-1.47,room==='parlor'?3.3:2.02,.9);lamps(3.67,-3.65,11)
      }break
    case 'diner': case 'line':
      wallPanels();checker(12,-1.5);lamps(3.16,-3.48,13)
      for(let i=-5;i<=5;i++)box(i%2?'#7e6993':'#b8849a',[i*.621,3.67,-3.68],[.64,.51,.80],[.37,0,0]);
      if(room==='line'){
        for(let i=-1;i<=1;i++){
          const x=i*1.56
          table(x,-1.38,1.42,.85);box(accent,[x,.60,-1.56],[1.22,.51,.57]);
          box('#cce0d5',[x,1.57,-1.89],[.94,.08,.1]);
          for(const s of [-1,1])box('#bddbd5',[x+s*.47,1.39,-1.9],[.07,.36,.1]);
          orb(i===-1?'#fbc884':i===1?'#e385a1':'#b1d4ad',[x,1.38,-1.84],[.079,.075,.037]);
        }
        box(shade,[0,.955,-1.44],[4.87,.07,.37]);for(let i=-8;i<=8;i++)box('#aaadb4',[i*.269,1.003,-1.44],[.045,.028,.343]);
        stacks=Array.from({length:14},(_,i)=>{
          const batch=group(decor,1.42+(i%3)*.35,1.10+Math.floor(i/3)*.128,-.83-Math.floor(i/6)*.34)
          const ink=['#dc8a9f','#e3ad88','#a5c7b0'][i%3]
          mesh(batch,'round',ink,[0,0,0],[.34,.112,.33])
          mesh(batch,'round','#edd6b5',[0,.059,0],[.355,.053,.344])
          bake(batch);batch.visible=false
          return batch
        })
      }else{
        table(0,-1.36,3.27,.87)
        for(const s of [-1,1]){
          table(s*3.66,-1.68,.86,.68);box(accent,[s*3.67,.62,-2.39],[1.36,.56,.45]);box('#c9889d',[s*3.73,1.03,-2.6],[1.28,.6,.23]);
        }
        for(let i=-2;i<=2;i++){
          box(gold,[i*.84,2.71,-3.87],[.62,.44,.06]);box('#f3dfaf',[i*.84,2.71,-3.83],[.51,.32,.06]);
          orb(i%2?'#7eb092':'#dc9972',[i*.84,2.73,-3.77],[.16,.075,.021]);
        }
      }break
    case 'sky': case 'field':
      floorDisc(3.8,.03,accent);floorDisc(3.61,.06,room==='field'?'#c6a986':'#655783');
      if(room==='field'){
        const corners:Point[]=[[0,.083,.8],[-2.48,.083,-1.19],[0,.083,-3.15],[2.48,.083,-1.19],[0,.083,.8]]
        for(let i=1;i<corners.length;i++)bar('#f5dfb2',corners[i-1],corners[i],.032)
        for(const p of corners.slice(0,4))box('#f5dfbd',p,[.35,.073,.35],[0,Math.PI/4,0]);
        for(let i=-5;i<=5;i++){
          box(gold,[i*.83,.33,-3.68],[.82,.41,.49]);box(accent,[i*.83,.58,-3.96],[.81,.21,.51]);
        }
        for(const s of [-1,1]){
          bar(shade,[s*3.6,.41,-3.33],[s*3.6,3.72,-3.33],.07);box(gold,[s*3.6,3.72,-3.31],[.70,.25,.13]);
          for(let i=-1;i<=1;i++)orb('#ffecba',[s*3.6+i*.19,3.72,-3.235],[.056,.058,.03]);
        }
      }else{
        box('#51456c',[0,.69,-3.88],[11,1.43,.27]);
        for(let i=0;i<52;i++){
          const x=Math.sin(i*2.317)*5.68,y=1.04+((i*623)%97)*.033;
          orb(i%3===0?'#f7d7a5':gold,[x,y,-5.15+Math.cos(i*.53)*.33],[.024+(i%4)*.010,.025+(i%4)*.010,.019]);
        }
        for(let i=0;i<4;i++){
          const s=star(decor,i===3?'#b1ddd4':'#ffe6b6',i===3?.12:.18)
          s.position.set([-.91,.68,-.23,1.40][i],[3.26,3.40,2.85,2.68][i],-4.6)
        }
      }break
    case 'beach': case 'pier':
      box('#83aebe',[0,.011,-2.64],[18,.059,4.98]);
      box('#8bb5c2',[0,.043,-1.63],[15,.036,1.24]);
      for(let i=0;i<7;i++)box(i%2?'#a0c2c7':'#7c9fb6',[0,.073,-1.18-i*.52],[18,.018,.116],[0,.034*i,0]);
      for(let i=-5;i<=5;i++){
        box(i%2?'#d2a17c':'#dcb18e',[i*.46,.26,-2.53],[.454,.14,.89]);
        if(i%2)bar(accent,[i*.46,.02,-2.6],[i*.46,.74,-2.6],.058);
      }
      if(room==='pier')for(const s of [-1,1]){
        box(shade,[s*2.57,1.42,-2.2],[.29,2.82,.27]);box(gold,[s*2.54,.63,-1.89],[.50,.14,.42]);
      }
      for(let i=0;i<9;i++)orb(i%2?'#b4c0b2':'#d6c6aa',[(i-4)*1.25,-.03,-4.9],[.99,.52+(i%3)*.45,.57]);
      for(let i=0;i<15;i++)orb(i%3?gold:'#df9e8f',[Math.sin(i*3.9)*4.9,.028,.56+Math.cos(i*.84)*1.14],[.038+(i%4)*.043,.027,.065]);
      moving=group(decor)
      for(let i=0;i<28;i++)mesh(moving,'round',i%2?'#6ca3c0':'#79b6cd',[(i-13.5)*.41,Math.sin(i*.45)*.06,-1.78],[.42,.21,.52],[0,0,.04*Math.cos(i*.44)]);
      bake(moving);break
    case 'control':
      wallPanels();table(0,-1.39,3.9,.91)
      for(let i=-3;i<=3;i++){
        const color=i%2?'#b1b6de':'#7fa3ab'
        box('#485170',[i*.73,2.66,-3.64],[.67,.61,.12]);box(color,[i*.73,2.66,-3.556],[.51,.45,.064]);
        for(let j=-1;j<=1;j++)box(gold,[i*.73+j*.119,2.55,-3.511],[.036,.18+(j+1)*.054,.028]);
      }
      moving=group(decor,0,2.71,-2.98)
      for(let i=0;i<7;i++)mesh(moving,'round',i%2?'#79a9c5':'#8dbdcc',[(i-3)*.54,0,0],[.55,.218,.24])
      bake(moving)
      break
    case 'fort': case 'sketch': case 'dark': case 'memory': case 'shelter':
      wallPanels();floorDisc(3.67,.03,accent);floorDisc(3.37,.05,room==='dark'?'#55537a':floor)
      if(room==='sketch'){
        for(let i=-4;i<=4;i++)bar('#aaa6c2',[i*.82,.09,-3.73],[i*.82,3.57,-3.73],.012);
        for(let i=0;i<7;i++)bar('#aaa6c2',[-3.45,i*.5+.24,-3.72],[3.45,i*.5+.24,-3.72],.011);
      }else if(room==='dark'){
        for(const s of [-1,1])bar(accent,[s*3.04,.04,-3.19],[s*3.04,2.7,-3.51],.12);
      }else{
        for(let i=0;i<11;i++){
          const x=(i-5)*.68,y=.25+(i%3)*.218;
          box(i%3===0?gold:i%3===1?accent:'#be8bb0',[x,y,-2.94],[.85,.4,.68],[.12,.17*i,i%2?.19:-.11]);
        }
        if(room==='memory')table(0,-1.6,2.40,1.02)
        else if(room==='fort')table(0,-1.56,2.73,.85)
        else{
          arch(1.19,0,-2.83,2.53,2.36,gold);for(const s of [-1,1])box(accent,[1.19+s*.94,1.03,-2.73],[.58,2.07,.13],[0,0,s*.07]);
        }
      }
      if(room!=='dark')lamps(3.49,-3.68,11)
      break
  }
  bake(fixed)
  if(room==='sky'||room==='dinner'||room==='dark'){
    flourish=group(decor)
    for(let i=0;i<19;i++){
      const glint=star(flourish,i%3===0?'#e0adc9':'#ffdc99',.044+(i%4)*.022)
      glint.position.set((i%7-3)*.99,2.45+(i%5)*.28,-3.15+Math.cos(i*2)*.37)
    }
    flourish.visible=room==='sky'
  }
  return {root, sky, update(time:number,action:string,flags:Set<string>,age:number){
    if(moving&&room==='control'){
      moving.rotation.x=action==='jaxRed'?age*7.0:0
      moving.position.y=action==='jaxRed'?2.71-Math.sin(age*3.5)*.30:2.71
      moving.scale.y=action==='jaxRed'?Math.max(.05,1.24-age):1
    }else if(moving){
      const strong=flags.has('jumpWave')?1.6:1
      moving.rotation.x=action==='jaxRed'?Math.min(1.1,age*.8):Math.sin(time*2.1)*.07*strong
      moving.position.y=Math.sin(time*1.85)*.055*strong
      moving.position.z=-.28+.24*Math.sin(time*1.74)
    }
    if(flourish){
      flourish.visible=room==='sky'||flags.has('finalStars')||flags.has('lightHome')||flags.has('sitDinner')
      flourish.position.y=.10*Math.sin(time*.81)
      flourish.rotation.z=.026*Math.sin(time*.71)
    }
    for(const [i,stack] of stacks.entries())stack.visible=flags.has('batch')&&(action!=='batch'||age>i*.08)
  }}
}

export function lightSet(scene:T.Scene){
  const fill=new T.HemisphereLight('#fff2e1','#a68fc1',2.4)
  const key=new T.DirectionalLight('#ffe5c7',2.26), rim=new T.DirectionalLight('#c8ddff',1.18)
  key.position.copy(v(-3.4,7,4.5));rim.position.copy(v(5,3.7,-4.7))
  scene.add(fill,key,rim)
  return (room:Room,sky:string,flags:Set<string>)=>{
    const dim=['stairs','sky','dark','memory','shelter'].includes(room)
    const warming=flags.has('lightHome')||flags.has('hangLamp')||flags.has('finalBell')
    fill.intensity=dim?(warming?2.05:1.73):2.34
    key.intensity=dim?(warming?2.02:1.44):2.24
    key.color.set(dim&&!warming?'#dedcff':'#ffe5c7')
    scene.background=new T.Color(sky)
    scene.fog=new T.Fog(sky,14,33)
  }
}
