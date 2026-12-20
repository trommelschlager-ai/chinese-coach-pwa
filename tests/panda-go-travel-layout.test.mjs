import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as layout from '../assets/panda-ai-call-reference-v3.mjs';
test('the travel call reserves space for draft, transcript, controls and tone chart on a small phone',()=>{
 for (const h of [520,568,640,760,880]){
  const m=layout.travelCallBoxes(320,h,500,7);
  assert.ok(m.footerY-m.questionY-m.questionH-10>=244);
  assert.ok(m.photoY>=56 && m.photoY+m.photoHeight===m.questionY-5);
  assert.ok(m.footerSize>=54 && m.footerY+m.footerSize<=h-7);
 }
});
