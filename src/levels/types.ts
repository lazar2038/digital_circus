import type { NewLevel } from '../campaign'

export type Point = [number,number,number]
export type Room = 'ring'|'office'|'dinner'|'manor'|'stairs'|'parlor'|'diner'|'line'|'sky'|'field'|'theater'|'beach'|'pier'|'control'|'fort'|'sketch'|'dark'|'memory'|'shelter'
export type Actor = 'Помни'|'Рагата'|'Гэнгл'|'Гаммигу'|'Кейн'|'Джекс'|'Королёр'|'Зубл'|'Авель'|'Марта'|'Минг'|'Королева'|'Глоинк'|'Риббит'|'Кауфмо'|'Тень Джекса'
export type Kind = 'shoes'|'drum'|'card'|'bow'|'cap'|'rattle'|'hand'|'part'|'spool'|'door'|'fan'|'phone'|'copier'|'chair'|'plate'|'bread'|'cup'|'gramophone'|'clock'|'board'|'box'|'key'|'lamp'|'rack'|'kettle'|'lantern'|'firefly'|'ghost'|'bell'|'apron'|'tray'|'burger'|'cheese'|'pickle'|'window'|'hat'|'cart'|'ticket'|'pack'|'switch'|'telescope'|'star'|'mitt'|'ball'|'base'|'heart'|'rabbit'|'curtain'|'hinge'|'train'|'medal'|'boat'|'tower'|'shovel'|'map'|'barrel'|'shell'|'wheel'|'thread'|'fish'|'arc'|'line'|'dot'|'console'|'bridge'|'hook'|'tent'|'frame'|'album'|'nose'|'frog'|'pillow'|'mic'|'panel'|'sign'
export type Motion = 'bounce'|'swing'|'roll'|'fly'|'turn'|'open'|'rise'|'flash'|'glow'|'fold'|'shake'|'bow'|'slide'|'draw'|'honk'|'ring'|'music'|'wave'
export type Action = {
  id:string, kind:Kind, label:string, color?:string, at?:Point, size?:number,
  motion?:Motion, sound?:string, retry?:boolean, once?:boolean,
  advance?:boolean, when?:string[], note?:string, pose?:'reach'|'wave'|'sit'|'smile',
}
export type Beat = {
  who:Actor, voice:string, actions:Action[], count?:number, end?:boolean,
  wait?:number, voiceDelay?:number, cue?:Motion, goal?:Kind, display?:string,
}
export type Decor = {
  kind:Kind, at:Point, size?:number, color?:string, after?:string[], until?:string[], motion?:Motion,
}
export type Cast = {
  who:Actor, at:Point, size?:number, after?:string[], until?:string[], mirror?:boolean,
}
export type Scene = { name:string, room:Room, beats:Beat[], cast:Cast[], decor:Decor[], at?:Point }
export type Chapter = {id:NewLevel, ending:string, scenes:Scene[], picture:number}

export const a=(id:string,kind:Kind,label:string,options:Partial<Omit<Action,'id'|'kind'|'label'>>={}):Action=>({id,kind,label,...options})
export const b=(who:Actor,voice:string,actions:Action[],options:Partial<Omit<Beat,'who'|'voice'|'actions'>>={}):Beat=>({who,voice,actions,...options})
export const d=(kind:Kind,at:Point,size=1,color?:string,options:Partial<Pick<Decor,'after'|'until'|'motion'>>={}):Decor=>({kind,at,size,color,...options})
export const c=(who:Actor,x:number,z:number,size=1,options:Partial<Pick<Cast,'after'|'until'|'mirror'>>={}):Cast=>({who,at:[x,.025,z],size,...options})
export const end=(who:Actor,voice:string,cue?:Motion):Beat=>b(who,voice,[],{end:true,wait:4.4,cue})
export const stepId=(id:NewLevel,scene:number,step:number)=>`l${id}-${scene+1}-${step+1}`
