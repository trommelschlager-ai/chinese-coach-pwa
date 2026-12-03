// Approved stage 2: exact visual hierarchy, exact-text MP3s only.
const CSS="\n*{box-sizing:border-box}:host{display:block;background:#63401e;margin:0;color:#301a0f;font:16px/1.2 system-ui,sans-serif}.stage-shell{max-width:480px;min-height:100dvh;margin:auto;padding:5px;background:linear-gradient(145deg,#fff1ce,#b67b3f 45%,#fff0c8 80%,#a56b31);display:flex}.screen{min-width:0;flex:1;display:flex;flex-direction:column;min-height:calc(100dvh - 10px);padding:10px 11px 8px;border:2px solid #fff3da;border-radius:26px;background:radial-gradient(ellipse at 30% 0%,#fffaf0 0%,#fff1dc 55%,#f1d4ae 100%);box-shadow:inset 0 0 0 2px #a67c50,0 1px 5px #442109;gap:8px}button{font:inherit;cursor:pointer}.badge{align-self:center;min-width:145px;text-align:center;padding:4px 12px;color:#fff4df;background:linear-gradient(#aa6b3e,#6f3519);box-shadow:inset 0 1px 1px #e6b47f;border-radius:25px;font-weight:800;font-size:17px}.heading{display:flex;align-items:center;gap:8px;min-width:0}.heading h1{font-size:clamp(17px,5vw,23px);line-height:1.15;margin:0;font-weight:850;letter-spacing:-.035em}.gold{background:linear-gradient(#e9b46b,#a8651f 48%,#60300e);color:#fff7e2;border:1.5px solid #ffdfa3;box-shadow:inset 0 1px 2px #fff3be,0 2px 3px #8e592e77;border-radius:24px;min-height:44px;display:grid;place-items:center;flex:none;text-shadow:0 1px 2px #6c3815}.gold:active{transform:translateY(2px);box-shadow:inset 0 0 2px #714318}.gold:focus-visible{outline:3px solid #1e63b9;outline-offset:2px}.book{width:47px;height:47px}.book svg{width:28px;height:28px}.content{display:grid;grid-template-columns:minmax(0,2.25fr) minmax(0,1fr);gap:7px;flex:1;min-height:0}.examples,.notes{display:grid;gap:8px;min-width:0;align-content:stretch}.examples{grid-template-rows:repeat(3,minmax(0,1fr))}.notes{grid-template-rows:repeat(2,minmax(0,1fr))}.item{display:flex;flex-direction:column;gap:5px;min-width:0;justify-content:center}.rule{font-size:clamp(13px,3.8vw,16px);font-weight:750;line-height:1.22}.phrase{position:relative;min-width:0;display:grid;gap:3px;padding:8px 46px 8px 7px;border:1px solid #dfbf92;border-radius:12px;background:linear-gradient(#fff9ee,#ffefd1);box-shadow:0 2px 3px #9b653831,inset 0 1px 1px #fff}.hanzi{font:800 clamp(19px,5.3vw,26px)/1.2 \"Noto Serif CJK SC\",\"Noto Sans CJK SC\",serif;letter-spacing:-.04em}.py{font-size:clamp(11px,3.1vw,14px);line-height:1.22}.ru{font-size:clamp(12px,3.35vw,15px);line-height:1.22}.audio{width:44px;height:44px;padding:0;border-radius:50%;position:absolute;right:3px;top:50%;transform:translateY(-50%)}.audio:active{transform:translateY(calc(-50% + 2px))}.audio svg{width:22px;height:22px}.note{min-width:0;padding:7px 5px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border-radius:12px;border:1px solid #dfbf92;background:linear-gradient(#fff9e0,#ffe9b9);box-shadow:0 2px 3px #9b653831}.note h2{margin:0;font-size:clamp(12px,3.5vw,15px);text-align:center;line-height:1.15}.note .hanzi{font-size:clamp(24px,7vw,34px);text-align:center}.note p{margin:0;font-size:clamp(11px,3.05vw,13px);line-height:1.25;overflow-wrap:anywhere}.note .py{font-weight:650}.nav{display:flex;justify-content:space-between;margin-top:auto}.nav button{width:56px;height:44px;font-size:30px;font-weight:800;line-height:1}.notice{font-size:12px;text-align:center;color:#87512c}.notice:empty{display:none}@media(max-height:700px){.screen{gap:5px;padding:7px 8px 6px}.content,.examples,.notes{gap:5px}.phrase{padding-block:5px}.note{gap:3px}.book{width:43px;height:43px}}\n\n.audio:disabled{opacity:.55;cursor:not-allowed}.audio:disabled:active{transform:translateY(-50%)}";
const MARKUP="<section class=\"screen\"><div class=\"badge\">Этап 2 / 8</div><div class=\"heading\"><div class=\"gold book\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"><path d=\"m2 8 10-5 10 5-10 5zM6 10v6q6 5 12 0v-6M22 8v8\"/></svg></div><h1>Ключевые конструкции</h1></div><div class=\"content\"><div class=\"examples\"></div><aside class=\"notes\"></aside></div><div class=\"notice\" role=\"status\" id=\"status\"></div><nav class=\"nav\"><button class=\"gold\" id=\"prev\" aria-label=\"Назад\">‹</button><button class=\"gold\" id=\"next\" aria-label=\"Далее\">›</button></nav></section>";
const SPEAKER='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4zM16 9q4 3 0 6M18 5q7 7 0 14"/></svg>';
export function mountApprovedConstructions(host,opts){
 const shell=document.createElement('div');shell.className='approved-constructions-host';host.append(shell);const root=shell.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent=CSS;const frame=document.createElement('div');frame.className='stage-shell';frame.innerHTML=MARKUP;root.append(style,frame);
 const status=root.getElementById('status');
 const examples=root.querySelector('.examples'),notes=root.querySelector('.notes');
 function node(tag,className,text){
   const element=document.createElement(tag);element.className=className;
   if(text!==undefined)element.textContent=text;
   return element;
 }
 for(const {rule,line,caption} of opts.constructions.examples){
   const section=node('section','item'),ruleNode=node('div','rule',rule);
   if(caption){
     const annotation=node('span','',caption);
     annotation.style.fontWeight='550';
     ruleNode.append(document.createElement('br'),annotation);
   }
   const phrase=node('div','phrase'),hanzi=node('div','hanzi',line[0]);
   hanzi.lang='zh-Hans';
   const audio=node('button','gold audio');
   audio.type='button';audio.innerHTML=SPEAKER;
   audio.disabled=!opts.available(line);
   audio.setAttribute('aria-label',(audio.disabled?'Озвучка пока недоступна: ':'Прослушать: ')+line[0]);
   audio.onclick=()=>opts.play(line,status);
   phrase.append(hanzi,node('div','py',line[1]),node('div','ru',line[2]),audio);
   section.append(ruleNode,phrase);examples.append(section);
 }
 for(const {title,subtitle,hanzi,pinyin,paragraphs} of opts.constructions.notes){
   const section=node('section','note'),heading=node('h2','',title);
   heading.append(document.createElement('br'),subtitle);
   const term=node('div','hanzi',hanzi);term.lang='zh-Hans';
   section.append(heading,term,node('div','py',pinyin),...paragraphs.map(text=>node('p','',text)));
   notes.append(section);
 }
 root.getElementById('prev').onclick=opts.back;root.getElementById('next').onclick=opts.next;return root;
}
