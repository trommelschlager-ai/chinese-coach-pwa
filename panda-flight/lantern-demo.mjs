// The demo is an explicitly labelled teaching route, not a measured student attempt.
// Its position follows the narrator's voiced interval and never awards student points.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function demoInterval(frames,duration){
 const voiced=(frames||[]).filter(f=>Array.isArray(f)&&f[1]>0&&f[2]>=.72&&f[3]>=.0003);
 const max=Number.isFinite(duration)&&duration>0?duration:Math.max(0.3,...(frames||[]).map(f=>f[0]||0));
 if(!voiced.length)return {begin:0,end:max};
 const begin=clamp(voiced[0][0],0,max),end=clamp(voiced.at(-1)[0]+.025,0,max);
 return end-begin>=.08?{begin,end}:{begin:0,end:max};
}
export function applyDemoFlight(flight,progress){
 const p=clamp(Number(progress)||0,0,1);
 const points=[{x:.14,y:flight.round.start,at:0},...flight.lamps.map((l,i)=>({x:l.x,y:l.y,at:[.22,.52,.84][i]})),{x:.83,y:flight.lamps.at(-1).y,at:1}];
 let i=points.findIndex((a,idx)=>idx>0&&p<=a.at);if(i<1)i=points.length-1;
 const a=points[i-1],b=points[i],t=clamp((p-a.at)/(b.at-a.at),0,1),e=t*t*(3-2*t);
 flight.x=a.x+(b.x-a.x)*e;flight.y=a.y+(b.y-a.y)*e;
 flight.lamps.forEach((l,j)=>l.lit=p>=points[j+1].at);
 flight.hits=flight.lamps.filter(l=>l.lit).length;
 // Student trace is deliberately not changed. Demo path is the existing dashed reference.
}
