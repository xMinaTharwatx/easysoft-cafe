(function(){
const root=document.documentElement,$=(s,o=document)=>o.querySelector(s),$$=(s,o=document)=>[...o.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,english=()=>root.lang==='en';

// Language: kept for the next page, and in ?lang=en for a link someone sends.
function setLanguage(en){root.lang=en?'en':'ar';root.dir=en?'ltr':'rtl';try{localStorage.setItem('lang',root.lang);}catch(e){}
  document.title=document.body.dataset[en?'titleEn':'titleAr'];const f=$('#find');f.placeholder=f.dataset[en?'phEn':'phAr'];search();dispatchEvent(new Event('language'));}
$('.lang').onclick=()=>{const mid=$$('main section,main .step').find(s=>s.getBoundingClientRect().bottom>120);const at=mid?mid.getBoundingClientRect().top:0;setLanguage(!english());if(mid)scrollBy({top:mid.getBoundingClientRect().top-at,behavior:'instant'});};

// Contents: the drawer on a phone, and the section being read.
const drawer=$('.drawer'),nav=$('#chapters');
if(drawer){const show=on=>{nav.classList.toggle('show',on);drawer.setAttribute('aria-expanded',on);};drawer.onclick=()=>show(!nav.classList.contains('show'));nav.onclick=e=>{if(e.target.closest('a'))show(false);};}
if(nav){const links=new Map($$('ol ol a',nav).map(a=>[a.hash.slice(1),a]));const seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){links.forEach(a=>a.classList.remove('now'));links.get(e.target.id)?.classList.add('now');}},{rootMargin:'-15% 0px -75%'});$$('main section[id]').forEach(s=>seen.observe(s));}

// Search in the page's language; Arabic letters written in different ways count as the same.
const find=$('#find'),found=$('#found'),plain=s=>s.toLowerCase().replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
function search(){const q=plain(find.value.trim()),i=english()?1:0;if(q.length<2){found.hidden=true;return;}const words=q.split(/\s+/);
  const hits=GUIDE.map(g=>{const t=plain(g.t[i]+' '+g.c[i]),x=plain(g.x[i]);let n=0;for(const w of words){if(t.includes(w))n+=5;else if(x.includes(w))n+=1;else return null;}return{g,n};}).filter(Boolean).sort((a,b)=>b.n-a.n).slice(0,12);
  found.replaceChildren(...hits.map(({g})=>{const a=document.createElement('a'),s=document.createElement('small');a.href=g.u;a.textContent=g.t[i];s.textContent=g.c[i];a.append(s);return a;}));
  if(!hits.length){const p=document.createElement('p');p.textContent=i?'Nothing found. Try another word.':'مفيش نتيجة. جرّب كلمة تانية.';found.append(p);}found.hidden=false;}
find.oninput=search;find.onfocus=search;
find.onkeydown=e=>{const all=$$('a',found);let at=all.findIndex(a=>a.classList.contains('on'));if(e.key==='Escape'){found.hidden=true;}else if(e.key==='Enter'){(all[at]||all[0])?.click();}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();all[at]?.classList.remove('on');at=(at+(e.key==='ArrowDown'?1:-1)+all.length)%all.length;all[at]?.classList.add('on');all[at]?.scrollIntoView({block:'nearest'});}};
document.addEventListener('click',e=>{if(!e.target.closest('.find')||e.target.closest('#found a'))found.hidden=true;});

// Screenshots lean towards the pointer, and open full size when clicked.
if(!calm&&matchMedia('(hover:hover)').matches)$$('.stage').forEach(s=>{s.onpointermove=e=>{const r=s.getBoundingClientRect(),big=Math.min(1,420/r.width);s.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*14*big+'deg');s.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*12*big+'deg');};s.onpointerleave=()=>{s.style.removeProperty('--rx');s.style.removeProperty('--ry');};});
const zoom=$('#zoom');$$('.stage').forEach(s=>s.onclick=()=>{const from=$$('img',s).find(i=>i.closest('[data-l]').dataset.l===root.lang),i=$('img',zoom);i.src=from.src;i.alt=from.alt;$('p',zoom).textContent=from.alt;zoom.classList.remove('big');zoom.showModal();});
$('img',zoom).onclick=()=>zoom.classList.toggle('big');$('.close',zoom).onclick=()=>zoom.close();$('.pan',zoom).onclick=e=>{if(e.target===e.currentTarget)zoom.close();};

// The tabs: the chosen one is always in view, and on the home page it follows the scrolling.
const tabs=$('.tabs'),mark=id=>{const on=$('[data-tab='+id+']',tabs);if(!on||on.classList.contains('now')&&tabs.dataset.set)return;tabs.dataset.set=1;$$('a',tabs).forEach(a=>{a.classList.toggle('now',a===on);a===on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');});
  const r=on.getBoundingClientRect(),t=tabs.getBoundingClientRect();tabs.scrollBy({left:r.left+r.width/2-t.left-t.width/2,behavior:'instant'});};
mark($('.now',tabs).dataset.tab);
if(document.body.classList.contains('home')){const parts=$$('a',tabs).map(a=>[a.dataset.tab,document.getElementById(a.dataset.tab)]);let due=0;
  const follow=()=>{due=0;let at='home';for(const [id,e] of parts)if(e.getBoundingClientRect().top<innerHeight*.5)at=id;mark(at);};addEventListener('scroll',()=>{if(!due)due=requestAnimationFrame(follow);},{passive:true});follow();}

setLanguage(english());
// A link to a section goes straight there.
if(location.hash){const to=document.getElementById(location.hash.slice(1));if(to)addEventListener('load',()=>to.scrollIntoView({behavior:'instant'}));}
})();
