(() => {
'use strict';
gsap.registerPlugin(ScrollTrigger);
const $ = (q, el=document) => el.querySelector(q);
const all = (q, el=document) => Array.from(el.querySelectorAll(q));
const qs = new URLSearchParams(location.search);
const html = document.documentElement;
const modal = $('#modal');
const stage = $('#stage');
const scenes = all('.scene');
const slider = $('#reveal');
const shots = ['dawn','creek','villa','day','dusk'];
const slugs = ['creek-waters','mareva-at-the-oasis','sunrise-bay'];
const testing = qs.get('screenshot') === '1';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let calm = motion.matches || qs.get('reducedMotion') === '1';
let en = qs.get('lang') === 'en';
let current = 0;
let selection = 0;
let scroll, navigation, tl;
const icon = id => '<svg class="icon '+(id==='diagonal'?'diag':'')+'" aria-hidden="true"><use href="#'+id+'"/></svg>';
const arrow = icon('diagonal');
const copy = {
  ar: {
    page:'إعمار، دبي من منظور آخر',heading:'دبي من منظور آخر',menu:'القائمة',contact:'تواصل معنا',explore:'استكشف المشاريع',city:'دبي، الإمارات العربية المتحدة',
    soundOff:'تشغيل الصوت',soundOn:'إيقاف الصوت',day:'نهار',night:'مساء',compare:'اسحب لتغيير نسبة ضوء النهار',final:'أيّ إطلالة تختار؟',details:'تفاصيل المشروع',notice:'تصوّر تصميمي مستقل. الصور تخيّلية.',
    next:'المشهد التالي',home:'العودة للبداية',close:'إغلاق',projects:'مشاريع إعمار',official:'المشروع على موقع إعمار',contactPage:'نموذج التواصل الرسمي',call:'اتصل بإعمار',contactTitle:'تواصل مع إعمار',contactInfo:'للاستفسار عن الوحدات المتاحة أو ترتيب زيارة، اختر إحدى قنوات إعمار الرسمية.',menuLinks:['البداية','كريك واترز','ماريفا','صن رايز باي','اختيار المشروع'],
    places:[
      {area:'جزيرة الخور، دبي',name:'كريك واترز',line:'من شرفتك، ترى قوارب الخور وأفق دبي في مشهد واحد.',point:'منصّات لمشاهدة أفق دبي',facts:['شقق من غرفة إلى 4 غرف نوم','تاون هاوس من 3 غرف نوم','بنتهاوس دوبلكس من 5 غرف نوم']},
      {area:'ذا أويسيس، دبي',name:'ماريفا',line:'افتح أبواب بيتك على حديقة تمتدّ بين النخيل وبحيرات ذا أويسيس.',point:'فلل من 4 إلى 6 غرف نوم',facts:['فلل من 4 إلى 6 غرف نوم','بحيرات ومسابح بين الحدائق','مسارات للجري وركوب الدراجات']},
      {area:'إعمار بيتشفرونت، دبي',name:'صن رايز باي',line:'اسحب الفاصل لتشاهد الإطلالة بين النهار والمساء.',intro:'برجان بتصميم مستوحى من اليخوت، يطلّان على مرسى دبي.',facts:['شقق من غرفة إلى 4 غرف نوم','شاطئ خاص','مسبح إنفينيتي']}
    ]},
  en: {
    page:'Emaar, a new view of Dubai',heading:'A new view of Dubai',menu:'Menu',contact:'Contact us',explore:'Explore projects',city:'Dubai, United Arab Emirates',
    soundOff:'Sound off',soundOn:'Sound on',day:'Day',night:'Dusk',compare:'Drag to change daylight coverage',final:'Which view is yours?',details:'View project',notice:'Independent design concept. Images are illustrative.',
    next:'Next scene',home:'Back to the start',close:'Close',projects:'Emaar projects',official:'View on Emaar',contactPage:'Official enquiry form',call:'Call Emaar',contactTitle:'Contact Emaar',contactInfo:'For current availability or a private viewing, get in touch with Emaar through an official channel.',menuLinks:['Home','Creek Waters','Mareva','Sunrise Bay','Choose a project'],
    places:[
      {area:'Creek Island, Dubai',name:'Creek Waters',line:'Follow the promenade from your balcony, all the way to the Dubai skyline.',point:'Skyline viewing decks',facts:['1 to 4-bedroom apartments','3-bedroom townhouses','5-bedroom duplex penthouse']},
      {area:'The Oasis, Dubai',name:'Mareva',line:'Open the doors to a garden of palms beside the lagoons of The Oasis.',point:'4 to 6-bedroom villas',facts:['4 to 6-bedroom villas','Lagoons and swimming pools','Running and cycling paths']},
      {area:'Emaar Beachfront, Dubai',name:'Sunrise Bay',line:'Drag the divider to see the view from day to dusk.',intro:'Two towers inspired by the lines of a yacht, overlooking Dubai Marina.',facts:['1 to 4-bedroom apartments','Private beach','Infinity pool']}
    ]}
};
const language = () => en ? 'en' : 'ar';
const text = () => copy[language()];
function label(el,name){el.setAttribute('aria-label',name)}
function syncSlider(){
  const value = Number(slider.value);
  $('#bay').style.setProperty('--split',value+'%');
  slider.setAttribute('aria-valuetext',value+'% '+text().day);
  const margin=innerWidth<700?111:140;
  all('.grip span').forEach((el,i)=>el.style.visibility=(i?100-value:value)*innerWidth/100<margin?'hidden':'');
}
function audioLabel(){
  const on = !!window.soundscape?.active;
  $('#audio').setAttribute('aria-pressed',String(on));
  $('#audio span').textContent = on ? text().soundOn : text().soundOff;
}
function pick(n){
  selection = n;
  all('#choices button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
  label($('.closing .pill'),text().details+' '+text().places[n].name);
}
function refreshNav(){
  const t=text();
  all('#steps button').forEach((b,i)=>b.setAttribute('aria-current',String(i===current)));
  $('#next').classList.toggle('top',current===4);
  label($('#next'),current===4?t.home:t.next);
}
function translate(){
  const t=text();
  html.dir=en?'ltr':'rtl';
  html.lang=language();
  document.title=t.page;
  all('[data-t]').forEach(el=>el.textContent=t[el.dataset.t]);
  $('#language span').textContent=en?'عربي':'EN';
  label($('#language'),en?'العربية':'English');
  label($('.mini'),t.home); label($('.close'),t.close); label(slider,t.compare); label($('#steps'),t.projects);
  t.places.forEach((p,i)=>{
    const sec=scenes[i+1];
    $('.words',sec).innerHTML=(i!==2?'<div class="pin">'+icon('pin')+p.area+'</div>':'')+
      '<h2>'+p.name+'</h2><p>'+p.line+'</p><button class="pill" data-detail="'+i+'">'+t.details+arrow+'</button>';
    const spot=$('.spot',sec);
    if (spot){label(spot,p.point);$('span',spot).textContent=p.point}
  });
  scenes.forEach((s,i)=>label(s,t.menuLinks[i]));
  $('#steps').innerHTML=t.menuLinks.map((name,i)=>'<button data-jump="'+i+'" aria-label="'+name+'" title="'+name+'"></button>').join('');
  $('#choices').innerHTML=t.places.map((p,i)=>'<button data-pick="'+i+'">'+p.name+'</button>').join('');
  syncSlider();audioLabel();pick(selection);refreshNav();
}
function panel(which,index=selection){
  const t=text();
  const p=t.places[index];
  const root='https://www.emaar.com/'+(en?'en':'ar');
  const ext=' target="_blank" rel="noopener noreferrer"';
  const heading=title=>'<h2 id="modalTitle">'+title+'</h2>';
  let content;
  if(which==='menu'){
    content=heading(t.projects)+t.menuLinks.map((name,i)=>
      '<button class="menu-row" data-jump="'+i+'">'+name+'<img src="assets/'+shots[i]+'.webp" alt=""></button>').join('')+
      '<button class="pill" data-open="contact">'+t.contactTitle+arrow+'</button>';
  }else if(which==='contact'){
    content=heading(t.contactTitle)+'<p>'+t.contactInfo+'</p><a class="pill" href="'+root+'/contact-us"'+ext+'>'+t.contactPage+arrow+'</a>'+
      '<a class="menu-row" href="tel:+97143661688">'+t.call+'<bdi dir="ltr">+971 4 366 1688</bdi></a>'+
      '<a class="menu-row" href="https://wa.me/97148888887"'+ext+'>WhatsApp'+arrow+'</a>';
  }else{
    content='<img class="photo" alt="" src="assets/'+shots[index+1]+'.webp"><div class="pin">'+icon('pin')+p.area+'</div>'+heading(p.name)+
      '<p>'+(p.intro||p.line)+'</p><ul>'+p.facts.map(f=>'<li>'+f+'</li>').join('')+'</ul>'+
      '<a class="pill" href="'+root+'/properties/'+slugs[index]+'"'+ext+'>'+t.official+arrow+'</a>'+
      '<button class="menu-row" data-open="contact">'+t.contactTitle+arrow+'</button>';
  }
  $('#content').innerHTML=content+'<small>'+t.notice+'</small>';
  if(!modal.open){
    modal.showModal();
    if(!calm)gsap.fromTo(modal,{xPercent:en?-100:100},{xPercent:0,duration:.56,ease:'power3.out',overwrite:true});
  }else $('.close').focus({preventScroll:true});
  modal.scrollTop=0;
}
function hidePoints(except){
  all('.spot').forEach(b=>{if(b!==except)b.setAttribute('aria-expanded','false')});
}
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  hidePoints(button);
  if(!button){
    if(event.target===modal)modal.close();
    return;
  }
  const d=button.dataset;
  if(button.matches('.close'))modal.close();
  else if(d.open)panel(d.open);
  else if(d.detail!=null){pick(+d.detail);panel('detail')}
  else if(d.pick!=null)pick(+d.pick);
  else if(d.point!=null)button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
  else if(d.jump!=null)go(+d.jump);
  else if(button.id==='next')go((current+1)%5);
  else if(button.id==='language'){en=!en;translate()}
  else if(button.id==='audio'){await window.soundscape?.toggle();audioLabel()}
});
slider.addEventListener('input',syncSlider);
window.addEventListener('resize',syncSlider);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')hidePoints();
  if(modal.open||e.target===slider||e.altKey||e.metaKey||e.ctrlKey)return;
  const destinations={ArrowDown:current+1,ArrowUp:current-1,PageDown:current+1,PageUp:current-1,Home:0,End:4};
  if(e.key in destinations){e.preventDefault();go(gsap.utils.clamp(0,4,destinations[e.key]))}
});
function stopTravel(){navigation?.kill();navigation=null}
for (const ev of ['wheel','touchstart','pointerdown']) window.addEventListener(ev,stopTravel,{passive:true});
function go(n){
  if(modal.open)modal.close();
  stopTravel();
  scroll?.getTween(true)?.kill?.();
  const distance=ScrollTrigger.maxScroll(window)*n/4;
  const pos={y:scrollY};
  if(calm||testing){window.scrollTo(0,distance);return}
  navigation=gsap.to(pos,{y:distance,duration:.95+Math.abs(n-current)*.18,ease:'power2.inOut',
    onUpdate(){window.scrollTo(0,pos.y)},onComplete(){navigation=null}});
}
translate();

// Outline follows the setbacks of the tower in the supplied 1672 by 941 plate.
// Keeping it in image coordinates prevents drift as the cover changes aspect.
const outline=[[833,9],[833,52],[831,52],[831,100],[827,101],[827,157],[822,159],[822,232],[812,235],[811,335],[801,339],[800,497],[788,499],[788,647],[777,647],[777,775],[766,776],[767,910],[755,910],[755,941],[907,941],[907,839],[896,835],[895,665],[881,664],[880,481],[868,479],[866,290],[857,286],[856,219],[851,217],[850,170],[847,169],[846,126],[841,124],[841,77],[837,76],[837,52],[835,52],[835,9]];
$('#silhouette').setAttribute('points',outline.map(([x,y])=>x/1672+','+y/941).join(' '));
const visible={visibility:'visible'},hidden={visibility:'hidden'};
function activeScene(n){
  if(current!==n){
    current=n; hidePoints();
    if(n>0&&n<4)pick(n-1);
    refreshNav();
    window.soundscape?.scene(n);
  }
  stage.classList.toggle('inside',n>0);
  scenes.forEach((s,i)=>{if(s.inert!==(i!==n))s.inert=i!==n});
}
function buildTour(){
  tl=gsap.timeline({paused:true,defaults:{ease:'none'}});
  const thumb=matchMedia('(max-aspect-ratio: 1/1)').matches;
  // Timeline units are the scene positions. A complete drag in reverse replays every seam.
  tl.to({end:0},{end:4,duration:4},0);
  const step=calm ? 0 : .19;
  tl.to('.location',{autoAlpha:0,duration:step},calm?.5:.08)
    .to('#steps,#next,.mini',{autoAlpha:1,duration:step},calm?.5:.64)
    .to(stage,{'--shade':.52,duration:step},calm?.5:.57);
  if(calm){
    for(let i=1;i<=4;i++){
      tl.set(scenes[i-1],hidden,i-.5).set(scenes[i],visible,i-.5);
    }
  }else{
    // Descend through the clouds, uncovering the distant creek from below.
    tl.to('.intro',{autoAlpha:0,y:42,duration:.23},0)
      .to('h1',{yPercent:'-=100',scale:1.09,duration:.48},0)
      .to('h1',{autoAlpha:0,duration:.23},.16)
      .to('.sky',{scale:1.18,yPercent:'-=1',duration:.76},0)
      .to('.tower',{scale:1.81,yPercent:'-=6',duration:.69},0)
      .to('.clouds img',{scale:1.28,yPercent:-13,duration:.52},0)
      .fromTo('.mist',{yPercent:45},{yPercent:15,duration:.19},.13)
      .to('.mist',{yPercent:-35,duration:.33},.32)
      .to('.mist',{yPercent:-66,duration:.19},.65)
      .set('.mist',visible,.13)
      .set('#creek',visible,.32)
      .fromTo('#creek',{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.33},.32)
      .set('#cover',hidden,.65).set('.mist',hidden,.84);
    // A timber pier travels with the cut between the marina and the villa.
    tl.set('.slats,#villa',visible,1.24)
      .fromTo('.slats',{xPercent:0},{xPercent:1100,duration:.56},1.24)
      .fromTo('#villa',{clipPath:'inset(0% 100% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.51},1.265)
      .set('#creek,.slats',hidden,1.80);
    // Close two shutters before switching the view, then part them from the centre.
    tl.set('.shutters',visible,2.23);
    all('.shutters>div').forEach((door,i)=>{
      const xPercent=i?102:-102;
      tl.fromTo(door,{xPercent},{xPercent:0,duration:.276,ease:'power2.inOut'},2.23)
        .to(door,{xPercent,duration:.28,ease:'power2.inOut'},2.52);
    });
    tl.set('#villa',hidden,2.51).set('#bay',visible,2.51).set('.shutters',hidden,2.81);
    // Carry the window out of frame as the last view expands from its centre.
    tl.fromTo('#bay .frame',{scale:1.13},{scale:1,duration:.45},2.51)
      .to('#bay .frame',{scale:1.6,duration:.62},3.15)
      .fromTo('#bay .comparison',{autoAlpha:0},{autoAlpha:1,duration:.15},2.75)
      .to('#bay .comparison',{autoAlpha:0,duration:.15},3.12)
      .set('#finale',visible,3.29)
      .fromTo('#finale',{clipPath:'inset(0% 50% 0% 50%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.49,ease:'power2.inOut'},3.29)
      .set('#bay',hidden,3.79)
      .fromTo('#finale .frame',{scale:1.18},{scale:1,duration:.71},3.29)
      .fromTo('#finale .water',{scale:1.25},{scale:1,duration:.71},3.29)
      .fromTo('.closing>*,#finale small',{autoAlpha:0,y:42},{autoAlpha:1,y:0,duration:.25,ease:'power2.out'},3.73);
    for(let i=1;i<=3;i++){
      const scene=scenes[i];
      const copyBlock=$('.words',scene);
      const yPercent=thumb||i===3?0:-50;
      tl.fromTo(copyBlock,{autoAlpha:0,y:thumb?28:48,yPercent},{autoAlpha:1,y:0,yPercent,duration:.22,ease:'power2.out'},i-.27)
        .to(copyBlock,{autoAlpha:0,y:-24,duration:.16},i+.13);
      if(i===3)continue;
      tl.fromTo($('.spot',scene),{autoAlpha:0},{autoAlpha:1,duration:.15},i-.19)
        .to($('.spot',scene),{autoAlpha:0,duration:.16},i+.13);
      const start=i===1?.27:1.24;
      tl.fromTo($('.view',scene),{scale:1.17,xPercent:-3},{scale:1.015,xPercent:0,duration:.83},start)
        .to($('.view',scene),{scale:1.22,xPercent:2,duration:.58},start+.83)
        .fromTo($('.water',scene),{scale:1.31},{scale:1.015,duration:.83},start)
        .to($('.water',scene),{scale:1.34,duration:.58},start+.83)
        .fromTo($('.lens',scene),{scale:1.45,xPercent:0},{scale:1,xPercent:-5,duration:.80},start)
        .to($('.lens',scene),{scale:1.2,xPercent:-41,duration:.50},start+.80);
    }
  }
  tl.eventCallback('onUpdate',()=>activeScene(Math.round(tl.time())));
  scroll=ScrollTrigger.create({
    trigger:'#track',start:'top top',end:'bottom bottom',animation:tl,invalidateOnRefresh:true,
    scrub:calm||testing?true:.31,
    snap:calm||testing?false:{
      snapTo(value,instance){
        const p=value*4,d=Math.abs(p-Math.round(p));
        if(navigation||modal.open||d<.12)return value;
        return (instance.direction>0?Math.ceil(p):Math.floor(p))/4;
      },
      inertia:false,delay:.26,duration:{min:.22,max:.6},ease:'power2.inOut'
    }
  });
}
function run(){
  const context=gsap.matchMedia();
  context.add({wide:'(min-aspect-ratio:1/1)',portrait:'(max-aspect-ratio:1/1)',reduced:'(prefers-reduced-motion:reduce)'},()=>{
    calm=motion.matches||qs.get('reducedMotion')==='1';
    buildTour();
    if(calm||testing||!matchMedia('(pointer:fine)').matches)return;
    const moves=[['.tower img',7],['.title',-5],['.clouds img',-18],['.sky img',-3],['.lens img',-18],['.view img',5],['.water img',5]];
    const layers=moves.map(([q,depth])=>[gsap.quickTo(q,'x',{duration:.88,ease:'power2.out'}),gsap.quickTo(q,'y',{duration:.88,ease:'power2.out'}),depth]);
    function follow(e){
      if(modal.open)return;
      const x=e?e.clientX/innerWidth*2-1:0;
      const y=e?e.clientY/innerHeight*2-1:0;
      layers.forEach(([mx,my,d])=>{mx(x*d);my(y*d*.42)});
    }
    const reset=()=>follow(null);
    document.addEventListener('pointermove',follow);
    document.documentElement.addEventListener('pointerleave',reset);
    return ()=>{document.removeEventListener('pointermove',follow);document.documentElement.removeEventListener('pointerleave',reset)};
  });
}
run();
if(!calm&&!testing&&scrollY<4){
  gsap.timeline({defaults:{ease:'power3.out'}})
    .from('.title',{scale:.93,opacity:0,duration:1.1})
    .from('.intro>*',{opacity:0,y:16,stagger:.10,duration:.7},.23)
    .from('header,footer',{opacity:0,duration:.75},.1);
}
async function ready(){
  await Promise.allSettled([document.fonts.ready,...all('.scene img,.mist img').map(img=>img.decode())]);
  ScrollTrigger.refresh();
  if(qs.has('p'))window.scrollTo(0,gsap.utils.clamp(0,1,Number(qs.get('p'))||0)*ScrollTrigger.maxScroll(window));
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(testing)document.body.id='screenshot-ready';
}
ready();
})();
