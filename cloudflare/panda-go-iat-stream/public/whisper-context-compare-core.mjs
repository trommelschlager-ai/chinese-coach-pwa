export async function compareWhisper(clip,recognize){
 const rows=[];
 for(const mode of ['plain','topic']){
  const result=await recognize(mode,clip);
  rows.push({mode,...result});
  if(result.error)break;
 }
 return rows;
}
