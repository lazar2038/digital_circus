import * as T from 'three'
import { gangle, gummigoo, ragatha } from './characters'
import { bake, group, mesh, stick } from './geometry'
import { makeProp } from './adventure-props'
import type { Actor } from './levels/types'

type Friend = { root:T.Group, update:(time:number, speaking:boolean, attention:number, action:number)=>void }

export function makeFriend(parent:T.Object3D,who:Actor,mirror=false):Friend{
  if(who==='Рагата'){
    const {root,head,arm,reply}=ragatha(parent)
    if(reply)reply.g.visible=false
    return {root,update(t,speaking,attention,action){
      head.rotation.y=attention*.32
      head.rotation.z=Math.sin(t*2)*.045
      arm.rotation.z=.45+action*.8+(speaking?.18*Math.sin(t*6):0)
    }}
  }
  if(who==='Гэнгл'){
    const {root,face}=gangle(parent)
    return {root,update(t,speaking,attention,action){
      root.rotation.z=.05*Math.sin(t*2.7)+action*.12
      face.rotation.y=attention*.4
      face.position.y=1.15+(speaking?.036*Math.sin(t*7):0)
    }}
  }
  if(who==='Гаммигу'){
    const gummy=gummigoo(parent)
    return {root:gummy.root,update(t,speaking,attention,action){
      gummy.head.rotation.y=attention*.25
      gummy.hat.rotation.z=.075*Math.sin(t*1.5)+action*.32
      gummy.update(t,false,action>.2,speaking)
    }}
  }
  const root=group(parent), torso=group(root), head=group(root,0,1.35,0)
  const m=(p:T.Object3D,shape:Parameters<typeof mesh>[1],ink:string,at:Parameters<typeof mesh>[3],size:Parameters<typeof mesh>[4])=>mesh(p,shape,ink,at,size)
  const eyes=(w=.15,y=.07,z=.298,iris='#443152')=>{
    for(const s of [-1,1]){
      m(head,'ball','#fff3d9',[s*w,y,z],[.103,.137,.076]);m(head,'ball',iris,[s*w+.02,y,z+.071],[.045,.073,.034]);
      m(head,'ball','#fff8e3',[s*w+.014,y+.032,z+.098],[.016,.024,.01]);
    }
  }
  const joints=(color:string, boot=color)=>{
    for(const s of [-1,1]){
      stick(torso,color,[s*.13,.79,0],[s*.17,.16,.01],.101,'low')
      m(torso,'ball',boot,[s*.174,.11,.105],[.139,.104,.234])
    }
  }
  let arms='#e8bea3', length=.58
  if(who==='Кейн'){
    joints('#593d61','#6e4364')
    m(torso,'ball','#ba3f62',[0,.79,0],[.31,.38,.221]);m(torso,'cone','#6d3754',[0,.64,-.047],[.31,.51,.19]);
    m(torso,'round','#fff1d4',[0,.88,.21],[.16,.34,.077]);makeProp(torso,'bow',[0,1.035,.26],.43,'#633552');
    m(head,'ball','#b8506f',[0,-.03,0],[.382,.31,.226]);m(head,'ball','#50344c',[0,-.054,.177],[.335,.201,.119]);
    for(const s of [-1,1])for(let i=0;i<5;i++)m(head,'round','#f9e5d5',[(i-2)*.121,s*.132,.268],[.118,.113,.104]);
    eyes(.155,-.031,.297,'#61a698')
    m(head,'tube','#643b5a',[0,.243,0],[.32,.069,.22]);m(head,'tube','#69415c',[0,.366,0],[.197,.245,.163]);
    m(head,'tube','#d9879b',[0,.291,0],[.203,.068,.167]);arms='#ba3f62'
  }else if(who==='Джекс'||who==='Тень Джекса'){
    const shadow=who==='Тень Джекса',violet=shadow?'#5d437c':mirror?'#b879ae':'#956dc3',overalls=shadow?'#655081':'#e49ba9'
    joints(violet,shadow?'#624678':'#80589c')
    m(torso,'ball',overalls,[0,.78,0],[.265,.39,.192]);
    for(const s of [-1,1])m(torso,'round',overalls,[s*.135,1.047,.10],[.109,.29,.147]);
    m(head,'ball',violet,[0,.019,0],[.318,.308,.238]);
    for(const s of [-1,1]){
      const ear=m(head,'ball',violet,[s*.138,.46,-.04],[.101,.38,.084]);ear.rotation.z=s*-.13
      const center=m(head,'ball',shadow?'#8c70a4':'#c396da',[s*.15,.47,.026],[.058,.315,.041]);center.rotation.z=s*-.13
    }
    eyes(.114,.057,.211,shadow?'#5c4470':'#68476c')
    m(head,'ball',shadow?'#a58ab8':'#fff1bb',[0,-.129,.187],[.198,.091,.089]);
    for(let i=0;i<3;i++)m(head,'round','#645074',[(i-1)*.066,-.128,.275],[.011,.111,.011]);
    if(shadow){
      root.scale.y=1.12
      for(let i=0;i<14;i++){
        const x=Math.sin(i*2.37)*.37,y=.38+i*.08
        m(torso,'diamond',i%2?'#d399de':'#947cd0',[x,y,.19],[.044,.043,.025]);
      }
    }
    arms=violet
  }else if(who==='Королёр'){
    m(torso,'cone','#85528f',[0,.50,0],[.49,.95,.387]);
    m(torso,'ball','#965c9c',[0,.8,.012],[.31,.452,.273]);m(torso,'tube','#efcbbe',[0,.142,0],[.40,.115,.32]);
    m(torso,'ball','#f5d6c3',[0,1.045,.053],[.335,.147,.225]);
    for(let i=0;i<5;i++)m(torso,'ball','#9a6a88',[(i-2)*.104,1.071,.249],[.031,.021,.015]);
    m(head,'tube','#edd2a7',[0,.072,0],[.237,.47,.209]);m(head,'ball','#ecd3af',[0,-.074,0],[.271,.226,.233]);
    m(head,'tube','#d7b38d',[0,.308,0],[.255,.081,.216]);
    m(head,'round','#f1d3a8',[0,.445,0],[.131,.257,.137]);m(head,'round','#f1d3a8',[0,.469,0],[.25,.082,.119]);
    eyes(.138,.059,.22,'#5f6d93');arms='#c89cbe';length=.49
  }else if(who==='Зубл'){
    m(torso,'diamond','#de86a4',[0,.711,0],[.37,.47,.25]);m(torso,'ball','#e6b176',[0,.50,.089],[.15,.14,.13]);
    joints('#939fd1','#ac82c3');
    const face=m(head,'cone','#edaf75',[0,.051,0],[.371,.594,.257]);face.rotation.z=-.42
    m(head,'ball','#c68bd7',[-.23,.277,-.009],[.112,.124,.106]);eyes(.139,.028,.19,'#715284');
    stick(head,'#89bdae',[-.115,.212,.007],[-.392,.427,-.051],.057,'low');
    m(head,'ball','#ed97b2',[.16,-.147,.194],[.105,.045,.033]);arms='#7dafb8';length=.66
  }else if(who==='Марта'){
    m(torso,'cone','#b9a8d5',[0,.62,0],[.44,1.03,.30]);m(torso,'ball','#d1bde5',[0,.80,0],[.352,.39,.231]);
    m(head,'ball','#dccdeb',[0,.019,0],[.301,.294,.239]);eyes(.116,.036,.218,'#735f91');
    m(head,'ball','#b694c3',[0,-.111,.242],[.081,.035,.027]);for(const s of [-1,1])m(head,'ball','#cbaeD9',[s*.214,.089,.055],[.159,.30,.186]);
    arms='#c7b5d6';length=.51
  }else if(who==='Глоинк'||who==='Королева'){
    head.position.y=who==='Глоинк'?.53:.88
    const col=who==='Глоинк'?'#83bd9f':'#e68ba9'
    m(head,who==='Глоинк'?'diamond':'ball',col,[0,.071,0],[.38,.425,.315]);
    eyes(.127,.029,.24,'#53796e');m(head,'ball','#b45d80',[0,-.098,.25],[.102,.051,.028]);
    for(const s of [-1,1])m(torso,'ball','#f0ac7a',[s*.205,.099,.08],[.173,.115,.19]);
    if(who==='Королева')for(const s of [-1,0,1])m(head,'cone','#ffd285',[s*.15,.49,0],[.1,.27,.12]);
    length=0
  }else if(who==='Риббит'){
    joints('#82b398','#70977b');m(torso,'ball','#87b399',[0,.77,0],[.28,.37,.22]);
    m(head,'ball','#80b098',[0,.012,0],[.345,.232,.251]);
    for(const s of [-1,1])m(head,'ball','#99c99e',[s*.158,.178,.062],[.14,.135,.12]);
    eyes(.154,.172,.152,'#436b58');m(head,'ball','#efb3ab',[0,-.07,.242],[.134,.045,.037]);arms='#82b398'
  }else{
    const clown=who==='Кауфмо', reporter=who==='Минг',skin=clown?'#f5d8ac':reporter?'#dfb99a':'#d1ad99'
    joints(clown?'#9c88be':reporter?'#7a647e':'#c29a86',reporter?'#65536d':'#a57981')
    m(torso,'ball',clown?'#e9a373':reporter?'#9b84a1':'#bd9688',[0,.79,0],[.247,.352,.188]);
    m(head,'ball',skin,[0,.04,0],[.277,.304,.223]);eyes(.102,.056,.207,'#765b6a');
    m(head,'ball',clown?'#d76579':'#b67e76',[0,-.05,.259],clown?[.115,.103,.083]:[.057,.069,.056]);
    m(head,'ball','#9f6671',[0,-.142,.207],[.091,.03,.03]);
    if(reporter){m(head,'tube','#61516c',[0,.278,0],[.32,.09,.245]);m(head,'tube','#7c6680',[0,.366,0],[.233,.195,.20]);makeProp(torso,'mic',[.23,.91,.31],.62,'#b397b6')}
    arms=skin
  }
  const arm=group(root,.275,1.01,0)
  if(length){
    for(const s of [-1,1]){
      const holder=s===1?arm:torso, x=s===1?0:-.28, y=s===1?0:1.01
      stick(holder,arms,[x,y,0],[x+s*.19,y-length*.66,.11],.095,'low')
      m(holder,'ball','#ebcab7',[x+s*.19,y-length*.73,.143],[.105,.107,.085])
    }
  }
  bake(torso);bake(head);bake(arm)
  return {root,update(t,speaking,attention,action){
    head.rotation.y=attention*.26
    head.rotation.z=.039*Math.sin(t*1.55)+(speaking?.043*Math.sin(t*7.8):0)
    head.rotation.x=who==='Минг'?action*.62:0
    arm.rotation.z=.19+action*.78+(speaking?.18*Math.sin(t*6):0)
    root.position.y+=who==='Марта'?.075+.05*Math.sin(t*1.6):0
    root.rotation.y+=(mirror?.56:0)+Math.sin(t*1.6)*.044
  }}
}
