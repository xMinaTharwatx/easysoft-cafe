// The home page: a small cafe that really runs, the cashier's screen taken apart, and a day that passes as you scroll.
(function(){
const $=(s,o=document)=>o.querySelector(s),$$=(s,o=document)=>[...o.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lang=()=>document.documentElement.lang==='en'?1:0,say=(ar,en)=>lang()?en:ar,money=v=>'$'+v.toFixed(2);

// ---- The cafe. One second is one minute; the hour costs 12, as in the pictures.
const RATE=12/60,floor=$('.floor'),hall=$('.hall'),counter=$('.counter');
const marks={free:'<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M3 19h18"/>',open:'<path d="M12 12c-2-3-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1 6-4zm0 0c2 3 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1-6 4z"/>',limited:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',member:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',paused:'<path d="M8 5v14M16 5v14"/>',off:'<path d="M6 6l12 12M18 6L6 18"/>',ending:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'};
const names={free:['فاضي ومستني زبون','Free, waiting for a customer'],open:['دورة مفتوحة','Open session'],limited:['دورة محدودة، مدفوعة مقدم','Limited session, paid in advance'],ending:['وقته قرّب يخلص','Time is nearly over'],member:['عضو، الوقت من رصيده','A member, on their balance'],paused:['موقوف مؤقتاً','Paused'],off:['مقفول','Turned off']};
const plan=[['open',{t:92,o:5}],['limited',{left:49}],['member',{t:48,o:15}],['free'],['limited',{left:8}],['open',{t:60}],['off'],['member',{t:20}],['paused',{t:95,o:5,was:'open'}],['limited',{left:74}],['open',{t:75,ps:1,name:'PS4-1'}],['free',{ps:1,name:'PS5-1'}]];
let taken=640,dark=0,picked,touched=0,last=['',''];
const pcs=plan.map(([s,more],i)=>{const b=document.createElement('button');b.type='button';b.className='pc';b.style.left=80+(i%4)*190+'px';b.style.top=86+Math.floor(i/4)*182+'px';
  b.innerHTML='<i class="shade"></i><i class="glow"></i><i class="l"></i><i class="r"></i><i class="f"></i><i class="t"></i><i class="keys"></i><i class="stand"></i><i class="back"></i><i class="edge"><i class="face"></i></i><i class="seat"></i><i class="lean"></i>';
  const p={b,name:'PC'+String(i+1).padStart(2,'0'),s,t:0,left:0,o:0,shown:'',...more};if(p.ps)b.classList.add('ps');b.onclick=()=>{pick(p);touched=Date.now();};floor.append(b);return p;});
const state=p=>dark?'off':p.s==='limited'&&p.left<=10?'ending':p.s,due=p=>(p.s==='open'||p.s==='paused'&&p.was==='open'?p.t*RATE:0)+p.o;
const label=p=>{const s=state(p);if(s==='free'||s==='off')return p.name;if(p.s==='limited'||p.s==='paused'&&p.was==='limited')return p.left+say(' د',' min');return money(due(p));};
function draw(p){const s=state(p),text=label(p),key=s+text;if(key===p.shown)return;p.shown=key;p.b.dataset.s=s;$('.face',p.b).innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+marks[s]+'</svg><b>'+text+'</b>';p.b.setAttribute('aria-label',p.name+': '+names[s][lang()]);}
function board(){const busy=pcs.filter(p=>!['free','off'].includes(p.s)).length;$('.board').innerHTML=dark?'':`<span>${say('إيراد النهارده','Taken today')}<b dir="ltr">${money(taken)}</b></span><span>${say('شغالين','In use')}<b>${busy}</b></span><span>${say('فاضيين','Free')}<b>${pcs.filter(p=>p.s==='free').length}</b></span>`;}
function log(ar,en){last=[ar,en];$('.last').textContent=last[lang()];}
const acts={
  open:[['دورة مفتوحة','Open session'],p=>{p.s='open';p.t=p.o=0;log(p.name+': بدأت دورة مفتوحة، والعداد ماشي.',p.name+': open session started; the meter is running.');}],
  hour:[['60 دقيقة بـ12','60 min for 12'],p=>{p.s='limited';p.left=60;p.t=p.o=0;taken+=12;log(p.name+': 60 دقيقة مدفوعين مقدم.',p.name+': 60 minutes, paid in advance.');}],
  more:[['زوّد 15 دقيقة','15 min more'],p=>{p.left+=15;taken+=3;log(p.name+': اتضاف 15 دقيقة بـ3.',p.name+': 15 minutes added for 3.');}],
  tea:[['ضيف شاي بـ5','Add tea for 5'],p=>{p.o+=5;log(p.name+': شاي اتضاف على الحساب.',p.name+': tea added to the bill.');}],
  pause:[['وقّف مؤقتاً','Pause'],p=>{p.was=p.s;p.s='paused';log(p.name+': العداد وقف لحد ما تكمّل.',p.name+': the meter stands still until you resume.');}],
  resume:[['كمّل','Resume'],p=>{p.s=p.was;log(p.name+': كمّل من نفس الدقيقة.',p.name+': went on from the same minute.');}],
  end:[['إنهاء وحساب','End and bill'],p=>{const d=due(p),member=(p.was==='member'&&p.s==='paused')||p.s==='member';taken+=d;log(p.name+(d?': اتقفل، والحساب '+money(d)+' دخل الدرج.':member?': العضو خرج، وباقي رصيده محفوظ.':': اتقفل، وكان مدفوع مقدم.'),p.name+(d?': ended; '+money(d)+' went into the drawer.':member?': the member left; their balance is kept.':': ended; it was paid in advance.'));p.s='free';p.t=p.left=p.o=0;p.wait=20;}],
  wake:[['شغّل الجهاز','Turn it on'],p=>{p.s='free';log(p.name+': اشتغل من مكانك من غير ما تقوم.',p.name+': turned on without leaving your chair.');}]};
const offered=p=>({free:['open','hour'],off:['wake'],open:['tea','pause','end'],member:['tea','end'],limited:['more','tea','end'],paused:['resume','end']})[p.s];
let wrote='';
function desk(){const p=picked,s=state(p);counter.dataset.s=s;$('.who').textContent=p.name;$('.state').textContent=dark?say('الكهربا قاطعة','Power is out'):names[s][lang()];
  $('.money').textContent=['free','off'].includes(p.s)?'':p.s==='limited'||p.was==='limited'&&p.s==='paused'?p.left+say(' دقيقة',' min')+(p.o?' + '+money(p.o):''):money(due(p));
  const key=[lang(),dark,...offered(p)].join();if(key===wrote)return;wrote=key;
  $('.acts').replaceChildren(...offered(p).map(id=>{const b=document.createElement('button');b.type='button';b.textContent=acts[id][0][lang()];b.disabled=!!dark;b.className=id==='end'?'stop':'';b.onclick=()=>{acts[id][1](p);touched=Date.now();all();};return b;}));}
function all(){pcs.forEach(draw);board();desk();}
function pick(p){picked=p;pcs.forEach(x=>x.b.classList.toggle('on',x===p));wrote='';desk();}
function minute(){if(dark)return;
  for(const p of pcs){if(p.s==='open'||p.s==='member')p.t++;else if(p.s==='limited'&&--p.left<=0){log(p.name+': الوقت خلص والجهاز اتقفل لوحده.',p.name+': time is over and the station locked itself.');taken+=p.o;p.s='free';p.o=p.left=0;p.wait=12;}
    else if(p.s==='free'&&p.wait>0&&--p.wait===0&&p!==picked)acts.hour[1](p);}
  if(Date.now()-touched>15000&&Math.random()<.07){const busy=pcs.filter(p=>['open','member','limited'].includes(p.s)&&p.o<20);if(busy.length)acts.tea[1](busy[Math.floor(Math.random()*busy.length)]);}
  all();}
$('.cut').onclick=()=>{if(dark)return;dark=1;touched=Date.now();hall.classList.add('dark');counter.classList.add('dark');
  log('الكهربا قطعت: كل العدادات واقفة.','The power is out: every meter stands still.');all();
  setTimeout(()=>{dark=0;hall.classList.remove('dark');counter.classList.remove('dark');let left=0;for(const p of pcs)if(p.s==='member'){p.s='free';p.t=0;taken+=p.o;p.o=0;left++;}
    log('الكهربا رجعت: الدورات كمّلت من نفس الدقيقة'+(left?'، والأعضاء اتحاسبوا لحد الانقطاع بس.':'.'),'Power is back: sessions went on from the same minute'+(left?', and members were charged only up to the cut.':'.'));all();},4200);};
// The pictures that move with the page are fetched ahead, so nothing is grey when it arrives.
const ahead=()=>['.layers','.window','.fan'].flatMap(part=>$$(part+' [data-l='+(lang()?'en':'ar')+'] img')).forEach(i=>i.loading='eager');
addEventListener('language',()=>{ahead();pcs.forEach(p=>p.shown='');wrote='';$('.last').textContent=last[lang()];all();});
ahead();pick(pcs[0]);log('دوس على أي جهاز وجرّب.','Click any station and try it.');all();
let seen=true;new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(hall);
setInterval(()=>{if(seen&&!document.hidden)minute();},1000);
const fit=()=>floor.style.setProperty('--fit',Math.min(1.25,hall.clientWidth/1080,hall.clientHeight/700).toFixed(3));fit();addEventListener('resize',fit);
if(!calm)$('.hero').addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;floor.style.setProperty('--turn',-33+(e.clientX/innerWidth-.5)*14+'deg');floor.style.setProperty('--tilt',57-(e.clientY/innerHeight-.5)*9+'deg');});

// ---- The screen, taken apart as it reaches the middle of the window; a part lights up with its line.
const apart=$('.apart'),spread=()=>{const r=apart.getBoundingClientRect(),h=innerHeight;apart.style.setProperty('--x',calm?1:Math.min(1,Math.max(0,(h*.9-r.top)/(h*.55))).toFixed(3));};
$$('.parts li').forEach(li=>{const pieces=()=>$$('.layers>div').map(d=>d.children[li.dataset.part]);li.onpointerenter=()=>{pieces().forEach(p=>p.classList.add('lit'));apart.classList.add('one');};li.onpointerleave=()=>{pieces().forEach(p=>p.classList.remove('lit'));apart.classList.remove('one');};});

// ---- The day: the step nearest the middle of the window chooses the picture and the sky.
const steps=$$('.step'),shots=$$('.window .pair'),frame=$('.window'),clock=$('.window time');let now=-1;
function passing(){let best=0,near=1e9;steps.forEach((s,i)=>{const r=s.getBoundingClientRect(),d=Math.abs((r.top+r.bottom)/2-innerHeight*.52);if(d<near){near=d;best=i;}});
  if(best===now)return;now=best;steps.forEach((s,i)=>s.classList.toggle('now',i===best));shots.forEach((s,i)=>{s.dataset.at=i<best?'past':i>best?'next':'here';});
  frame.style.setProperty('--a',steps[best].style.getPropertyValue('--a'));frame.style.setProperty('--b',steps[best].style.getPropertyValue('--b'));clock.textContent=$('time',steps[best]).textContent;}
let due2=0;const moved=()=>{due2=0;spread();passing();};addEventListener('scroll',()=>{if(!due2)due2=requestAnimationFrame(moved);},{passive:true});addEventListener('resize',moved);moved();
})();
