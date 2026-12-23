// The assistant. It runs here in the page without the internet: it matches the question with the answers written in
// answers.js, then with the guide's own sections (search.js), and says so when it finds neither.
(function(){
const $=(s,o=document)=>o.querySelector(s),en=()=>document.documentElement.lang==='en'?1:0,t=(a,b)=>en()?b:a;
const byId=new Map(ANSWERS.map(a=>[a.id,a])),here=location.pathname.split('/').pop()||'index.html';

// ---- Words. Spellings, prefixes and endings of the same word become one; so do words that mean the same.
const plain=s=>s.toLowerCase().replace(/<[^>]+>/g,' ').replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const same={};for(const g of ['زبون عميل زباين عملا customer client','دوره جلسه جلسات دورات session','صراف كاشير cashier','ورديه شيفت shift','باسورد مرور السر password','تعرفه تعريفه تسعير tariff','نت انترنت internet','كهربا كهرباء النور electricity','جهاز كمبيوتر اجهزه كمبيوترات بيسي pc station computer','بلايستيشن بلاستيشن بليستيشن بلايستيشين سوني playstation ps','فلاشه فلاشات فلاش usb','موبايل تليفون تلفون فون phone','تحديث احدث ابديت update','بونص مكافاه مكافات bonus','ثبت تثبيت اثبت اسطب انصب install','مشروب مشاريب مشروبات drink','اشحن شحن اشحنله topup','انقل نقل ينقل move','اقفل قفل يقفل تقفل اقفله','افتح فتح يفتح تفتح افتحله','اضيف اضافه ضيف ازود زياده add','امنع منع احجب حظر block','اغير تغيير غير change','مشكله عطل problem'].map(x=>x.split(' ')))for(const w of g)same[w]=g[0];
const idle=new Set('ازاي عايز عاوز انا ممكن اعمل عمل هل في من علي ع لو ايه ليه دي ده دا دول بتاع بتاعي كل اللي ان انه يعني هو هي عن الي او مع لما بس كمان حاجه واحد حد عند عندي لي ليا اقدر ينفع محتاج the a an is are do does i my me how what to can it of in on for and or with want need you your please this that when if be'.split(' '));
const cut=w=>{let r=w.replace(/^(وال|بال|فال|كال|لل|ال)(?=..{2})/,'');if(same[r])return same[r];
  if(/[a-z]/.test(r)){r=r.replace(/(ing|ed|es|s|'s)$/,m=>r.length-m.length>2?'':m);return same[r]??r;}
  const e=r.replace(/(هم|ها|ات|ين|ون|لي|ه|ي|ك)$/,m=>r.length-m.length>2?'':m);return same[e]??same[e+'ه']??e;};
const words=s=>plain(s).split(/[^\p{L}\p{N}]+/u).filter(w=>w&&!idle.has(w)).map(cut).filter(w=>w.length>1||/\d/.test(w));

// One letter wrong, missing or extra still counts in a word of four letters or more.
function near(a,b){if(a===b)return 1;if(a.length<4||b.length<4||/\d/.test(a+b))return 0;if(a.startsWith(b)||b.startsWith(a))return .8;if(Math.abs(a.length-b.length)>1)return 0;
  let i=0;while(a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);return x.slice(1)===y||x===y.slice(1)||x.slice(1)===y.slice(1)||x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2)?.65:0;}
const entries=ANSWERS.map(a=>{const phrases=[...a.k.flatMap(k=>k.split('|')),...a.q].map(words).filter(p=>p.length);return {a,phrases,keys:new Set(phrases.flat()),text:new Set(a.a.flatMap(words))};});
const often=new Map();for(const e of entries)for(const w of new Set([...e.keys,...e.text]))often.set(w,(often.get(w)??0)+(e.keys.has(w)?1:.3));
const rare=w=>Math.log(1+entries.length/(often.get(w)??1));
function best(question){const q=[...new Set(words(question))];if(!q.length)return [];const all=q.reduce((n,w)=>n+rare(w),0);
  const hit=(w,set)=>{if(set.has(w))return 1;let m=0;for(const k of set){const n=near(w,k);if(n>m)m=n;}return m;};
  return entries.map(e=>{let n=0,known=0;for(const w of q){const k=hit(w,e.keys),x=e.text.has(w)?.35:0,m=Math.max(k,x);n+=m*rare(w);known+=m*rare(w);}
    let phrase=0;for(const p of e.phrases){let m=0,v=0;for(const w of p){const h=Math.max(...q.map(x=>near(w,x)));m+=h;v+=rare(w)*h;}if(m/p.length>.6)phrase=Math.max(phrase,v*(m/p.length)*(p.length>1?1.25:.8));}
    return {a:e.a,score:n+phrase,sure:known/all,phrase};}).filter(r=>r.score>0).sort((x,y)=>y.score-x.score);}
function sections(question){const q=[...new Set(words(question))].filter(w=>w.length>2),i=en();
  return GUIDE.map(g=>{const title=new Set(words(g.t.join(' ')+' '+g.c.join(' '))),body=new Set(words(g.x.join(' ')));let n=0;for(const w of q)n+=title.has(w)?4:body.has(w)?1.5:0;return {g,n};}).filter(r=>r.n>=Math.max(1.5,q.length)).sort((x,y)=>y.n-x.n).slice(0,3).map(r=>[r.g.u,r.g.t[i],r.g.c[i]]);}

// ---- Time and money: "45 minutes at 12", "20 at 12", "ساعة ونص على سعر 15"
function sum(question){let s=plain(question).replace(/(\d)[,،](\d{3})/g,'$1$2').replace(/ساعه و ?نص/g,'90 دقيقه').replace(/ساعه و ?ربع/g,'75 دقيقه').replace(/ساعتين و ?نص/g,'150 دقيقه').replace(/ساعتين/g,'120 دقيقه').replace(/(?:نص|نصف) ساعه|half an hour/g,'30 دقيقه').replace(/ربع ساعه|quarter of an hour/g,'15 دقيقه').replace(/an hour and a half/g,'90 min');
  const num='(\\d+(?:\\.\\d+)?)',unit='(?!\\.?\\d|\\s*(?:دقي|دقا|min|ساع|hour|hr))';
  const rate=s.match(new RegExp('(?:الساعه|بسعر|سعر|تعرفه|per hour|hourly|rate|at|hour is|علي)\\s*(?:الساعه|ساعه|هو|is|of|=|:)?\\s*ب?\\s*'+num+unit));if(!rate||!+rate[1])return null;
  s=s.replace(rate[0],' ');let minutes=0;s=s.replace(new RegExp(num+'\\s*(?:دقي\\S*|دقا\\S*|min\\S*)','g'),(_,n)=>{minutes+=+n;return ' ';}).replace(new RegExp(num+'\\s*(?:ساع\\S*|hours?|hrs?)','g'),(_,n)=>{minutes+=n*60;return ' ';});
  const show=n=>String(Math.round(n*100)/100),r=+rate[1],left=s.match(new RegExp(num));
  if(minutes)return t(`${show(minutes)} دقيقة على سعر ${show(r)} للساعة = <strong>${show(minutes*r/60)}</strong>.`,`${show(minutes)} minutes at ${show(r)} an hour = <strong>${show(minutes*r/60)}</strong>.`);
  if(left)return t(`${show(+left[1])} على سعر ${show(r)} للساعة = <strong>${show(left[1]/r*60)} دقيقة</strong>.`,`${show(+left[1])} at ${show(r)} an hour = <strong>${show(left[1]/r*60)} minutes</strong>.`);
  return null;}

// ---- What to say: {id} an answer, {sum} a calculation, {links} sections of the guide, or nothing found
function reply(question){if(sum(question))return {sum:1};const found=best(question),top=found[0];
  if(top&&(top.phrase>1.5&&top.sure>.36||top.sure>.6&&top.score>2.2)){const others=found.slice(1,4).filter(r=>r.score>top.score*.72&&!r.a.hidden).map(r=>r.a.id);return {id:top.a.id,others};}
  const links=sections(question);return {links,near:found.filter(r=>!r.a.hidden).slice(0,3).map(r=>r.a.id)};}

// ---- The panel
const first={'index.html':['begin','start','power-cut','tariff','trouble'],'install.html':['which','join','login','second-manager','update'],'screen.html':['colours','switch-cashier','shortcuts','history'],'sessions.html':['start','add-time','move','end','unpaid'],'control.html':['remote','speed','files','wallpaper','restrict'],'members.html':['member-new','topup','member-pass','bonus','credit'],'orders.html':['order','order-undo','product','stock'],'reports.html':['shift-close','income','blind','history'],'client.html':['what-shows','order-customer','escape','welcome'],'gamemenu.html':['gamemenu','films','saves'],'pricing.html':['tariff','steps-price','pay','usb','bonus'],'settings.html':['backup','import','font','wallpaper','shortcuts'],'security.html':['rights','block','escape','cashier-new'],'power.html':['power-cut','grey','no-server','guard','frozen']}[here]??['begin','trouble'];
// Its face: a small screen with two eyes. The gradients need their own names, as the face is drawn twice.
const face=n=>`<svg class="bot" viewBox="0 0 80 74" aria-hidden="true"><defs><linearGradient id="bot-a${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a48bff"/><stop offset="1" stop-color="#6a4be0"/></linearGradient><linearGradient id="bot-b${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2f49"/><stop offset="1" stop-color="#0c1220"/></linearGradient></defs>
<path d="M40 14V7" stroke="#6a4be0" stroke-width="4" stroke-linecap="round"/><circle class="light" cx="40" cy="6" r="5" fill="#5cc9f5"/>
<rect x="1" y="32" width="10" height="20" rx="5" fill="#4c36a4"/><rect x="69" y="32" width="10" height="20" rx="5" fill="#4c36a4"/>
<rect x="6" y="17" width="68" height="56" rx="19" fill="#3d2b8a"/><rect x="6" y="13" width="68" height="56" rx="19" fill="url(#bot-a${n})"/><rect x="12" y="20" width="56" height="42" rx="14" fill="url(#bot-b${n})"/>
<g class="eyes"><circle cx="28" cy="38" r="10" fill="#fff"/><circle cx="52" cy="38" r="10" fill="#fff"/><g class="look"><circle cx="28" cy="38" r="5.4" fill="#12213a"/><circle cx="30" cy="36" r="1.8" fill="#fff"/></g><g class="look"><circle cx="52" cy="38" r="5.4" fill="#12213a"/><circle cx="54" cy="36" r="1.8" fill="#fff"/></g></g>
<path d="M34 54q6 5 12 0" fill="none" stroke="#5cc9f5" stroke-width="2.6" stroke-linecap="round"/></svg>`;
const box=document.createElement('div');box.className='helper';
box.innerHTML=`<button type="button" class="call" aria-expanded="false" aria-controls="helper"><span></span>${face(1)}</button>
<section class="panel" id="helper" role="dialog" aria-labelledby="helper-name" hidden><header>${face(2)}<div><b id="helper-name"></b><small></small></div><button type="button" class="again"></button><button type="button" class="shut">×</button></header><div class="talk" role="log" aria-live="polite" tabindex="0"></div><form><input type="text" autocomplete="off" enterkeyhint="send" maxlength="200"><button class="btn"></button></form></section>`;
document.body.append(box);
const call=$('.call',box),panel=$('.panel',box),talk=$('.talk',box),input=$('input',box);
let said=[],open=false;try{const kept=JSON.parse(sessionStorage.getItem('helper')||'{}');said=(kept.said??[]).filter(m=>!m.r?.id||byId.has(m.r.id));open=!!kept.open;}catch(e){}
const keep=()=>{try{sessionStorage.setItem('helper',JSON.stringify({said:said.slice(-20),open}));}catch(e){}};
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const choices=list=>{const d=make('div','choices');for(const [text,id] of list){const b=make('button','',text);b.type='button';b.onclick=()=>ask(text,id);d.append(b);}return d;};
const titles=ids=>ids.filter(id=>byId.has(id)).map(id=>[byId.get(id).q[en()],id]);
const link=(u,text,small)=>{const a=make('a','to',text);a.href=u;if(small)a.append(make('small','',small));return a;};
function bubble(m){const parts=[],mine=make('p','mine',m.id?byId.get(m.id).q[en()]:m.q),his=make('div','his');parts.push(mine,his);const r=m.r;
  if(r.sum){his.innerHTML='<p>'+(sum(m.q)??'')+'</p><p>'+t('ده الوقت لوحده. أقل مبلغ والتقريب اللي في التعرفة ممكن يغيّروا الرقم.','That is the time alone. The tariff\'s minimum charge and rounding may change it.')+'</p>';his.append(choices(titles(['min-charge','tariff'])));}
  else if(r.id){const a=byId.get(r.id);his.innerHTML=a.a[en()];if(a.u)his.append(link(a.u,t('الشرح بالصور','See it with pictures')));
    if(a.ask)his.append(choices(a.ask.map(c=>[c[en()],c[2]])));const next=[...new Set([...(r.others??[]),...(a.more??[])])].slice(0,4);if(next.length)his.append(choices(titles(next)));}
  else if(r.links.length){his.append(make('p','',t('معنديش إجابة جاهزة للسؤال ده، بس لقيت الكلام ده في الشرح:','I have no ready answer for that, but the guide mentions it here:')));
    // The titles are taken again from the guide, so they follow the page's language.
    for(const [u] of r.links){const g=GUIDE.find(x=>x.u===u);if(g)his.append(link(u,g.t[en()],g.c[en()]));}if(r.near.length)his.append(make('p','',t('أو تقصد:','Or did you mean:')),choices(titles(r.near)));}
  else {his.append(make('p','',t('مش عارف إجابة السؤال ده، ومش لاقيه في الشرح. جرّب تكتبه بكلام تاني، أو اختار من دول:','I do not know that one, and the guide does not mention it. Try other words, or choose one of these:')),choices(titles(r.near.length?r.near:['begin','trouble'])));}
  return parts;}
function hello(){const d=make('div','his');d.append(make('p','',t('أهلاً! اسألني عن أي حاجة في البرنامج، بكلامك العادي.','Hello! Ask me anything about the program, in your own words.')),make('p','',t('بشتغل من غير نت، وبجاوب من الشرح اللي هنا بس.','I work without the internet and answer only from this guide.')),choices(titles(first)));return d;}
function render(jump){$('.call span',box).textContent=t('اسأل المساعد','Ask the assistant');call.setAttribute('aria-label',t('اسأل المساعد','Ask the assistant'));$('#helper-name').textContent=t('مساعد إيزي سوفت','Easysoft assistant');$('small',panel).textContent=t('على جهازك، من غير نت','Works offline');
  $('.again',box).textContent=t('من الأول','Start over');$('.again',box).hidden=!said.length;$('.shut',box).setAttribute('aria-label',t('إغلاق المساعد','Close the assistant'));input.placeholder=t('اكتب سؤالك…','Type your question…');input.setAttribute('aria-label',t('سؤالك','Your question'));$('form button',box).textContent=t('اسأل','Ask');
  talk.replaceChildren(hello(),...said.flatMap(bubble));if(jump&&said.length){const mine=[...talk.querySelectorAll('.mine')].pop();talk.scrollTop=mine.offsetTop-10;}}
function ask(q,id){q=q.trim();if(!q)return;said.push(id?{q,id,r:{id}}:{q,r:reply(q)});if(said.length>20)said.shift();input.value='';keep();render(true);}
function show(on,focus){open=on;panel.hidden=!on;box.classList.toggle('shown',on);call.setAttribute('aria-expanded',on);keep();if(on){render(true);if(focus&&matchMedia('(hover:hover)').matches)input.focus();}else if(focus)call.focus();}
call.onclick=()=>show(!open,true);$('.shut',box).onclick=()=>show(false,true);$('.again',box).onclick=()=>{said=[];keep();render();talk.scrollTop=0;input.focus();};
$('form',box).onsubmit=e=>{e.preventDefault();ask(input.value);};
panel.addEventListener('keydown',e=>{if(e.key==='Escape')show(false,true);});
document.addEventListener('click',e=>{if(e.target.closest('[data-help]'))show(true,true);});
// On a phone the panel covers the page, so a link in it closes it.
talk.addEventListener('click',e=>{if(e.target.closest('a')&&innerWidth<700){open=false;keep();if(e.target.closest('a').pathname===location.pathname)show(false);}});
addEventListener('language',()=>render(true));
// The eyes follow the pointer, each from its own place; they watch the box while a question is typed, and look around
// by themselves when nothing has moved for a while.
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){let at=null,due=0,moved=Date.now();
  const look=()=>{due=0;if(!at)return;for(const eye of box.querySelectorAll('.look')){const svg=eye.closest('svg'),r=svg.getBoundingClientRect();if(!r.width)continue;const k=r.width/80,cx=r.left+(eye.previousElementSibling?.classList.contains('look')?52:28)*k,cy=r.top+38*k,dx=at[0]-cx,dy=at[1]-cy,far=Math.hypot(dx,dy)||1,n=Math.min(4.6,far/(9*k));eye.style.transform=`translate(${(dx/far*n).toFixed(2)}px,${(dy/far*n).toFixed(2)}px)`;}};
  const to=(x,y)=>{at=[x,y];if(!due)due=requestAnimationFrame(look);};
  for(const type of ['pointermove','pointerdown'])addEventListener(type,e=>{moved=Date.now();to(e.clientX,e.clientY);},{passive:true});
  input.addEventListener('input',()=>{const r=input.getBoundingClientRect(),part=Math.min(1,input.value.length/34);moved=Date.now();to(en()?r.left+r.width*part:r.right-r.width*part,r.top+r.height/2);});
  setInterval(()=>{if(document.hidden||Date.now()-moved<5000)return;const r=$(open?'.panel .bot':'.call .bot',box).getBoundingClientRect(),a=Math.random()*6.3;to(r.left+r.width/2+Math.cos(a)*200,r.top+r.height/2+Math.sin(a)*120);},2400);}
render();if(open)show(true);
window.helperReply=reply;
})();
