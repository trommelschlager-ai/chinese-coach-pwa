'use strict';
// The cover's Start button has already been pressed; use the existing intro
// action once, only if the engine is actually displaying the old intro.
document.addEventListener('DOMContentLoaded',()=>{
  const url=new URL(location.href);
  if(url.searchParams.get('from')!=='go-cover')return;
  const button=document.querySelector('#pg3-next,#pg5-next');
  if(!button||!/^Начать(?:\s+урок)?(?:\s*→)?$/u.test(button.textContent.trim()))return;
  button.click();
  url.searchParams.delete('from');
  history.replaceState(history.state,'',url);
});
