// Collision simulation, independent from any speech/word recognizer.
// Coordinates are normalized to the visible game field.
export const rounds=[
 {hanzi:'八',pinyin:'bā',ru:'восемь',tone:1,name:'Высокий ровный',start:.28,ys:[.28,.28,.28],audio:'lantern-ba1.mp3'},
 {hanzi:'鱼',pinyin:'yú',ru:'рыба',tone:2,name:'Восходящий',start:.63,ys:[.63,.52,.31],audio:'lantern-yu2.mp3'},
 {hanzi:'闪',pinyin:'shǎn',ru:'сверкать',tone:3,name:'Низкий, затем вверх',start:.50,ys:[.50,.60,.46],audio:'lantern-shan3.mp3'},
 {hanzi:'爸',pinyin:'bà',ru:'папа',tone:4,name:'Нисходящий',start:.25,ys:[.25,.40,.68],audio:'lantern-ba4.mp3'}
];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
export class LanternFlight{
 constructor(round){this.round=round;this.x=.14;this.y=round.start;this.hits=0;this.base=0;this.pitches=[];this.path=[];this.lamps=round.ys.map((y,i)=>({x:.28+i*.20,y,lit:false}));}
 feed(hz,confidence,rms,dt=.012){
  if(this.hits===3||!Number.isFinite(hz)||hz<=0||confidence<.72||rms<.00030)return false;
  this.pitches.push(hz);if(this.pitches.length>3)this.pitches.shift();
  if(!this.base){if(this.pitches.length<3)return false;this.base=median(this.pitches)}
  const st=12*Math.log2(median(this.pitches)/this.base);
  this.y=clamp(this.round.start-st*.063,.13,.83);
  const lamp=this.lamps[this.hits];
  // Panda can advance only on measured pitch. At a lamp, hold until physical
  // proximity on both axes. No scripted level, simulated voice or silent timer.
  this.x=Math.min(lamp.x-.024,this.x+3.05*clamp(dt,0,.025));
  this.path.push({x:this.x,y:this.y});if(this.path.length>180)this.path.shift();
  const nearX=Math.abs(this.x-lamp.x)<=.038,nearY=Math.abs(this.y-lamp.y)<=.066;
  if(nearX&&nearY){lamp.lit=true;this.hits++;return true;}
  return false;
 }
}
