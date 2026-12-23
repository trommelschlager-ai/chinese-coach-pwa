// Visual reward only, created after real phoneme + tone validation.
// The measured pitch trace is never overwritten or fabricated.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export class LanternReward{
 constructor(flight){
  this.flight=flight;this.done=false;this.time=0;
  // Retain real hits reached during live speech. All other lamps remain dark.
  let prefix=0;while(prefix<flight.lamps.length&&flight.lamps[prefix].lit)prefix++;
  flight.hits=prefix;flight.lamps.forEach((l,i)=>l.lit=i<prefix);
  this.next=prefix;this.begin();
 }
 begin(){
  const f=this.flight,last=f.lamps.at(-1),l=f.lamps[this.next];
  this.from={x:f.x,y:f.y};this.to=l?{x:l.x,y:l.y}:{x:Math.min(.86,last.x+.15),y:last.y};
  this.time=0;
  this.duration=l?clamp(Math.hypot(this.to.x-f.x,this.to.y-f.y)*.65,.15,.25):.14;
 }
 step(dt){
  if(this.done||!Number.isFinite(dt))return;
  const f=this.flight;
  this.time=Math.min(this.duration,this.time+clamp(dt,0,.05));
  const u=this.time/this.duration,p=u*u*(3-2*u);
  f.x=this.from.x+(this.to.x-this.from.x)*p;
  f.y=this.from.y+(this.to.y-this.from.y)*p;
  if(u<1)return;
  f.x=this.to.x;f.y=this.to.y;
  if(this.next<f.lamps.length){f.lamps[this.next].lit=true;this.next++;f.hits=this.next;this.begin();}
  else this.done=true;
 }
}
