(()=>{const viewport=window.visualViewport;if(!viewport)return;
 let frame=0;
 const root=document.documentElement;
 function apply(){frame=0;if(Math.abs(viewport.scale-1)>0.02)return;const height=Math.floor(viewport.height);if(height>0)root.style.setProperty('--go-lesson-height',height+'px')}
 function sync(){if(!frame)frame=requestAnimationFrame(apply)}
 apply();viewport.addEventListener('resize',sync,{passive:true});window.addEventListener('resize',sync,{passive:true});window.addEventListener('pageshow',sync,{passive:true});
})();
