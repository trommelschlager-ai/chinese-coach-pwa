import test from 'node:test';import assert from 'node:assert/strict';import {patchFlightEntry} from './flight-live-entry.mjs';
test('visible Flight card works with legacy map having no lessons id',()=>{
 for(const src of ['<html><body><main><header>Карта</header><div class="map">Уроки</div></main></body></html>','<body><main class="old-map"><img src="map.webp"></main></body>','<body><div><a href="./hsk1-pronunciation.html">Тренажёр</a></div></body>']){
  const a=patchFlightEntry('hsk1-map.html',src);assert.match(a,/id="panda-flight-map-card"/);assert.equal((a.match(/Полёт тонов/g)||[]).length,1);assert.equal(patchFlightEntry('hsk1-map.html',a),a);
 }
});
