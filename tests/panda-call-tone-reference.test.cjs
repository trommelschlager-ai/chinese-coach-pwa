const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../assets/panda-ai-call-pilot-v1.mjs'),'utf8');
const functionStart=source.indexOf('let lastVerifiedGuide');
const functionEnd=source.indexOf('function renderTone(',functionStart);
function node(name,cls,text=''){
 const children=[],style={setProperty(){}};
 return {name,cls,text,children,dataset:{},style,append(...x){children.push(...x)},setAttribute(k,v){(this.attributes||={})[k]=v},replaceChildren(){children.length=0},all(){return [this,...children.flatMap(x=>x.all())]}};
}
function fixture(){
 let calls=[];const answer={zh:'我是学生',syllables:[['我','wǒ',3],['是','shì',4],['学','xué',2],['生','sheng',0]].map(([han,py,expected])=>({han,py,expected,lexical:expected}))};
 const tonePanel=node('main','panel'),ctx={toneKey:'',tonePanel,toneDetailBody:node('div','details'),guidedHsk1HintsFor:()=>[answer],classicHintsFor:()=>[],replyKey:t=>(t||'').replace(/[^\p{Script=Han}]/gu,''),comparisonTarget:t=>t===answer.zh?answer:null,callToneTarget:t=>t===answer.zh?answer:null,document:{createElementNS:(_,name)=>node(name,'')},el:node,renderPitch:()=>node('svg','raw'),callToneGuide:s=>s.expected===3?[0,-1,-2,-3,-3]:s.expected===4?[3,2,0,-2,-3]:[3,3,3,3,3],pauseListening:()=>calls.push('pauseListening'),closeComposer:()=>{},refresh:()=>{},bridge:()=>({callPilot:{snapshot:()=>({connected:true}),pause:()=>calls.push('pause'),recordTone:t=>calls.push(t)}})};
 vm.createContext(ctx);vm.runInContext(source.slice(functionStart,functionEnd),ctx);
 const render=(result,heard)=>ctx.renderFirstLessonToneComparison(result,'你是学生吗？',heard,false);
 return {render,answer,tonePanel,calls};
}
test('screenshot transcription keeps the reviewed green guide, measured raw voice, but no fake segment grades',async()=>{
 const f=fixture(),heard='我师血生';
 f.render({status:'measured',phrase:heard,pitch:[[0,2],[.5,3],[1,4]],syllables:[]},heard);
 const nodes=f.tonePanel.all();
 assert.match(nodes.find(x=>x.cls==='pgc-tone-label').text,/我是学生/);
 assert.equal(nodes.filter(x=>x.cls==='pgc-tone-compare-card').length,4);
 assert.ok(nodes.some(x=>x.cls==='raw'));
 assert.equal(nodes.some(x=>x.dataset.toneError),false);
 const record=nodes.find(x=>x.name==='button'&&x.text==='Проверить тоны образца');
 assert.ok(record);await record.onclick();
 assert.deepEqual(f.calls,['pauseListening','pause','我是学生']);
});
test('verified result retains existing per-syllable error presentation',()=>{
 const f=fixture(),phrase=f.answer.zh;
 f.render({status:'measured',phrase,pitch:[[0,2],[.5,3],[1,4]],syllables:f.answer.syllables.map((s,i)=>({...s,shape:[0,1,2,3,4],grade:i===0?'error':'uncertain'}))},phrase);
 const nodes=f.tonePanel.all();
 assert.equal(nodes.filter(x=>x.dataset.toneError==='true').length,1);
 assert.equal(nodes.some(x=>x.cls==='raw'),false);
});
test('comparison cards explain low third vs sharp fourth without inflating each guide',()=>{
 const f=fixture(),phrase=f.answer.zh;
 f.render({status:'measured',phrase,pitch:[[0,2],[.5,3],[1,4]],syllables:[]},phrase);
 const cards=f.tonePanel.all().filter(x=>x.cls==='pgc-tone-compare-card');
 assert.equal(cards.length,4);
 assert.match(cards[0].children[1].text,/низко/);
 assert.match(cards[1].children[1].text,/вниз/);
 const path=card=>card.all().find(x=>x.attributes?.class==='pgc-tone-compare-guide').attributes.d;
 const firstY=s=>Number(s.trim().match(/^M[\d.]+ ([\d.]+)/)[1]);
 assert.ok(firstY(path(cards[0]))-firstY(path(cards[1]))>=5);
 assert.ok(f.tonePanel.all().some(x=>x.name==='button'&&x.text==='Проверить тоны образца'));
});
