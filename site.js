'use strict';
const menu=document.querySelector('.menu');
const nav=document.querySelector('.sitehead nav');
const toggleMenu=open=>menu.setAttribute('aria-expanded',String(open));
menu.addEventListener('click',()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',event=>{if(!menu.contains(event.target))toggleMenu(false)});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus()}
});
document.addEventListener('focusin',event=>{if(!menu.contains(event.target)&&!nav.contains(event.target))toggleMenu(false)});

const gallery=document.querySelector('.projects');
if(gallery){
  const choices=Array.from(document.querySelectorAll('[data-layout]'));
  function layout(view,animate=false){
    gallery.dataset.view=view;
    if(view==='gallery'){gallery.tabIndex=0;gallery.setAttribute('role','region');gallery.setAttribute('aria-label','Project gallery')}
    else{gallery.removeAttribute('tabindex');gallery.removeAttribute('role');gallery.removeAttribute('aria-label')}
    choices.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.layout===view)));
    if(animate){
      gallery.classList.remove('redraw');
      void gallery.offsetWidth;
      gallery.classList.add('redraw');
    }
  }
  try {const saved=sessionStorage.getItem('jf-layout');if(['index','gallery'].includes(saved))layout(saved)} catch{}
  choices.forEach(btn=>btn.addEventListener('click',()=>{
    const view=btn.dataset.layout;
    if(view===gallery.dataset.view)return;
    layout(view,true);
    try {sessionStorage.setItem('jf-layout',view)}catch{}
  }));
}

const viewer=document.querySelector('.viewer');
if(viewer){
  const stage=viewer.querySelector('.stage'), image=stage.querySelector('img');
  const caption=viewer.querySelector('.viewerfoot span');
  const plates=Array.from(document.querySelectorAll('.plate'));
  let current=0,scale=1,x=0,y=0,drag=null;
  const clamp=(val,min,max)=>Math.max(min,Math.min(max,val));
  function place(){
    const dx=Math.max(0,(image.offsetWidth*scale-stage.clientWidth)/2);
    const dy=Math.max(0,(image.offsetHeight*scale-stage.clientHeight)/2);
    x=clamp(x,-dx,dx);y=clamp(y,-dy,dy);
    image.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    stage.style.cursor=scale>1?'grab':'zoom-in';
  }
  function zoom(to,cx=0,cy=0){
    const next=clamp(to,1,6);
    x=cx+(x-cx)*next/scale;y=cy+(y-cy)*next/scale;
    scale=next;
    if(scale===1)x=y=0;
    place();
  }
  function change(i){
    current=(i+plates.length)%plates.length;
    const item=plates[current];
    image.src=item.href;image.alt=item.dataset.caption;
    caption.textContent=item.dataset.caption;
    zoom(1);
  }
  const actions={
    'previous':()=>change(current-1),'next':()=>change(current+1),
    'close':()=>viewer.close(),'reset':()=>zoom(1),
    'zoom-in':()=>zoom(scale*1.5),'zoom-out':()=>zoom(scale/1.5)
  };
  plates.forEach((item,i)=>item.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!window.HTMLDialogElement)return;
    e.preventDefault();
    viewer.showModal();change(i);
  }));
  viewer.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',actions[btn.dataset.action]));
  viewer.addEventListener('keydown',e=>{
    const action={ArrowLeft:'previous',ArrowRight:'next','+':'zoom-in','=':'zoom-in','-':'zoom-out','0':'reset'}[e.key];
    if(action&&!e.ctrlKey&&!e.metaKey){e.preventDefault();actions[action]()}
  });
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={mx:e.clientX,my:e.clientY,ox:x,oy:y};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary||scale===1)return;
    x=drag.ox+e.clientX-drag.mx;y=drag.oy+e.clientY-drag.my;place();
  });
  stage.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const dx=e.clientX-drag.mx,dy=e.clientY-drag.my;
    drag=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)&&scale===1)change(current+(dx<0?1:-1));
    else if(Math.abs(dx)+Math.abs(dy)<6){
      const box=stage.getBoundingClientRect();
      zoom(scale===1?2:1,e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2);
    }
  });
  stage.addEventListener('pointercancel',()=>drag=null);
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const box=stage.getBoundingClientRect();
    zoom(scale*Math.exp(-e.deltaY*.002),e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2);
  },{passive:false});
  window.addEventListener('resize',()=>{if(viewer.open)place()});
  image.addEventListener('load',place);
}

// Native horizontal scrolling with keyboard controls and progress indicators.
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
function attachRail(track, controls, active=()=>true){
  const back=controls.querySelector('[data-rail-step="-1"]');
  const forward=controls.querySelector('[data-rail-step="1"]');
  const position=controls.querySelector('.rail-position');
  const progress=controls.querySelector('.rail-progress i');
  let queued=false;
  const items=()=>Array.from(track.children);
  function measure(){
    queued=false;
    if(!active())return;
    const max=Math.max(0,track.scrollWidth-track.clientWidth);
    const left=track.scrollLeft;
    const entries=items();
    const base=entries[0]?.offsetLeft||0;
    let index=0;
    entries.forEach((item,i)=>{
      if(item.offsetLeft-base<=left+8)index=i;
    });
    // At the end, the final panel may share the viewport with its neighbor.
    if(max>1&&left>=max-4)index=entries.length-1;
    const label=(index+1)+' / '+entries.length;
    if(position.textContent!==label)position.textContent=label;
    back.disabled=left<=3;
    forward.disabled=left>=max-3;
    progress.style.transform='scaleX('+ (max?left/max:1) +')';
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(measure)}}
  function step(dir){
    if(!active())return;
    const entries=items(),left=track.scrollLeft;
    const base=entries[0]?.offsetLeft||0;
    const points=entries.map(item=>item.offsetLeft-base);
    const target=dir>0?points.find(x=>x>left+8):points.filter(x=>x<left-8).at(-1);
    track.scrollTo({left:target??(dir>0?track.scrollWidth:0),behavior:reduced.matches?'instant':'smooth'});
  }
  back.addEventListener('click',()=>step(-1));
  forward.addEventListener('click',()=>step(1));
  track.addEventListener('scroll',schedule,{passive:true});
  track.addEventListener('keydown',event=>{
    if(event.target!==track)return;
    if(['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();step(event.key==='ArrowRight'?1:-1);
    }
  });
  if('ResizeObserver' in window)new ResizeObserver(schedule).observe(track);
  else window.addEventListener('resize',schedule);
  if('MutationObserver' in window)new MutationObserver(schedule).observe(track,{attributes:true,attributeFilter:['data-view']});
  schedule();
}
if(gallery)attachRail(gallery,document.querySelector('.project-rail .rail-controls'),()=>gallery.dataset.view==='gallery');
document.querySelectorAll('.drawing-rail').forEach(el=>attachRail(el.querySelector('.rail'),el.querySelector('.rail-controls')));

// Animate only while a page is entering the viewport; content stays usable without JS.
const root=document.documentElement;
const hero=document.querySelector('.hero');
let observer=null,parallaxQueued=false;
function parallax(){
  parallaxQueued=false;
  if(!hero||reduced.matches)return;
  const h=hero.offsetHeight;
  const y=Math.min(h,Math.max(0,window.scrollY));
  hero.style.setProperty('--identity-shift',Math.min(68,y*.15)+'px');
  hero.style.setProperty('--identity-opacity',String(Math.max(0,1-y/(h*.62))));
  hero.style.setProperty('--cloud-shift',Math.min(38,y*.09)+'px');
}
function queueParallax(){if(!parallaxQueued){parallaxQueued=true;requestAnimationFrame(parallax)}}
function enableMotion(){
  if(reduced.matches){
    root.classList.remove('motion');
    observer?.disconnect();
    window.removeEventListener('scroll',queueParallax);
    return;
  }
  root.classList.add('motion');
  if(hero){window.addEventListener('scroll',queueParallax,{passive:true});parallax()}
  if(!('IntersectionObserver' in window))return;
  observer?.disconnect();
  observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    });
  },{rootMargin:'0px 0px 28px 0px',threshold:.06});
  const targets=document.querySelectorAll('.work-head h2,.card-visual,.card-info,.about-inner figure,.bio h2,.bio p,.story-intro h2,.story-intro p,.story .plate,.story figcaption,.movie,.more h2,.foot h2');
  targets.forEach((el,i)=>{
    if(el.classList.contains('is-revealed'))return;
    if(el.matches('h2'))el.classList.add('type-reveal');
    el.classList.add('entrance-observed');
    el.style.setProperty('--reveal-delay',Math.min(140,i%3*65)+'ms');
    observer.observe(el);
  });
}
enableMotion();
reduced.addEventListener?.('change',enableMotion);
