import { a,b,c,d,end,type Chapter } from './types'
export default {
 id:7,picture:0,ending:'Помни сама выбрала, какой будет последняя волна.',
 scenes:[
  {name:'Маяк из песка',room:'beach',cast:[c('Джекс',-2.7,-.85),c('Рагата',2.72,-.85)],decor:[
   d('tower',[1.43,.62,-1.74],1.43,'#f3bb82',{after:['sandTower']}),
   d('boat',[.3,.49,-1.4],.9,'#f7dec5',{after:['paperBoat'],motion:'wave'}),
   d('thread',[2.15,1.52,-2.43],.76,'#6aaee6',{after:['repeatBoat']}),
  ],beats:[
   b('Джекс','Вык+опаем кан+ал, чтоб л+одочка дошл+а до маяк+а.',[a('digCanal','shovel','Выкопать песчаный канал',{motion:'slide'})]),
   b('Рагата','А я слож+у ма+як. Помог+и пост+авить в+ерхнюю б+ашенку.',[a('sandTower','tower','Достроить песочный маяк',{motion:'rise'})]),
   b('Помни','Л+одочка идёт к маяк+у. Волн+а зам+ерла и скрипн+ула.',[a('paperBoat','boat','Пустить бумажную лодочку',{motion:'wave',sound:'creak'})]),
   b('Помни','П+устим ещё раз. На вод+е та же скл+адка, сл+овно на тк+ани.',[a('repeatBoat','boat','Заметить повторившуюся складку',{motion:'wave',sound:'surf'})]),
  ]},
  {name:'Авель знает дорогу',room:'beach',cast:[c('Авель',2.7,-.8)],decor:[
   d('door',[2.76,1.35,-2.81],1.72,'#71a5a9'),d('barrel',[2.31,.57,-1.2],.87),
   d('map',[0,1.25,-1.3],1.38,'#eccf94',{after:['mapPier','mapBarrel','mapTower']}),
   d('spool',[.32,1.56,-.98],.63,'#7da6e2',{after:['mapCorner']}),
  ],beats:[
   b('Авель','Я зн+аю дор+огу. Совмест+и три кус+очка к+арты с б+ерегом.',[
    a('mapPier','bridge','Совместить край пирса',{motion:'slide'}),a('mapBarrel','barrel','Совместить бочонок',{motion:'slide'}),
    a('mapTower','tower','Совместить маяк',{motion:'slide'})],{count:3,goal:'map'}),
   b('Помни','На обор+оте есть рис+унок. Приподн+имем уг+ол.',[a('mapCorner','map','Посмотреть на оборот карты',{motion:'open'})]),
   b('Авель','Кат+ушка с с+иней н+иткой? Ид+ём к дв+ерце под п+ирсом.',[a('pierDoor','door','Открыть дверцу под пирсом',{motion:'open'})]),
  ]},
  {name:'По ту сторону волны',room:'pier',cast:[c('Авель',2.7,-.86)],decor:[
   d('wheel',[-2.51,.43,-1.62],1.01,'#a17b70',{after:['clueWheel'],motion:'roll'}),
   d('gramophone',[.18,1.25,-1.55],.94,'#edb88a',{after:['clueShell'],motion:'roll'}),
   d('thread',[2.01,1.85,-2],1.1,'#68a8e5',{after:['clueThread'],motion:'swing'}),
  ],beats:[
   b('Помни','Что скрип+ит? Пров+ерь р+акушку, колёса и с+инюю н+ить. Нам хв+атит двух ул+ик.',[
    a('clueShell','shell','Посмотреть за ракушкой',{motion:'music',sound:'surf'}),
    a('clueWheel','wheel','Найти колёса под пирсом',{motion:'roll',sound:'creak'}),
    a('clueThread','thread','Рассмотреть нить у дальней волны',{motion:'swing'}),
    a('followClues','door','Пройти в кабинет за волной',{motion:'open',advance:true})],{count:2,goal:'thread'}),
   b('Помни','Теп+ерь я зн+аю, куд+а смотр+еть при скр+ипе. М+оре кто-то крут+ит!',[a('seeOffice','window','Заглянуть в кабинет Кейна',{motion:'open',sound:'creak'})]),
  ]},
  {name:'Две большие кнопки',room:'control',cast:[c('Авель',2.64,-.82),c('Джекс',-2.63,-.82)],decor:[
   d('console',[0,.94,-1.33],1.78,'#a7a1c2'),d('thread',[-1.47,1.57,-1.36],.85,'#82afe6',{after:['checkBlue']}),
   d('line',[1.01,1.59,-1.57],.82,'#f7a184',{after:['checkRed']}),
   d('curtain',[0,2.46,-2.65],2.29,'#5c9fc6',{until:['jaxRed'],motion:'wave'}),
  ],beats:[
   b('Авель','Я обещ+ал, что с+иняя кн+опка в+ыпустит нас. А кр+асная ост+авит здесь.',[
    a('ignorePromise','panel','Посмотреть пульт внимательнее',{motion:'rise'})]),
   b('Помни','Как+ую цеп+очку пров+ерим п+ервой? Нить за с+иней +или пр+овод у кр+асной?',[
    a('checkBlue','switch','Проверить нить за синей кнопкой',{color:'#518dde',motion:'rise'}),
    a('checkRed','switch','Проверить провод у красной кнопки',{color:'#e67277',motion:'music',sound:'surf'}),
    a('showJax','hand','Показать Джексу, что нашли',{advance:true,pose:'reach',motion:'wave'})],{count:1,goal:'thread'}),
   b('Помни','Одн+а подним+ает рисов+анное н+ебо, друг+ая завод+ит приб+ой. Джекс, взглян+и!',[a('jaxRed','hand','Посмотреть, как Джекс нажимает красную',{motion:'roll',pose:'reach',sound:'creak'})]),
  ]},
  {name:'Можно отказаться от фокуса',room:'beach',cast:[c('Кейн',2.69,-.94),c('Джекс',-2.62,-.78,1,{after:['stayJax']}),c('Рагата',-2.62,-.78,1,{after:['stayRagatha']})],decor:[
   d('boat',[-1.21,.54,-1.42],1.0,'#fce0b5',{after:['smoothWave'],motion:'wave'}),
   d('fish',[1.54,1.01,-1.58],1.03,'#f99487',{after:['jumpWave'],motion:'bounce'}),
  ],beats:[
   b('Кейн','Аплодисм+енты! Как вам моё представл+ение?', [a('stopTrick','hand','Попросить Кейна подождать',{pose:'wave',motion:'wave'})]),
   b('Помни','Я д+умала, +это по-насто+ящему. В друг+ой раз спрос+и нас снач+ала.',[a('takeHandle','wheel','Взять ручку волны',{motion:'turn'})]),
   b('Помни','С кем ост+анемся на б+ерегу?',[
    a('stayRagatha','bow','Остаться с Рагатой',{motion:'swing'}),a('stayJax','rabbit','Остаться с Джексом',{motion:'wave'})]),
   b('Помни','Р+учка у мен+я. Для л+одочки нужн+а гл+адкая волн+а, для р+ыбки — выс+окая.',[
    a('smoothWave','boat','Сделать гладкую волну для лодочки',{motion:'wave',sound:'surf'}),
    a('jumpWave','fish','Поднять волну для бумажной рыбки',{motion:'bounce',sound:'surf'})]),
   end('Помни','Теп+ерь мы с+ами реш+аем, как+ой б+удет волн+а.','wave'),
  ]},
 ],
} satisfies Chapter
