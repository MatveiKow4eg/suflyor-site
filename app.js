{
const ROLES=[
 ['МД','Медведь Барри (Бартоломью)','Йоэль'],['АН','Ангел Айк','Гавриил'],
 ['ББ1','Бобр Вудворд','Стас'],['ББ2','Бобр Боб','Влад'],['ББ3','Бобр Роб','Кирилл К'],
 ['ИН1','Индейка Лили','Вера'],['ИН2','Индейка Мими','Элизабет'],['БЛ','Белка Бетти','Люба'],
 ['ЗА1','Зайчиха Молли','Лиля'],['ЗА2','Зайчонок Полли','Вита'],['ЗА3','Зайчонок Долли','Кира'],['ЗА4','Зайчонок Бакс','Полина'],
 ['ВЛ','Волк Марвин','Елисей'],['ОВ','Овечка Сью','Сима'],['ПС','Пастор Хью','Еля'],['МР','Мэр Рик Доусон','Иван'],
 ['БЗ','Бэйзил','Даниэль'],['ПП','Папа Энди','Олег'],['ММ','Мама Кэт','Соня'],['ДЖ','Джейн','Маша'],
 ['ПСТ','Пастушок Джек','Алена'],['ОХ1','Охотник 1','Егор'],['ОХ2','Охотник 2','Савва'],
 ['ГРМ1','Горожанин 1','Ваня Р'],['ГРМ2','Горожанин 2','Кирилл Н'],['ГРЖ1','Горожанка 1','Арина'],['ГРЖ2','Горожанка 2','Карина С'],
 ['ДРЖ','Дирижёр',''],['ММА','Рассказчик (вступление)','']
];
const NAME=Object.fromEntries(ROLES.map(r=>[r[0],r[1]]));
const ANIMALS=['ББ1','ББ2','ББ3','ИН1','ИН2','БЛ','ЗА1','ЗА2','ЗА3','ЗА4','ВЛ','ОВ','МД'];
const GROUP={ББ:['ББ1','ББ2','ББ3'],ИН:['ИН1','ИН2'],ЗА:['ЗА2','ЗА3','ЗА4'],ОХ:['ОХ1','ОХ2'],ГРМ:['ГРМ1','ГРМ2'],ГРЖ:['ГРЖ1','ГРЖ2'],ВСЕ:ANIMALS,ЖИВОТНЫЕ:ANIMALS,ХОР:[]};
const $=id=>document.getElementById(id);
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plural=n=>n%10===1&&n%100!==11?'реплику':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'реплики':'реплик');
const store={get(k,d){try{const v=localStorage.getItem('suf_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('suf_'+k,JSON.stringify(v))}catch(e){}}};

// ===== Сценарий =====
const L=[];
for(const raw of $('text').textContent.split('\n')){
  const t=raw.trim(); if(!t) continue;
  if(t.startsWith('# ')){L.push({k:'sc',text:t.slice(2)});continue}
  const m=t.match(/^([А-ЯЁ]{2,9})(\d(?:\/\d)*)?\s*:\s*(.*)$/);
  if(!m){L.push({k:'dir',text:t});continue}
  const base=m[1],nums=m[2]?m[2].split('/'):null;
  L.push({k:'say',raw:t,code:m[1]+(m[2]||''),who:nums?nums.map(n=>base+n):(GROUP[base]||[base]),text:m[3]});
}
const SAY=L.map((l,i)=>l.k==='say'?i:-1).filter(i=>i>=0);
// таймкоды записи: строка сценария → фразы [секунда, текст, нет в записи]. Одинаковые строки идут по порядку.
{const q={};for(const t of TIMES)(q[t.x]=q[t.x]||[]).push(t.p);
 for(const i of SAY){const p=(q[L[i].raw]||[]).shift();if(p)L[i].snd=p}}
const TITLE={ББ:'Бобры',ИН:'Индейки',ЗА:'Зайчата',ОХ:'Охотники',ВСЕ:'Все',ЖИВОТНЫЕ:'Животные',ХОР:'Хор','ЗА2/4':'Полли и Бакс'};
const whoName=l=>NAME[l.code]||TITLE[l.code]||l.code;
$('script').innerHTML=L.map((l,i)=>l.k==='sc'?`<p class="sc">${esc(l.text)}</p>`:
  l.k==='dir'?`<p class="dir">${esc(l.text)}</p>`:
  `<p data-i="${i}"${l.snd&&l.snd.every(p=>p[2])?' class="nr"':''}><b>${esc(whoName(l))}</b>${l.snd?l.snd.map(p=>`<span data-t="${p[0]}">${esc(p[1])}</span>`).join(' '):esc(l.text)}</p>`).join('');

// ===== Дорожка: нажал на строчку — запись играет с неё =====
const a=new Audio();a.preload='none';a.src='zapis.mp3';
const DUR=2928,CUES=SAY.flatMap(i=>(L[i].snd||[]).filter(p=>!p[2]).map(p=>({t:p[0],i}))).sort((x,y)=>x.t-y.t);
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let pos=-1,last=null,ph=null,want=store.get('time',0),drag=false,wake=null,touch=0;
const now=()=>a.readyState?a.currentTime:want;
function cueAt(t){let lo=0,hi=CUES.length;while(lo<hi){const m=lo+hi>>1;CUES[m].t<=t+.05?lo=m+1:hi=m}return lo?CUES[lo-1]:null}
function show(i,el,scroll){
  pos=i;ph?.classList.remove('ph');document.querySelector('#script .cur')?.classList.remove('cur');
  const p=document.querySelector(`#script p[data-i="${i}"]`);ph=el;el?.classList.add('ph');p?.classList.add('cur');
  if(scroll)p?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  tgCheck();
}
const cueEl=c=>c&&document.querySelector(`#script p[data-i="${c.i}"] [data-t="${c.t}"]`);
function draw(){const t=now();if(!drag)$('sndseek').value=t;$('sndtime').textContent=mmss(t)+' / '+mmss(DUR)}
function seek(t){want=Math.max(0,Math.min(t,DUR-1));if(a.readyState)a.currentTime=want;last=cueAt(want);tg.sent={};store.set('time',want);draw()}
function jump(t,scroll=true){seek(t);show(last?last.i:-1,cueEl(last),scroll)}
function play(){a.play().catch(e=>{if(e.name!=='AbortError')$('sndmsg').textContent='Запись не включилась. Проверь интернет и нажми «Играть» ещё раз.'})}
function tick(){
  draw();const c=cueAt(now());
  if(c!==last){last=c;show(c?c.i:-1,cueEl(c),Date.now()-touch>4000);store.set('time',now())}
  if(!a.paused)requestAnimationFrame(tick);
}
$('script').onclick=e=>{
  const p=e.target.closest('p[data-i]');if(!p)return;
  const el=e.target.closest('[data-t]')||p.querySelector('[data-t]');if(!el)return;
  seek(+el.dataset.t);show(+p.dataset.i,el,false);
  $('sndmsg').textContent=p.classList.contains('nr')?'Этой строчки в записи нет, играю с ближайшего места.':'';
  play();
};
$('sndplay').onclick=()=>a.paused?play():a.pause();
$('sndback').onclick=()=>jump(now()-5);$('sndfwd').onclick=()=>jump(now()+5);$('sndzero').onclick=()=>{jump(0);scrollTo({top:0})};
$('sndseek').oninput=e=>{drag=true;$('sndtime').textContent=mmss(+e.target.value)+' / '+mmss(DUR)};
$('sndseek').onchange=e=>{drag=false;jump(+e.target.value)};
let vol=store.get('vol',100),muted=false;
function setVol(){a.volume=vol/100;a.muted=muted||vol===0;$('sndvol').value=muted?0:vol;$('mute').textContent=a.muted?'🔇':vol<50?'🔉':'🔊';$('mute').setAttribute('aria-label',a.muted?'Включить звук':'Выключить звук')}
$('sndvol').oninput=e=>{vol=+e.target.value;muted=false;store.set('vol',vol);setVol()};
$('mute').onclick=e=>{e.preventDefault();if(a.muted){muted=false;if(!vol)vol=100}else muted=true;store.set('vol',vol);setVol()};
setVol();
a.onloadedmetadata=()=>{a.currentTime=want};
a.onplay=a.onpause=()=>{$('sndplay').textContent=a.paused?'▶ Играть':'⏸ Пауза';if(a.paused){store.set('time',now());wake?.release().catch(()=>{});wake=null}else{wakeOn();tgCheck();tick()}};
a.onwaiting=()=>{$('sndmsg').textContent='Загружаю запись…'};
a.onplaying=()=>{if($('sndmsg').textContent==='Загружаю запись…')$('sndmsg').textContent=''};
a.onerror=()=>{$('sndmsg').textContent='Запись не загрузилась. Проверь интернет и обнови страницу.'};
for(const x of['wheel','touchmove'])addEventListener(x,()=>touch=Date.now(),{passive:true});
const wakeOn=async()=>{try{if(!a.paused&&document.visibilityState==='visible')wake=await navigator.wakeLock?.request('screen')}catch(e){}}; // экран не гаснет
document.addEventListener('visibilitychange',wakeOn);

// ===== Telegram: актёры пишут боту роль и получают сообщение, когда подходит их реплика =====
const logs=[];
function scrPush(t){logs.push(t);$('tglog').innerHTML=logs.slice(-30).reverse().map(x=>`<div>${esc(x)}</div>`).join('')}
const ALIAS={МД:'медведь барри бартоломью мишка йоэль',АН:'ангел айк гавриил',ББ1:'вудворд стас',ББ2:'боб влад',ББ3:'роб',
 ИН1:'лили вера',ИН2:'мими элизабет',БЛ:'белка бетти беатрисс люба',ЗА1:'зайчиха молли лиля',ЗА2:'полли вита',ЗА3:'долли кира',ЗА4:'бакс полина',
 ВЛ:'волк марвин елисей',ОВ:'овечка овца сью сима',ПС:'пастор хью еля',МР:'мэр рик доусон иван',БЗ:'бэйзил бейзил базил коммерсант даниэль',
 ПП:'папа энди эндрю олег',ММ:'мама кэт кэтрин соня',ДЖ:'джейн маша',ПСТ:'пастушок пастух джек алена алёна',ОХ1:'егор',ОХ2:'савва',
 ГРМ1:'ваня',ГРМ2:'кирилл',ГРЖ1:'арина',ГРЖ2:'карина',ДРЖ:'дирижер дирижёр',ММА:'рассказчик'};
const opt={ahead:store.get('ahead',2),only:store.get('only',false),on:store.get('sndtg',true)};
const tg={token:store.get('tgtoken',''),subs:store.get('tgsubs',{}),offset:0,sent:{},timer:null,ok:false};
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
function findRole(text){
  const t=norm(text).replace(/[^а-яa-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean);
  const code=text.trim().toUpperCase();if(NAME[code])return[code];
  const sc={};
  for(const [r,a] of Object.entries(ALIAS)){for(const w of norm(a).split(' '))if(t.includes(w))sc[r]=(sc[r]||0)+1}
  if(t.some(w=>w.startsWith('охотник'))){const n=t.find(w=>/^[12]$/.test(w));if(n)sc['ОХ'+n]=(sc['ОХ'+n]||0)+2;else{sc.ОХ1=(sc.ОХ1||0)+1;sc.ОХ2=(sc.ОХ2||0)+1}}
  if(t.some(w=>w.startsWith('горожан'))){const f=t.some(w=>w.startsWith('горожанк')),n=t.find(w=>/^[12]$/.test(w))||'1';sc[(f?'ГРЖ':'ГРМ')+n]=(sc[(f?'ГРЖ':'ГРМ')+n]||0)+2}
  if(t.some(w=>w.startsWith('бобр'))){for(const r of['ББ1','ББ2','ББ3'])if(sc[r])sc[r]+=1}
  if(t.some(w=>w.startsWith('индейк'))){for(const r of['ИН1','ИН2'])if(sc[r])sc[r]+=1}
  if(t.some(w=>w.startsWith('зай'))){for(const r of['ЗА1','ЗА2','ЗА3','ЗА4'])if(sc[r])sc[r]+=1}
  const max=Math.max(0,...Object.values(sc));
  if(!max){for(const [p,g] of [['бобр',['ББ1','ББ2','ББ3']],['индейк',['ИН1','ИН2']],['зайч',['ЗА2','ЗА3','ЗА4']]])if(t.some(w=>w.startsWith(p)))return g;return[]}
  return Object.keys(sc).filter(r=>sc[r]===max);
}
const api=(m,p)=>fetch('https://api.telegram.org/bot'+tg.token+'/'+m,{method:'POST',body:new URLSearchParams(p||{})}).then(r=>r.json());
const sendVer={};
async function send(chat,text,tries=3){
  const v=sendVer[chat]=(sendVer[chat]||0)+1;
  for(let i=0;i<tries;i++){
    if(i&&sendVer[chat]!==v)return false; // уже ушло более свежее сообщение — старое не досылаем
    try{const r=await api('sendMessage',{chat_id:chat,text});if(r.ok)return true;
      if(r.error_code===403){scrPush('⚠ '+((tg.subs[chat]||{}).name||chat)+' заблокировал бота','w');return false}}catch(e){}
    await new Promise(r=>setTimeout(r,1500*(i+1)));
  }
  scrPush('⚠ Не удалось отправить в Telegram: '+((tg.subs[chat]||{}).name||chat),'w');return false;
}
function tgSave(){store.set('tgsubs',tg.subs);tgRender()}
function tgRender(){
  $('tgtoken').value=tg.token?'••••••••':'';
  const list=Object.entries(tg.subs);
  $('tgsubs').innerHTML=list.length?list.map(([id,s])=>`<div><span>${esc(s.name)} → <b>${esc(NAME[s.role]||s.role)}</b></span><button data-del="${esc(id)}">Убрать</button></div>`).join(''):(tg.ok?'<p class="note">Пока никто не написал боту свою роль.</p>':'');
}
$('tgsubs').onclick=e=>{const id=e.target.dataset?.del;if(id){send(id,'Уведомления отключены.');delete tg.subs[id];tgSave()}};
async function tgPoll(){
  if(!tg.token)return;
  try{
    const r=await fetch('https://api.telegram.org/bot'+tg.token+'/getUpdates?timeout=0&offset='+tg.offset).then(r=>r.json());
    if(!r.ok){$('tgstate').textContent=r.error_code===409?'⚠ Бот открыт ещё в одной вкладке или на другом устройстве — закрой лишнюю, иначе сообщения от актёров теряются.':'Telegram: '+(r.description||'ошибка');return}
    for(const u of r.result){
      tg.offset=u.update_id+1;
      const m=u.message;if(!m||!m.text)continue;
      const id=String(m.chat.id),who=[m.from?.first_name,m.from?.last_name].filter(Boolean).join(' ')||'без имени',txt=m.text.trim();
      if(/^\/?(стоп|stop)$/i.test(txt)){delete tg.subs[id];tgSave();send(id,'Ок, больше не пишу. Чтобы снова включить — напиши свою роль.');continue}
      const roles=findRole(txt.replace(/^\/start\s*/,''));
      if(roles.length===1){tg.subs[id]={role:roles[0],name:who};tgSave();
        const n=SAY.filter(i=>L[i].who.includes(roles[0])).length;
        send(id,'✅ Записал: '+NAME[roles[0]]+' ('+n+' реплик).\nКогда по дорожке подойдёт твоя очередь, пришлю «Готовься», а на последней реплике перед тобой — «ТВОЙ ВЫХОД».\nНапиши «стоп», чтобы отключить.');}
      else if(roles.length>1)send(id,'Уточни, кто ты: '+roles.map(r=>NAME[r]).join(', '));
      else send(id,'Привет! Напиши свою роль, например: медведь, ангел, бобр Боб, индейка Лили, зайчонок Бакс, мэр, Джейн, охотник 1.');
    }
  }catch(e){$('tgstate').textContent='Нет связи с Telegram'}
}
async function tgStart(){
  clearInterval(tg.timer);if(!tg.token){tg.ok=false;$('tgstate').textContent='';tgRender();return}
  try{const r=await api('getMe');
    if(!r.ok){tg.ok=false;$('tgstate').textContent='Токен не подошёл: '+(r.description||'');tgRender();return}
    tg.ok=true;$('tgstate').textContent='Бот подключён: @'+r.result.username+' — актёры пишут ему свою роль.';
  }catch(e){$('tgstate').textContent='Нет связи с Telegram';}
  tgRender();tgPoll();tg.timer=setInterval(tgPoll,4000);
}
$('tgconnect').onclick=()=>{const v=$('tgtoken').value.trim();if(!v||v.startsWith('•'))return;tg.token=v;store.set('tgtoken',v);tgStart()};
$('tgoff').onclick=()=>{tg.token='';store.set('tgtoken','');tg.ok=false;tgStart()};
$('tgtest').onclick=()=>{const l=Object.keys(tg.subs);if(!l.length){$('tgstate').textContent='Некому отправлять: пусть актёры напишут боту роль.';return}
  l.forEach(id=>send(id,'🔔 Тест суфлёра: уведомления работают. Ты — '+(NAME[tg.subs[id].role]||'')));$('tgstate').textContent='Тест отправлен: '+l.length};
function tgCheck(){
  if(!tg.ok||a.paused||!opt.on)return; // сообщения уходят, только пока дорожка играет
  for(const [id,s] of Object.entries(tg.subs)){
    const mine=SAY.filter(i=>L[i].who.includes(s.role));
    const ent=new Set();mine.forEach((i,k)=>{const p=k?mine[k-1]:-1;if(k===0||SAY.filter(j=>j>p&&j<i).length>=8)ent.add(i)});
    const next=mine.find(i=>i>pos&&(!opt.only||ent.has(i)));if(next==null)continue;
    const left=SAY.filter(j=>j>pos&&j<next).length,isE=ent.has(next);
    const prev=SAY.filter(j=>j<next).pop(),cue=prev!=null?whoName(L[prev])+': «'+L[prev].text+'»':'';
    const kind=left===0?'go':left<=opt.ahead?'ready':null;if(!kind)continue;
    const key=id+'|'+next+'|'+kind;if(tg.sent[key])continue;tg.sent[key]=1;
    scrPush(mmss(now())+' · '+s.name+' ('+(NAME[s.role]||s.role)+'): '+(kind==='go'?'выход':'готовься'));
    if(kind==='go')send(id,'🔴 '+(isE?'ТВОЙ ВЫХОД!':'ТВОЯ РЕПЛИКА!')+'\nСейчас: '+cue+'\nТы: «'+L[next].text+'»');
    else send(id,'🟡 Готовься'+(isE?' к выходу':'')+': через '+left+' '+plural(left)+'.\nЖди: '+cue);
  }
}
$('ahead').value=opt.ahead;$('onlyEntry').checked=opt.only;$('sndtg').checked=opt.on;
$('ahead').onchange=e=>{opt.ahead=+e.target.value;store.set('ahead',opt.ahead)};
$('onlyEntry').onchange=e=>{opt.only=e.target.checked;store.set('only',opt.only)};
$('sndtg').onchange=e=>{opt.on=e.target.checked;store.set('sndtg',opt.on);tgCheck()};
tgStart();
jump(want,want>0);
}
