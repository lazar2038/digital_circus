export const levels = [
  { id: 1, name: 'Куда ведёт эта дверь?', icon: 'door', seconds: 540, color: '#f7ab65' },
  { id: 2, name: 'Помни и Гаммигу. Два гудка', icon: 'honk', seconds: 540, color: '#f796a1' },
  { id: 3, name: 'Дом, который слышно', icon: 'sound', seconds: 540, color: '#a5b5e3' },
  { id: 4, name: 'Триста чизбургеров', icon: 'burger', seconds: 540, color: '#f4bd66' },
  { id: 5, name: 'Кто подаст мяч?', icon: 'ball', seconds: 510, color: '#8dd2b5' },
  { id: 6, name: 'Три сердца до премьеры', icon: 'heart', seconds: 540, color: '#f69cb0' },
  { id: 7, name: 'Море за занавеской', icon: 'wave', seconds: 540, color: '#87ccd7' },
  { id: 8, name: 'Дорисуй дверь', icon: 'draw', seconds: 570, color: '#c6a8eb' },
  { id: 9, name: 'Цирк, который мы помним', icon: 'star', seconds: 570, color: '#ffd891' },
] as const
export type LevelId = typeof levels[number]['id']
export type NewLevel = Exclude<LevelId, 2>
export const levelInfo = (id: LevelId) => levels[id-1]
export const toLevel = (value: unknown) => levels.find(level=>level.id===Number(value))?.id
export const sceneIcons:Record<NewLevel,readonly string[]> = {
  1:['tracks','hand','thread','door','plate'],
  3:['door','sound','hint','bulb','key'],
  4:['hand','burger','honk','tracks','cup'],
  5:['card','star','ball','board','mark'],
  6:['curtain','rabbit','pause','heart','star'],
  7:['boat','card','eye','power','wave'],
  8:['curtain','cup','draw','bridge','bulb'],
  9:['bulb','bell','card','house','star'],
}
const key = 'pomni-campaign-v1'

export function readProgress() {
  const completed = new Set<LevelId>()
  let selected: LevelId = 2
  try {
    const data=JSON.parse(localStorage.getItem(key) ?? 'null')
    if(data && typeof data === 'object'){
      selected=toLevel(data.selected) ?? 2
      if(Array.isArray(data.completed))for(const entry of data.completed){
        const id=toLevel(entry)
        if(id)completed.add(id)
      }
    }
  }catch{}
  return {selected, completed}
}

export function writeProgress(progress:ReturnType<typeof readProgress>){
  try{localStorage.setItem(key,JSON.stringify({selected:progress.selected,completed:[...progress.completed]}))}catch{}
}

const chapters = {
  1: () => import('./levels/pilot'),
  3: () => import('./levels/manor'),
  4: () => import('./levels/kitchen'),
  5: () => import('./levels/softball'),
  6: () => import('./levels/premiere'),
  7: () => import('./levels/beach'),
  8: () => import('./levels/drawing'),
  9: () => import('./levels/home'),
}
export const loadChapter = async (id:NewLevel)=>(await chapters[id]()).default
