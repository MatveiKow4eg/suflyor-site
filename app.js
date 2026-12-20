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
const STOP=new Set('что это как так все всё вот тут там нас вас его она они оно мне меня тебя тебе уже еще ещё был была были быть где кто только если когда нет даже для при без или ну ведь вы мы ты он мой моя мои твой наш наша наши ваш ваша чтоб чтобы тоже этот эта эти того тот себя может есть просто очень там'.split(' '));

const stem=w=>w.slice(0,5);
const words=s=>s.toLowerCase().replace(/ё/g,'е').replace(/\([^)]*\)/g,' ').replace(/[^а-яa-z0-9]+/g,' ').split(' ').filter(w=>w.length>=3&&!STOP.has(w)).map(stem);

// все слова подряд (для «первых слов» реплики)
const tok=s=>s.toLowerCase().replace(/ё/g,'е').replace(/\([^)]*\)/g,' ').replace(/[^а-яa-z0-9]+/g,' ').split(' ').filter(Boolean).map(w=>w.slice(0,4));
// разбор сценария
const L=[];
for(const raw of document.getElementById('text').textContent.split('\n')){
  const t=raw.trim(); if(!t) continue;
  if(t.startsWith('# ')){L.push({k:'sc',text:t.slice(2)});continue}
  const m=t.match(/^([А-ЯЁ]{2,9})(\d(?:\/\d)*)?\s*:\s*(.*)$/);
  if(!m){L.push({k:'dir',text:t});continue}
  const base=m[1],nums=m[2]?m[2].split('/'):null;
  const who=nums?nums.map(n=>base+n):(GROUP[base]||[base]);
  L.push({k:'say',raw:t,code:m[1]+(m[2]||''),who,text:m[3],keys:[...new Set(words(m[3]))],head:tok(m[3]).slice(0,4)});
}
const SAY=L.map((l,i)=>l.k==='say'?i:-1).filter(i=>i>=0);
// таймкоды записи: строка сценария → фразы [секунда, текст, нет в записи]. Одинаковые строки идут по порядку.
{const q={};for(const t of (typeof TIMES==='undefined'?[]:TIMES))(q[t.x]=q[t.x]||[]).push(t.p);
 for(const i of SAY){const p=(q[L[i].raw]||[]).shift();if(p)L[i].snd=p}}

const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem('suf_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('suf_'+k,JSON.stringify(v))}catch(e){}}};

const snd={a:new Audio(),last:null}; // дорожка спектакля
snd.a.preload='none';snd.a.src='zapis.mp3';
let sndPh=null;
let role=store.get('role',null), pos=store.get('pos',-1), mine=[], entries=new Set(), alerted={};
const opt={ahead:store.get('ahead',2),only:store.get('only',false),vib:store.get('vib',true),beep:store.get('beep',false)};

$('roles').innerHTML=ROLES.map(r=>{
  const n=SAY.filter(i=>L[i].who.includes(r[0])).length;
  return `<button data-r="${r[0]}" class="${r[0]==='МД'?'me':''}"><b>${r[1]}</b><span>${r[2]?r[2]+' · ':''}${n} реплик</span></button>`
}).join('');
$('roles').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.r)};

function choose(r){
  role=r;store.set('role',r);
  mine=SAY.filter(i=>L[i].who.includes(r));
  entries=new Set();
  mine.forEach((i,k)=>{const prev=k?mine[k-1]:-1;const between=SAY.filter(j=>j>prev&&j<i).length;if(k===0||between>=8)entries.add(i)});
  alerted={};
  $('pick').style.display='none';$('stage').style.display='block';document.body.classList.add('snd');
  $('who').textContent=NAME[r]+' — '+mine.length+' реплик, '+entries.size+' выходов';
  renderScript();update();
}
$('back').onclick=()=>{snd.a.pause();document.body.classList.remove('snd');$('stage').style.display='none';$('pick').style.display='block';};

function esc(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderScript(){
  $('script').innerHTML=L.map((l,i)=>l.k==='sc'?`<p class="sc">${esc(l.text)}</p>`:
    l.k==='dir'?`<p class="dir" data-i="${i}">${esc(l.text)}</p>`:
    `<p data-i="${i}" class="${l.who.includes(role)?'mine':''}${l.snd&&l.snd.every(p=>p[2])?' nr':''}"><b>${esc(NAME[l.code]||l.code)}</b>${l.snd?l.snd.map(p=>`<span data-t="${p[0]}">${esc(p[1])}</span>`).join(' '):esc(l.text)}</p>`).join('');
  sndPh=null;mark();
}
$('script').onclick=e=>{const p=e.target.closest('p[data-i]');if(!p)return;const i=+p.dataset.i;sndLine(i,e.target.closest('[data-t]'))};
$('next').onclick=()=>{const n=SAY.find(j=>j>pos);if(n!=null)sndLine(n)};
$('prev').onclick=()=>{const p=SAY.filter(j=>j<pos).pop();if(p!=null)sndLine(p)};

function mark(scroll){
  document.querySelectorAll('#script p.cur').forEach(p=>p.classList.remove('cur'));
  const p=document.querySelector(`#script p[data-i="${pos}"]`);
  if(p){p.classList.add('cur');if(scroll)p.scrollIntoView({block:'center',behavior:'smooth'})}
}
function setPos(i){
  pos=i;store.set('pos',i);
  mark(true);update();
}

// состояние и сигналы
function update(){
  tgCheck();stageDraw();
  const st=$('status');
  let next=mine.find(i=>i>pos);
  if(opt.only){const e=mine.filter(i=>entries.has(i)&&i>pos)[0];
    // если идёт серия моих реплик — следующий выход, иначе ближайшая
    next=e;}
  if(next==null){st.className='';$('big').textContent='Твоих реплик больше нет 🎉';$('small').textContent='';$('cue').innerHTML='';return}
  const left=SAY.filter(j=>j>pos&&j<next).length; // сколько чужих реплик осталось до твоей
  const isEntry=entries.has(next);
  const before=SAY.filter(j=>j<next).slice(-2);
  $('cue').innerHTML=before.map(j=>`<div><i>${esc(NAME[L[j].code]||L[j].code)}:</i> ${esc(L[j].text)}</div>`).join('')+
    `<div class="mine"><i>ТЫ:</i> ${esc(L[next].text)}</div>`;
  if(left===0){
    st.className='go';
    $('big').textContent=isEntry?'ТВОЙ ВЫХОД!':'ТВОЯ РЕПЛИКА!';
    $('small').textContent='Сейчас говорят последнюю реплику перед тобой';
    signal(next,'go');
  }else if(left<=opt.ahead){
    st.className='ready';
    $('big').textContent=isEntry?'Готовься к выходу':'Готовься';
    $('small').textContent='Через '+left+' '+plural(left)+' — ты';
    signal(next,'ready');
  }else{
    st.className='';
    $('big').textContent=snd.a.paused?'Запись на паузе':'Идёт запись…';
    $('small').textContent=(isEntry?'Следующий выход':'Следующая реплика')+' через '+left+' '+plural(left)+'. Жди слова:';
  }
}
const plural=n=>n%10===1&&n%100!==11?'реплику':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'реплики':'реплик');

let actx;
function signal(i,kind){
  const key=i+kind;if(alerted[key])return;alerted[key]=1;
  if(opt.vib&&navigator.vibrate)navigator.vibrate(kind==='go'?[500,150,500,150,500]:[200]);
  if(opt.beep){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=kind==='go'?880:520;g.gain.value=.15;o.connect(g).connect(actx.destination);o.start();o.stop(actx.currentTime+(kind==='go'?.6:.2))}catch(e){}}
}

// ===== Экран сцены и журнал сообщений =====
const scrCss=document.createElement('style');
scrCss.textContent=`#scr{background:#050b08;border:1px solid var(--line);border-radius:14px;margin:10px 0;overflow:hidden}
#scr .h{display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:13px;color:var(--dim);border-bottom:1px solid var(--line)}
#scr .dot{width:10px;height:10px;border-radius:50%;background:#555}
#scr.on .dot{background:var(--red);animation:blink 1s infinite}
@keyframes blink{50%{opacity:.3}}
#scrlog{height:96px;overflow-y:auto;padding:6px 12px;font-size:15px;line-height:1.4}
#scrlog div{padding:2px 0}
#scrlog .m{color:var(--gold);font-size:14px}
#scrlog .i{color:var(--dim);font-style:italic}
#scrlog .t{color:#7cc4ff;font-size:14px}
#scrlog .w{color:#ff8a7a;font-size:14px}
#stg{background:#050b08;border:1px solid var(--line);border-radius:14px;margin:10px 0;padding:12px}
#stg .top{display:flex;justify-content:space-between;font-size:13px;color:var(--dim)}
#stg .bar{height:6px;background:#1b2a23;border-radius:3px;overflow:hidden;margin:6px 0 10px}
#stg .bar i{display:block;height:100%;background:var(--gold);transition:width .4s}
#stg .ln{border-radius:12px;padding:8px 12px;margin:6px 0;border:2px solid transparent}
#stg .ln b{display:block;font-size:13px;color:var(--dim);font-weight:600;margin-bottom:2px}
#stg .prev{opacity:.45;font-size:14px;padding:2px 12px}
#stg .now{border-color:var(--gold);background:#1f2a12;font-size:21px;line-height:1.35}
#stg .now b{color:var(--gold);font-size:14px}
#stg .nxt{border:2px dashed #46685a;font-size:16px;line-height:1.4}
#stg .me{border-color:var(--red);background:#2b1411}
#stg .me b{color:#ff8a7a}
#stg mark{background:none;color:#fff;text-decoration:underline 3px var(--gold);text-underline-offset:5px}
#stg .nxt mark{text-decoration-color:#7cc4ff}
#stg .dir{font-size:13px;color:var(--dim);font-style:italic;margin:2px 12px}
@media(prefers-reduced-motion:reduce){#scr.on .dot{animation:none}}`;
document.head.appendChild(scrCss);
const scrBox=document.createElement('div');scrBox.id='scr';
scrBox.innerHTML='<div class="h"><span class="dot"></span>Журнал сообщений в Telegram</div><div id="scrlog"><div class="i">Пока ничего не отправлено.</div></div>';
$('heard').replaceWith(scrBox);
const stgBox=document.createElement('div');stgBox.id='stg';scrBox.before(stgBox);
let curHeard=new Set(),nxtHeard=new Set();
function hl(text,set){return text.split(/(\s+)/).map(w=>{const k=words(w)[0];return k&&set.has(k)?`<mark>${esc(w)}</mark>`:esc(w)}).join('')}
function whoName(j){return NAME[L[j].code]||L[j].code}
function stLine(j,c,set,label){const me=L[j].who.includes(role);
  return `<div class="ln ${c}${me&&c!=='prev'?' me':''}"><b>${label||''}${me?'ТЫ · ':''}${esc(whoName(j))}</b>${hl(L[j].text,set)}</div>`}
function stageDraw(){
  if(!$('stg'))return;
  const idx=SAY.indexOf(pos),prev=idx>0?SAY[idx-1]:null,nxt=SAY.find(j=>j>pos);
  let h=`<div class="top"><span>🎭 Сейчас на сцене</span><span>реплика ${idx+1} из ${SAY.length}</span></div><div class="bar"><i style="width:${(idx+1)/SAY.length*100}%"></i></div>`;
  if(prev!=null)h+=stLine(prev,'prev',new Set());
  h+=idx>=0?stLine(pos,'now',curHeard,'Говорит: '):'<div class="ln now"><b>Ждём начала</b>Спектакль ещё не начался</div>';
  if(nxt!=null){h+=L.slice(pos+1,nxt).filter(l=>l.k!=='say').map(l=>`<div class="dir">${esc(l.text)}</div>`).join('');h+=stLine(nxt,'nxt',nxtHeard,'Дальше: ')}
  else h+='<div class="dir">Конец спектакля 🎉</div>';
  $('stg').innerHTML=h;
}
let scrLines=[],scrInt='';
function scrDraw(){
  const log=$('scrlog');
  log.innerHTML=scrLines.map(l=>`<div class="${l.c}">${esc(l.t)}</div>`).join('')+(scrInt?`<div class="i">${esc(scrInt)}</div>`:'');
  log.scrollTop=log.scrollHeight;
}
function scrPush(t,c){scrLines.push({t,c});scrLines=scrLines.slice(-40);scrDraw()}

const restartBtn=document.createElement('button');restartBtn.textContent='⏮ С начала';
$('next').after(restartBtn);
restartBtn.onclick=()=>{if(!confirm('Начать спектакль с самого начала?'))return;scrPush('— спектакль с начала —','m');sndSeek(0);sndMark(null);sndHeard(null);setPos(-1);scrollTo({top:0,behavior:'smooth'})};
// экран не гаснет, пока идёт запись
let wake=null;
const wakeOn=async()=>{try{if(!snd.a.paused&&document.visibilityState==='visible')wake=await navigator.wakeLock?.request('screen')}catch(e){}};
document.addEventListener('visibilitychange',wakeOn);

// настройки
$('ahead').value=opt.ahead;$('onlyEntry').checked=opt.only;$('vib').checked=opt.vib;$('beep').checked=opt.beep;
$('ahead').onchange=e=>{opt.ahead=+e.target.value;store.set('ahead',opt.ahead);update()};
$('onlyEntry').onchange=e=>{opt.only=e.target.checked;store.set('only',opt.only);update()};
$('vib').onchange=e=>{opt.vib=e.target.checked;store.set('vib',opt.vib)};
$('beep').onchange=e=>{opt.beep=e.target.checked;store.set('beep',opt.beep)};


// ===== Дорожка: место в сценарии берём из таймкодов записи, микрофон не нужен =====
const CUES=SAY.flatMap(i=>(L[i].snd||[]).filter(p=>!p[2]).map(p=>({t:p[0],i}))).sort((a,b)=>a.t-b.t);
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const sndEl=c=>c&&document.querySelector(`#script p[data-i="${c.i}"] [data-t="${c.t}"]`);
let sndWant=0,sndDrag=false;
const sndNow=()=>snd.a.readyState?snd.a.currentTime:sndWant;
function cueAt(t){let lo=0,hi=CUES.length;while(lo<hi){const m=lo+hi>>1;CUES[m].t<=t+.05?lo=m+1:hi=m}return lo?CUES[lo-1]:null}
function sndMark(el){if(sndPh===el)return;sndPh?.classList.remove('ph');sndPh=el;el?.classList.add('ph')}
function sndHeard(c){curHeard=new Set(c&&L[c.i].snd?L[c.i].snd.filter(p=>p[0]<=c.t).flatMap(p=>words(p[1])):[]);nxtHeard=new Set()}
function sndSeek(t){sndWant=Math.max(0,t);if(snd.a.readyState)snd.a.currentTime=sndWant;snd.last=cueAt(sndWant);alerted={};tg.sent={};sndDraw()}
function sndPlay(){snd.a.play().catch(e=>{if(e.name!=='AbortError')$('sndmsg').textContent='Запись не включилась. Проверь интернет и нажми «Играть» ещё раз.'})}
function sndLine(i,el){
  const s=L[i].k==='say'?i:SAY.find(j=>j>i);if(s==null)return;
  el=el||document.querySelector(`#script p[data-i="${s}"] [data-t]`);
  if(!el){$('sndmsg').textContent='Для этой строчки нет времени в записи.';setPos(s);return}
  const t=+el.dataset.t,p=L[s].snd.find(p=>p[0]===t);
  sndSeek(t);sndMark(el);setPos(s);sndHeard({i:s,t});stageDraw();
  $('sndmsg').textContent=p&&p[2]?'Этой строчки в записи нет, играю с ближайшего места.':'';
  sndPlay();
}
function sndDraw(){const t=sndNow();if(!sndDrag)$('sndseek').value=t;$('sndtime').textContent=mmss(t)+' / '+mmss(2928)}
function sndTick(){
  sndDraw();const c=cueAt(sndNow());
  if(c!==snd.last){snd.last=c;sndHeard(c);sndMark(sndEl(c));if(c&&c.i!==pos){pos=c.i;store.set('pos',pos);mark(true);update()}else stageDraw()}
  if(!snd.a.paused)requestAnimationFrame(sndTick);
}
$('sndplay').onclick=()=>snd.a.paused?sndPlay():snd.a.pause();
const sndJump=t=>{sndSeek(Math.min(t,2927));const c=snd.last;sndMark(sndEl(c));pos=c?c.i:-1;store.set('pos',pos);sndHeard(c);mark(true);update()};
$('sndback').onclick=()=>sndJump(sndNow()-5);
$('sndfwd').onclick=()=>sndJump(sndNow()+5);
$('sndseek').oninput=e=>{sndDrag=true;$('sndtime').textContent=mmss(+e.target.value)+' / '+mmss(2928)};
$('sndseek').onchange=e=>{sndDrag=false;sndJump(+e.target.value)};
snd.a.onloadedmetadata=()=>{snd.a.currentTime=sndWant};
snd.a.onplay=snd.a.onpause=()=>{$('sndplay').textContent=snd.a.paused?'▶ Играть':'⏸ Пауза';$('scr').classList.toggle('on',!snd.a.paused);update();if(snd.a.paused){try{wake&&wake.release()}catch(e){}}else{wakeOn();sndTick()}};
snd.a.onwaiting=()=>{$('sndmsg').textContent='Загружаю запись…'};
snd.a.onplaying=()=>{if($('sndmsg').textContent==='Загружаю запись…')$('sndmsg').textContent=''};
snd.a.onerror=()=>{$('sndmsg').textContent='Запись не загрузилась. Проверь интернет и обнови страницу.'};
// после перезагрузки продолжаем с того же места
if(pos>=0&&L[pos]?.snd){sndWant=L[pos].snd[0][0]}
sndDraw();

// ===== Telegram: ноутбук играет дорожку, актёры получают сообщения =====
const ALIAS={МД:'медведь барри бартоломью мишка йоэль',АН:'ангел айк гавриил',ББ1:'вудворд стас',ББ2:'боб влад',ББ3:'роб',
 ИН1:'лили вера',ИН2:'мими элизабет',БЛ:'белка бетти беатрисс люба',ЗА1:'зайчиха молли лиля',ЗА2:'полли вита',ЗА3:'долли кира',ЗА4:'бакс полина',
 ВЛ:'волк марвин елисей',ОВ:'овечка овца сью сима',ПС:'пастор хью еля',МР:'мэр рик доусон иван',БЗ:'бэйзил бейзил базил коммерсант даниэль',
 ПП:'папа энди эндрю олег',ММ:'мама кэт кэтрин соня',ДЖ:'джейн маша',ПСТ:'пастушок пастух джек алена алёна',ОХ1:'егор',ОХ2:'савва',
 ГРМ1:'ваня',ГРМ2:'кирилл',ГРЖ1:'арина',ГРЖ2:'карина',ДРЖ:'дирижер дирижёр',ММА:'рассказчик'};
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
  if(!tg.ok||snd.a.paused||!$('sndtg').checked)return; // сообщения уходят только пока дорожка играет
  for(const [id,s] of Object.entries(tg.subs)){
    const mineR=SAY.filter(i=>L[i].who.includes(s.role));
    let next=mineR.find(i=>i>pos);if(next==null)continue;
    const ent=new Set();mineR.forEach((i,k)=>{const p=k?mineR[k-1]:-1;if(k===0||SAY.filter(j=>j>p&&j<i).length>=8)ent.add(i)});
    if(opt.only)next=mineR.find(i=>i>pos&&ent.has(i));if(next==null)continue;
    const left=SAY.filter(j=>j>pos&&j<next).length,isE=ent.has(next);
    const prev=SAY.filter(j=>j<next).pop(),cue=prev!=null?(NAME[L[prev].code]||L[prev].code)+': «'+L[prev].text+'»':'';
    const kind=left===0?'go':left<=opt.ahead?'ready':null;if(!kind)continue;
    const key=id+'|'+next+'|'+kind;if(tg.sent[key])continue;tg.sent[key]=1;
    scrPush('📨 '+s.name+' ('+(NAME[s.role]||s.role)+'): '+(kind==='go'?'ВЫХОД':'готовься'),'t');
    if(kind==='go')send(id,'🔴 '+(isE?'ТВОЙ ВЫХОД!':'ТВОЯ РЕПЛИКА!')+'\nСейчас: '+cue+'\nТы: «'+L[next].text+'»');
    else send(id,'🟡 Готовься'+(isE?' к выходу':'')+': через '+left+' '+plural(left)+'.\nЖди: '+cue);
  }
}
$('prev').addEventListener('click',()=>{tg.sent={}});
$('sndtg').checked=store.get('sndtg',true);$('sndtg').onchange=e=>{store.set('sndtg',e.target.checked);update()};
tgStart();

if(role&&NAME[role])choose(role);
}
