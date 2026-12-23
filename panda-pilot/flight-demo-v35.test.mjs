import test from 'node:test';import assert from 'node:assert/strict';
import {applyDemoFlight,demoInterval} from '../panda-flight/lantern-demo.mjs';
const flight=round=>({round,path:[{x:.14,y:round.start}],x:.14,y:round.start,hits:0,lamps:round.ys.map((y,i)=>({x:.28+i*.2,y,lit:false}))});
test('third tone example descends then rises and retains three connected lanterns',()=>{
 const f=flight({start:.50,ys:[.50,.60,.46]});applyDemoFlight(f,.22);assert.equal(f.hits,1);assert.equal(f.y,.50);
 applyDemoFlight(f,.52);assert.equal(f.hits,2);assert.equal(f.y,.60);
 applyDemoFlight(f,.84);assert.equal(f.hits,3);assert.equal(f.y,.46);
 applyDemoFlight(f,1);assert.ok(f.x>f.lamps[2].x);assert.equal(f.hits,3);assert.deepEqual(f.path,[{x:.14,y:.50}]);
});
test('example only moves in voiced interval with finite bounds',()=>{
 assert.deepEqual(demoInterval([[0,0,0,0],[.3,180,.9,.04],[.7,240,.9,.04],[1,0,0,0]],1),{begin:.3,end:.725});
 assert.deepEqual(demoInterval([],1),{begin:0,end:1});
});
