import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as layout from '../assets/panda-ai-call-reference-v3.mjs';
test('travel uses the standard portrait size and leaves space for the bottom tone tracks',()=>{
 for (const h of [520,568,640,760,880]){
  const w=320,m=layout.travelCallBoxes(w,h,500,7);
  assert.equal(m.photoHeight,685*w/694);
  assert.ok(m.footerY-m.questionY-m.questionH-10>=179.5);
  assert.equal(m.photoY+m.photoHeight,m.questionY-5);
  assert.ok(m.footerSize>=75 && m.footerY+m.footerSize<=h-7);
 }
});
