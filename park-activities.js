'use strict';
document.querySelectorAll('.activity-plan').forEach(plan=>{
  const controls=plan.querySelectorAll('[data-zone]');
  const views=plan.querySelectorAll('.activity-scene img');
  const caption=plan.querySelector('figcaption span');
  const link=plan.querySelector('.activity-scene .plate');
  const title=plan.querySelector('h3').textContent;
  function select(zone){
    const view=views[zone];
    controls.forEach(el=>{
      const active=el.dataset.zone===zone;
      if(el.matches('button'))el.setAttribute('aria-pressed',active);
      else el.classList.toggle('selected',active);
    });
    views.forEach(img=>img.setAttribute('aria-hidden',img!==view));
    caption.textContent=view.dataset.label;
    link.href=view.src;
    link.dataset.caption=title+' · '+view.dataset.label+' · AI-assisted concept view';
    link.setAttribute('aria-label','Enlarge — '+link.dataset.caption);
  }
  // Ignore brief crossings on the way from a map point to its image.
  let pending;
  controls.forEach(el=>{
    const show=()=>{
      clearTimeout(pending);
      select(el.dataset.zone);
    };
    el.addEventListener('pointerenter',event=>{
      if(event.pointerType!=='touch')pending=setTimeout(show,100);
    });
    el.addEventListener('pointerleave',()=>clearTimeout(pending));
    el.addEventListener('focus',show);
    el.addEventListener('click',show);
  });
  select('0');
});
