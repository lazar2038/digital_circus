import * as T from 'three'
import { bake, group, mesh, stick, travelHat } from './geometry'
import type { Kind, Motion, Point } from './levels/types'

const cream='#fff0cb', gold='#f4b564', dark='#543a61', pink='#e488a2', mint='#83baa9', blue='#82add4'
const face=Math.PI/2
const colors:Partial<Record<Kind,string>>={door:'#ad729a',lamp:gold,bow:pink,star:gold,heart:'#f27196',ball:'#f8e1bd',switch:'#efa66c',telescope:blue,lantern:mint,thread:blue,arc:'#c0a4ef',line:'#a3d9df',dot:'#f8cf7d',shell:'#f2a4a2',fish:'#ed897d',rabbit:'#b294d6',frog:'#a7c879',ghost:'#e0d3fc',mitt:'#b7a1d7',phone:'#de985d'}
export const propColor=(kind:Kind)=>colors[kind]??mint
const icons:Partial<Record<Kind,string>>={frame:'mirror',spool:'thread',door:'door',lantern:'bulb',firefly:'bulb',lamp:'hint',base:'board',map:'card',arc:'draw',line:'draw',dot:'draw',pack:'cube',panel:'board',switch:'power',console:'power',shoes:'tracks',rack:'house',copier:'card',fan:'fan',gramophone:'sound',thread:'thread',ghost:'cloud',rattle:'bell',part:'cube',window:'mirror',ticket:'card',pickle:'drop',kettle:'cup',apron:'hand',cap:'hat',tray:'plate',cheese:'burger',bread:'burger',telescope:'eye',barrel:'cube',hinge:'door',clock:'clock',train:'tracks',medal:'star',shovel:'hand',fish:'wave',hook:'draw',tent:'house',pillow:'cloud',mic:'voice',sign:'mark',frog:'frog',nose:'circle',album:'card',cart:'tracks',wheel:'circle',tower:'gate',box:'cube',shell:'wave'}
export const propIcon=(kind:Kind)=>icons[kind]??kind
export function propSound(kind:Kind){
  if(['bow','curtain','apron','mitt','pillow','tent'].includes(kind))return 'fabric'
  if(['map','card','sign','pack','ticket','boat','fish','album'].includes(kind))return 'paper'
  if(['bell','switch','key','console','gramophone','wheel','hinge','mic','telescope','fan'].includes(kind))return 'metal'
  if(['bread','burger','cheese','pickle','frog','nose','ghost','rattle'].includes(kind))return 'squish'
  if(['hand','heart','star','firefly','arc','dot','line','lantern','lamp','frame'].includes(kind))return 'crystal'
  return 'wood'
}

function traced(parent:T.Object3D,color:string,points:Point[],width=.035){
  for(let i=1;i<points.length;i++)stick(parent,color,points[i-1],points[i],width,'low')
}
export function star(parent:T.Object3D,color:string,size:number){
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const r=(i%2?.45:1)*size, a=Math.PI*i/5+Math.PI/2
    const x=Math.cos(a)*r,y=Math.sin(a)*r
    if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y)
  }
  shape.closePath()
  const result=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.72,emissive:color,emissiveIntensity:.24}))
  result.geometry.userData.adventureOwned=true
  result.material.userData.adventureOwned=true
  parent.add(result)
  return result
}

export function makeProp(parent:T.Object3D,kind:Kind,at:Point,size=1,color=propColor(kind)){
  const root=group(parent,...at), g=group(root)
  const m=(shape:Parameters<typeof mesh>[1],ink:string,p:Point,s:Point,r:Point=[0,0,0])=>mesh(g,shape,ink,p,s,r)
  const box=(ink:string,p:Point,s:Point,r:Point=[0,0,0])=>m('round',ink,p,s,r)
  const ball=(ink:string,p:Point,s:Point)=>m('ball',ink,p,s)
  const tube=(ink:string,p:Point,s:Point,r:Point=[0,0,0])=>m('tube',ink,p,s,r)
  const bar=(ink:string,p:Point,q:Point,width=.047)=>stick(g,ink,p,q,width,'low')
  const disc=(ink:string,r:number,y=0,z=0)=>tube(ink,[0,y,z],[r,.075,r],[face,0,0])
  const edge=(w:number,h:number,z=0,ink=color)=>{
    for(const s of [-1,1]){
      box(ink,[s*w/2,0,z],[.09,h,.12]);box(ink,[0,s*h/2,z],[w+.075,.10,.12])
    }
  }
  const paper=()=>{
    box(cream,[0,0,0],[.85,.57,.075],[0,0,-.05])
    for(let i=0;i<3;i++)box(i===0?color:'#d4b499',[-.025,.11-i*.10,.045],[.53-i*.085,.035,.014])
  }
  const bow=()=>{
    for(const s of [-1,1]){
      box(color,[s*.19,.04,0],[.34,.28,.15],[0,0,s*.38])
      box(color,[s*.15,-.21,-.01],[.17,.34,.065],[0,0,s*.35])
    }
    ball(pink,[0,.031,.065],[.119,.10,.091])
  }
  switch(kind){
    case 'shoes':
      for(const s of [-1,1]){
        const ink=color===mint?(s<0?'#d94d6c':'#527dcb'):color
        ball(ink,[s*.22,-.02,.09],[.20,.115,.29]);tube(color===mint?'#f3c47d':color,[s*.22,.088,-.019],[.098,.098,.11]);ball(color===mint?gold:color,[s*.23,.049,.327],[.041,.044,.04])
      }
      break
    case 'drum':
      tube(color,[0,0,0],[.41,.54,.41]);tube(cream,[0,.28,0],[.44,.054,.44]);tube(gold,[0,-.27,0],[.44,.054,.44])
      for(let i=0;i<8;i++){const x=Math.sin(i*Math.PI/4)*.40,z=Math.cos(i*Math.PI/4)*.40;bar(dark,[x,.24,z],[x+.08,-.25,z],.025)}
      break
    case 'card': case 'ticket': case 'sign': case 'map':
      paper()
      if(kind==='ticket')for(let i=0;i<7;i++)box(cream,[.14,-.29-i*.104,-.02],[.55,.12,.077],[.09*i,0,0])
      if(kind==='map')traced(g,blue,[[-.32,-.15,.061],[-.12,.04,.061],[.06,-.02,.061],[.27,.14,.061]],.022)
      if(kind==='sign')bow()
      break
    case 'bow': bow();break
    case 'cap': m('cone',color,[0,.12,0],[.47,.75,.46]);tube(cream,[0,-.27,0],[.47,.11,.46]);ball(gold,[0,.52,0],[.09,.09,.09]);break
    case 'rattle': bar(cream,[0,-.36,0],[0,.11,0],.092);ball(color,[0,.16,0],[.26,.27,.24]);ball(gold,[0,.18,.2],[.08,.085,.053]);break
    case 'hand': case 'mitt':
      ball(color,[0,-.05,0],[.25,.235,.12]);box(cream,[0,-.25,0],[.3,.17,.19]);
      for(let i=0;i<4;i++)ball(color,[(i-1.5)*.096,.16-i*.013,0],[.069,.16,.099]);ball(color,[-.23,.044,0],[.105,.135,.105]);break
    case 'part':
      bar(color,[-.3,-.23,0],[.04,.13,0],.125);bar(pink,[.04,.13,0],[.33,.16,0],.107);ball(gold,[.04,.13,0],[.15,.15,.12]);break
    case 'spool': case 'thread': case 'barrel':
      tube(color,[0,0,0],[.25,.44,.25]);for(const s of [-1,1])tube(cream,[0,s*.228,0],[.32,.075,.32]);
      if(kind==='thread')traced(g,'#6b9dea',[[.18,.12,.18],[.39,.05,.11],[.4,-.13,.08],[.61,-.16,.17]],.035)
      break
    case 'door': case 'frame': case 'window':
      edge(kind==='door'?.66:.79,kind==='door'?1.28:.78,-.03,gold)
      box(color,[0,0,-.075],kind==='door'?[.62,1.22,.13]:[.73,.69,.09]);
      if(kind==='door'){box('#c493b8',[0,.19,.014],[.43,.50,.045]);ball(gold,[.24,-.06,.038],[.063,.065,.045])}
      if(kind==='window'){box(cream,[0,0,.01],[.70,.044,.07]);box(cream,[0,0,.014],[.045,.69,.07])}
      if(kind==='frame')box('#9db8d8',[0,0,.008],[.66,.62,.024]);break
    case 'fan':
      bar(dark,[0,-.43,-.12],[0,-.01,-.12],.065);tube(dark,[0,-.45,0],[.27,.06,.17]);
      for(let i=0;i<4;i++){const a=i*Math.PI/2;box(color,[Math.sin(a)*.23,Math.cos(a)*.23,.073],[.18,.35,.085],[0,0,-a+.22])}
      m('ring',cream,[0,0,.028],[.425,.425,.18]);disc(gold,.084,0,.17);break
    case 'phone':
      box(color,[0,-.13,0],[.72,.28,.43]);box(dark,[0,.12,.04],[.78,.17,.22],[.13,0,-.05]);
      for(const s of [-1,1])ball(color,[s*.31,.096,.13],[.14,.105,.125]);disc(cream,.127,-.056,.247);break
    case 'copier': case 'box': case 'album': case 'pack':
      box(color,[0,-.12,0],[.75,.33,.50]);box(kind==='copier'?'#5e5970':cream,[0,.11,.003],[.78,.145,.51]);
      box(dark,[0,-.025,.262],[.48,.035,.027]);
      if(kind==='album'){box('#d8b9db',[0,.224,.07],[.74,.09,.49],[-.25,0,0]);box(gold,[0,.25,.29],[.20,.054,.06])}
      if(kind==='copier')box(cream,[.04,-.09,.36],[.43,.035,.26],[.18,0,0]);break
    case 'chair':
      box(color,[0,-.05,0],[.56,.13,.51]);box(color,[0,.32,-.22],[.57,.53,.13]);
      for(const s of [-1,1])for(const z of [-.20,.19])bar(gold,[s*.21,-.08,z],[s*.235,-.55,z],.041);break
    case 'plate': case 'tray':
      tube(color,[0,-.052,0],[.39,.09,.30]);tube(cream,[0,.004,0],[.33,.055,.24]);break
    case 'bread': case 'burger': case 'cheese': case 'pickle':
      if(kind==='bread')ball(color===mint?gold:color,[0,0,0],[.43,.175,.36])
      if(kind==='cheese')box('#ffd453',[0,0,0],[.73,.09,.59],[0,.22,0])
      if(kind==='pickle'){tube('#69a380',[0,-.05,0],[.35,.105,.30]);tube('#aed882',[0,.013,0],[.32,.06,.265])}
      if(kind==='burger'){
        ball(gold,[0,.16,0],[.44,.20,.34]);ball(gold,[0,-.18,0],[.44,.13,.33]);tube('#9b5540',[0,-.055,0],[.414,.105,.317]);box('#f9cc60',[0,.021,0],[.75,.064,.62],[0,.32,0]);
      }
      if(kind==='bread'||kind==='burger')for(let i=0;i<5;i++)ball(cream,[(i-2)*.122,.14+(kind==='burger'?.175:0),Math.cos(i*2.5)*.145],[.034,.016,.012])
      break
    case 'cup': case 'kettle':
      tube(color,[0,-.03,0],[.244,.39,.24]);tube(dark,[0,.177,0],[.221,.027,.219]);m('ring',color,[.246,.04,0],[.168,.135,.154]);
      if(kind==='kettle'){ball(color,[0,-.09,0],[.32,.26,.29]);bar(color,[-.22,-.055,0],[-.44,.19,0],.079);ball(gold,[0,.235,0],[.07,.055,.07])}break
    case 'gramophone':
      box('#936471',[0,-.24,0],[.62,.21,.47]);tube(dark,[0,-.11,0],[.25,.035,.22]);bar(gold,[.12,-.09,0],[-.11,.20,0],.075);
      m('cone',gold,[-.12,.23,.06],[.28,.45,.28],[face-.21,0,.2]);disc('#a06b59',.245,.28,.281);disc('#ffcd7d',.269,.28,.258);break
    case 'clock':
      disc(color,.37);disc(cream,.30,0,.045);bar(dark,[0,0,.087],[.17,.02,.087],.023);bar(dark,[0,0,.088],[-.04,.20,.088],.025);
      for(let i=0;i<12;i++)ball(dark,[Math.sin(i*Math.PI/6)*.25,Math.cos(i*Math.PI/6)*.25,.086],[.018,.018,.012]);break
    case 'board': case 'bridge': case 'line':
      if(kind==='line'){bar(color,[-.3,-.24,0],[.3,.24,0],.055);for(const s of [-1,1])ball(cream,[s*.3,s*.24,0],[.078,.078,.078])}
      else for(let i=0;i<6;i++)box(i%2?color:gold,[(i-2.5)*.15,kind==='bridge'?Math.sin((i-.2)*Math.PI/6)*.13:0,0],[.141,.106,.50]);break
    case 'key':
      m('ring',gold,[-.20,.086,0],[.198,.198,.19]);bar(gold,[-.06,.04,0],[.34,-.10,0],.056);box(gold,[.30,-.16,0],[.12,.18,.105]);break
    case 'lamp': case 'lantern': case 'firefly':
      if(kind==='firefly'){
        ball(gold,[0,0,0],[.148,.112,.14]);for(const s of [-1,1])ball(cream,[s*.14,.10,-.04],[.15,.068,.07]);
      }else{
        tube(dark,[0,-.32,0],[.25,.11,.25]);bar(gold,[0,-.29,0],[0,.18,0],.045);
        if(kind==='lamp'){m('cone',color,[0,.25,0],[.32,.39,.32]);tube(cream,[0,.075,0],[.284,.05,.284]);}
        else{ball('#ffda8f',[0,.01,0],[.18,.208,.18]);tube(color,[0,.22,0],[.257,.10,.257]);for(const s of [-1,1])for(const z of [-.144,.144])bar(color,[s*.144,-.225,z],[s*.144,.19,z],.024);}
      }break
    case 'rack':
      bar(color,[0,-.44,0],[0,.37,0],.066);for(const s of [-1,1])traced(g,color,[[0,.08,0],[s*.22,.26,0],[s*.33,.57,0]],.059);ball(color,[0,.4,0],[.103,.10,.095]);break
    case 'ghost':
      ball(color,[0,.082,0],[.33,.39,.17]);for(const s of [-1,0,1])ball(color,[s*.199,-.24,0],[.138,.145,.093]);for(const s of [-1,1])ball(dark,[s*.113,.077,.156],[.037,.062,.023]);break
    case 'bell':
      disc(gold,.33,-.19);tube(dark,[0,-.208,0],[.36,.094,.34]);ball(color===mint?gold:color,[0,-.02,0],[.31,.194,.28]);box(cream,[0,.20,0],[.116,.10,.10]);break
    case 'apron':
      box(color,[0,-.061,0],[.54,.64,.12]);box(cream,[0,-.15,.063],[.25,.2,.05]);m('ring',gold,[0,.30,0],[.17,.24,.09]);break
    case 'hat': travelHat(g,0,-.11,0,1);break
    case 'cart': case 'train':
      box(color,[0,.01,0],[.87,.29,.49]);box(cream,[0,.17,0],[.80,.117,.43]);
      for(const s of [-1,1])disc(dark,.137,-.18,.266).position.x=s*.30;
      if(kind==='train'){box(color,[-.24,.27,0],[.42,.41,.43]);tube(cream,[.25,.37,0],[.077,.28,.077]);}break
    case 'switch':
      box(dark,[0,-.145,0],[.64,.15,.59]);tube(color,[0,.01,0],[.24,.22,.23]);tube(cream,[0,.14,0],[.13,.044,.13]);break
    case 'telescope':
      for(const s of [-1,1])bar(dark,[0,-.04,0],[s*.30,-.40,.17],.043);
      bar(dark,[0,-.04,0],[0,-.40,-.27],.04);tube(color,[0,.13,0],[.19,.80,.19],[.96,0,-.22]);tube(gold,[.09,.36,.315],[.213,.085,.213],[.96,0,-.22]);ball(blue,[.099,.39,.344],[.168,.114,.101]);break
    case 'star':
      star(g,color,.38);break
    case 'ball':
      ball(color,[0,0,0],[.275,.275,.275]);
      for(const s of [-1,1])for(let i=0;i<7;i++)box('#cd718b',[s*.166,(i-3)*.055,.205-((i-3)**2)*.004],[.047,.018,.025],[0,0,s*.56]);break
    case 'base':
      box(color,[0,-.07,0],[.61,.13,.61],[0,Math.PI/4,0]);box(cream,[0,.01,0],[.38,.04,.38],[0,Math.PI/4,0]);break
    case 'heart':
      for(const s of [-1,1])ball(color,[s*.133,.12,0],[.209,.198,.112]);m('cone',color,[0,-.065,0],[.287,.35,.107],[0,0,Math.PI]);break
    case 'rabbit':
      ball(color,[0,-.13,0],[.31,.26,.145]);for(const s of [-1,1])m('ball',color,[s*.152,.27,0],[.105,.34,.104],[0,0,s*-.12]);break
    case 'curtain':
      for(let i=0;i<13;i++)box(i%2?color:'#573453',[(i-6)*.116,0,Math.cos(i)*.021],[.142,.94,.10]);
      box(gold,[0,.474,.01],[1.55,.055,.075]);break
    case 'hinge':
      for(const s of [-1,1]){box(color,[s*.208,0,0],[.36,.45,.10]);for(const y of [-.125,.125])ball(gold,[s*.26,y,.062],[.038,.037,.021])}
      tube(dark,[0,0,.044],[.08,.49,.074]);break
    case 'medal':
      disc(color===mint?gold:color,.28,-.062,0);disc(cream,.19,-.063,.044);
      for(const s of [-1,1])box(pink,[s*.092,.28,-.02],[.122,.35,.062],[0,0,s*-.44]);break
    case 'boat':
      m('cone',color,[0,-.11,0],[.43,.22,.21],[0,0,Math.PI]);box(cream,[0,-.012,0],[.8,.046,.30]);m('cone','#fff1c5',[0,.19,0],[.27,.44,.072]);break
    case 'tower':
      tube(color,[0,-.10,0],[.27,.61,.25]);tube(cream,[0,.24,0],[.31,.11,.28]);m('cone',gold,[0,.40,0],[.34,.27,.32]);break
    case 'shovel':
      bar(gold,[-.24,-.24,0],[.22,.29,0],.047);box(color,[-.263,-.27,0],[.27,.30,.08],[0,0,-.7]);m('ring',color,[.25,.32,0],[.115,.12,.12]);break
    case 'shell':
      ball(color,[0,-.05,0],[.35,.27,.16]);for(let i=0;i<7;i++){const a=-1.17+i*.39;bar(cream,[0,-.216,.16],[Math.sin(a)*.31,Math.cos(a)*.21,.106],.022)}break
    case 'wheel':
      m('ring',dark,[0,0,0],[.33,.33,.33]);for(let i=0;i<4;i++){const a=i*Math.PI/2;bar(color,[0,0,0],[Math.cos(a)*.33,Math.sin(a)*.33,0],.047)}disc(gold,.098);break
    case 'fish':
      ball(color,[-.06,.02,0],[.31,.19,.094]);m('cone',color,[.29,0,0],[.197,.24,.084],[0,0,face]);ball(cream,[-.212,.08,.075],[.052,.057,.024]);ball(dark,[-.225,.08,.096],[.028,.027,.014]);break
    case 'arc': case 'hook': {
      const points:Point[]=[]
      for(let i=0;i<=12;i++){const a=(-.57+i/12*(kind==='arc'?1.17:1.54))*Math.PI;points.push([Math.cos(a)*.35-.12,Math.sin(a)*.35,0])}
      traced(g,color,points,.046)
      for(const p of [points[0],points.at(-1)!])ball(cream,p,[.071,.071,.071]);break
    }
    case 'dot': ball(color,[0,0,0],[.114,.114,.081]);ball(cream,[-.021,.03,.066],[.045,.039,.033]);break
    case 'console': case 'panel':
      box(color,[0,-.009,0],[.92,.36,.52]);box(dark,[0,.18,-.108],[.68,.28,.21],[-.22,0,0]);box(blue,[0,.184,.013],[.51,.155,.028],[-.19,0,0]);
      for(let i=0;i<3;i++)tube([gold,blue,pink][i],[(i-1)*.235,.16,.138],[.074,.075,.071]);break
    case 'tent':
      m('cone',color,[0,.32,0],[.60,.66,.51]);box(color,[0,-.09,0],[1.02,.53,.68]);box(dark,[0,-.07,.35],[.37,.43,.045]);box(gold,[0,.063,.385],[.40,.064,.05]);break
    case 'nose': ball(color,[0,0,0],[.229,.205,.20]);ball(cream,[-.09,.072,.17],[.05,.048,.037]);break
    case 'frog':
      ball(color,[0,-.05,0],[.31,.217,.16]);for(const s of [-1,1]){ball(color,[s*.17,.132,0],[.116,.114,.12]);ball(dark,[s*.17,.141,.109],[.036,.046,.024])}break
    case 'pillow': box(color,[0,0,0],[.73,.31,.53],[.09,0,-.07]);box(cream,[0,-.06,.267],[.64,.032,.023]);break
    case 'mic':
      bar(dark,[0,-.41,0],[0,.23,0],.046);ball(color,[0,.26,0],[.11,.17,.111]);tube(gold,[0,-.41,0],[.22,.055,.18]);break
  }
  if(kind!=='star')bake(g)
  root.scale.setScalar(size)
  return root
}

export function propMotion(root:T.Object3D,motion:Motion|undefined,amount:number,phase:number){
  switch(motion){
    case 'bounce': root.position.y+=Math.abs(Math.sin(phase))*amount*.36;break
    case 'swing': case 'wave': root.rotation.z+=Math.sin(phase)*.26*amount;break
    case 'roll': root.rotation.z-=phase*amount;root.position.x+=Math.sin(phase*.45)*amount*.65;break
    case 'fly': root.position.y+=Math.sin(phase*.66)*amount*.43;root.position.x+=Math.sin(phase*.55)*amount*.59;break
    case 'turn': case 'open': root.rotation.y+=Math.sin(phase*.7)*amount*(motion==='open'?1.52:1.04);break
    case 'rise': case 'draw': root.position.y+=Math.sin(phase*.7)*amount*.28;root.scale.multiplyScalar(1+Math.sin(phase*.65)*amount*.23);break
    case 'flash': case 'glow': root.scale.multiplyScalar(1+(.16+.09*Math.sin(phase*1.7))*amount);break
    case 'fold': root.scale.y*=1-.44*Math.sin(phase*.7)*amount;break
    case 'honk': case 'ring': case 'music': case 'shake': root.rotation.z+=Math.sin(phase*(motion==='honk'?3.3:2.6))*amount*.20;break
    case 'bow': root.rotation.x+=Math.sin(phase*.52)*amount*.7;break
    case 'slide': root.position.x+=Math.sin(phase*.73)*.42*amount;break
  }
}
