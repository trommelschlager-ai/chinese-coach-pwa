'use strict';
// Exercise the approved list map's inline script, not historical static href selectors.
const assert=require('node:assert/strict'),vm=require('node:vm');
const expected=['hsk1-first-v189.html','hsk1-second-v203.html','hsk1-third-v212.html','hsk1-fourth-v214.html','hsk1-fifth-v227.html','hsk1-family-v231.html','hsk1-weather-v231.html'];
function mapLinks(html,completed=0){
 const script=html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
 assert(script&&html.includes('id="lessons"'),'Current approved HSK1 map must have inline lesson list');
 const list={innerHTML:'',addEventListener(){}},notice={textContent:''};
 vm.runInNewContext(script,{document:{getElementById:id=>id==='lessons'?list:notice},localStorage:{getItem:key=>{assert.equal(key,'pg-hsk1-path-v371');return String(completed)}},location:{search:'',replace(){throw Error('unexpected redirect')}},URLSearchParams,addEventListener(){},setTimeout(){},clearTimeout(){}});
 const links=[...list.innerHTML.matchAll(/<a class="lesson" href="([^"]+)" data-index="(\d+)" aria-disabled="(true|false)">/g)];
 assert.equal(links.length,7,'Seven actual rendered lesson routes');
 const labels=[...list.innerHTML.matchAll(/<small>УРОК (\d+)<\/small><b>([^<]+)<\/b>/g)];
 assert.deepEqual(labels.map(x=>[Number(x[1]),x[2]]),[
  [1,'Знакомство'],[2,'Местоимения'],[3,'Числа'],[4,'Дни недели'],[5,'Месяцы и даты'],[6,'Моя семья'],[7,'Погода']
 ],'Current rendered lesson titles and numbers must match the seven-topic curriculum');
 assert.deepEqual(links.map(x=>x[1].split('?')[0]),expected.map(x=>'./'+x));
 for(const [index,link] of links.entries()){
  assert.equal(Number(link[2]),index);
  assert.equal(link[3],String(index>completed),'Sequential lesson unlock contract');
 }
 return links.map(x=>x[1]);
}
module.exports={mapLinks};
