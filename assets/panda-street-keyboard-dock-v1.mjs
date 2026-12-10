// Street calls share one keyboard dock; its backdrop and controls stay in place.
let activeTyping=null;
export function focusStreetComposer(surface,field){
 const form=field?.closest('.call-compose');
 if(!surface?.isConnected||!form)return;
 if(!matchMedia('(pointer:coarse)').matches){form.hidden=false;field.focus({preventScroll:true});return}
 if(activeTyping?.field===field){field.focus({preventScroll:true});return}
 activeTyping?.done();
 const vv=window.visualViewport,scene=form.closest('.active-screen');
 const art=scene?.querySelector('.active-art');
 const start=surface.getBoundingClientRect(),wasHidden=form.hidden,artHeight=art?.getBoundingClientRect().height;
 form.hidden=false;const initial=form.getBoundingClientRect();
 if(!start.height||!initial.height){field.focus({preventScroll:true});return}
 const remember=(element,props)=>props.map(p=>[element,p,element.style.getPropertyValue(p),element.style.getPropertyPriority(p)]);
 const saved=[...remember(surface,['height','overflow']),...remember(form,['position','inset','top','left','width','z-index','margin'])];
 if(art){const h=artHeight;saved.push(...remember(art,['height','min-height','max-height','flex-shrink']));for(const p of ['height','min-height','max-height'])art.style.setProperty(p,h+'px','important');art.style.setProperty('flex-shrink','0','important')}
 surface.style.setProperty('height',start.height+'px','important');
 surface.style.setProperty('overflow','clip','important');
 const gap=document.createElement('div');gap.setAttribute('aria-hidden','true');gap.style.cssText='height:'+initial.height+'px;flex:0 0 '+initial.height+'px;visibility:hidden;pointer-events:none';if(!wasHidden)form.before(gap);
 const set=(p,v)=>form.style.setProperty(p,v,'important');
 set('position','fixed');set('inset','auto');set('width',initial.width+'px');set('left',initial.left+'px');set('z-index','10020');set('margin','0');
 const began=performance.now();let timer=0,observer=null,ended=false;
 const place=()=>{
  if(ended)return;if(!surface.isConnected||!form.isConnected||form.hidden){done();return}
  const vh=vv?.height||innerHeight,top=vv?.offsetTop||0;
  const shortened=vh<start.height-75;
  const b=shortened?top+vh-8:performance.now()-began<700?Math.min(initial.bottom,top+vh*.40):gap.isConnected?gap.getBoundingClientRect().bottom:initial.bottom;
  set('top',Math.max(top+6,b-form.getBoundingClientRect().height)+'px');
 };
 function done(){
  if(ended)return;ended=true;clearTimeout(timer);observer?.disconnect();gap.remove();
  for(const [e,p,value,priority] of saved){if(value)e.style.setProperty(p,value,priority);else e.style.removeProperty(p)}
  vv?.removeEventListener('resize',place);vv?.removeEventListener('scroll',place);window.removeEventListener('resize',place);
  if(activeTyping?.field===field)activeTyping=null;
 }
 activeTyping={field,done};observer=new MutationObserver(()=>{if(!surface.isConnected||!form.isConnected||form.hidden)done()});
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 vv?.addEventListener('resize',place);vv?.addEventListener('scroll',place);window.addEventListener('resize',place);
 place();field.focus({preventScroll:true});timer=setTimeout(place,720);
}
export function releaseStreetComposer(){activeTyping?.done();}
