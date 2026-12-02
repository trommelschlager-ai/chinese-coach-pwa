// Shared, immutable V1.0 illustration map; source coordinates refer to the 941×1672 approved PNGs.
// Crop only illustration regions; all text, navigation and exercises remain live HTML.
export const REFERENCE_ART=Object.freeze({
  "cover": [
    "01",
    "00-cover.png",
    0,
    110,
    420,
    500
  ],
  "icon-words": [
    "01",
    "00-cover.png",
    32,
    820,
    139,
    132
  ],
  "icon-phrases": [
    "01",
    "00-cover.png",
    489,
    820,
    135,
    132
  ],
  "icon-messages": [
    "01",
    "00-cover.png",
    32,
    991,
    139,
    125
  ],
  "icon-call": [
    "01",
    "00-cover.png",
    489,
    1157,
    136,
    123
  ],
  "icon-challenge-icon": [
    "01",
    "00-cover.png",
    32,
    1322,
    139,
    125
  ],
  "icon-recap": [
    "01",
    "00-cover.png",
    489,
    1322,
    136,
    125
  ],
  "icon-listen": [
    "01",
    "03-listening.png",
    74,
    246,
    138,
    111
  ],
  "icon-tone": [
    "01",
    "04-tones.png",
    47,
    226,
    125,
    115
  ],
  "word-recent": [
    "01",
    "01-words.png",
    36,
    535,
    163,
    135
  ],
  "word-how": [
    "01",
    "01-words.png",
    489,
    535,
    165,
    136
  ],
  "word-okay": [
    "01",
    "01-words.png",
    36,
    708,
    164,
    134
  ],
  "word-bit": [
    "01",
    "01-words.png",
    489,
    708,
    165,
    135
  ],
  "word-tired": [
    "01",
    "01-words.png",
    36,
    879,
    164,
    135
  ],
  "word-busy": [
    "01",
    "01-words.png",
    489,
    879,
    165,
    135
  ],
  "listening": [
    "01",
    "03-listening.png",
    0,
    365,
    325,
    380
  ],
  "tones": [
    "01",
    "04-tones.png",
    0,
    349,
    260,
    400
  ],
  "messages": [
    "02",
    "05-messages.png",
    0,
    396,
    270,
    500
  ],
  "challenge": [
    "02",
    "07-challenge.png",
    0,
    362,
    941,
    320
  ],
  "recap": [
    "02",
    "08-recap.png",
    0,
    345,
    322,
    305
  ],
  "phrases": [
    "01",
    "02a-phrases.png",
    0,
    704,
    304,
    465
  ],
  "secrets": [
    "01",
    "02b-secrets.png",
    0,
    562,
    306,
    400
  ],
  "builder": [
    "01",
    "02c-builder.png",
    558,
    1024,
    348,
    204
  ],
  "practice": [
    "01",
    "02d-practice.png",
    0,
    414,
    264,
    390
  ]
});
export function referenceCrop(name){
  const item=REFERENCE_ART[name];
  if(!item)throw new RangeError('Unknown approved art: '+name);
  const [part,file,x,y,w,h]=item;
  if(x<0||y<0||w<=0||h<=0||x+w>941||y+h>1672)throw new RangeError('Invalid approved crop: '+name);
  return {src:'./docs/design-lock/references/hsk2-v1-part-'+part+'/'+file,aspect:w+'/'+h,width:941/w*100+'%',left:-x/w*100+'%',top:-y/h*100+'%'};
}
