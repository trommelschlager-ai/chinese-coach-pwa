import test from 'node:test';
import assert from 'node:assert/strict';
import {callToneAnchors} from '../assets/panda-ai-call-tone-targets-v1.mjs';
const cases=[
  [
    "valid exact timing",
    {
      "text": "我是老师",
      "tokens": [
        "我",
        "是",
        "老",
        "师"
      ],
      "timestamps": [
        0.2,
        0.5,
        0.8,
        1.1
      ],
      "offset": 0
    },
    "我是老师",
    "unchanged",
    [
      0.2,
      0.5,
      0.8,
      1.1
    ]
  ],
  [
    "trim offset",
    {
      "text": "我是老师",
      "tokens": [
        "我",
        "是",
        "老",
        "师"
      ],
      "timestamps": [
        0.2,
        0.5,
        0.8,
        1.1
      ],
      "offset": 0.5
    },
    "我是老师",
    "unchanged",
    [
      0.7,
      1,
      1.3,
      1.6
    ]
  ],
  [
    "reviewed recovered syllables",
    {
      "text": "我式老式",
      "tokens": [
        "我",
        "式",
        "老",
        "式"
      ],
      "timestamps": [
        0.2,
        0.5,
        0.8,
        1.1
      ],
      "offset": 0
    },
    "我是老师",
    "recovered",
    [
      0.2,
      0.5,
      0.8,
      1.1
    ]
  ],
  [
    "nonmatching text",
    {
      "text": "我是学生",
      "tokens": [
        "我",
        "是",
        "老",
        "师"
      ],
      "timestamps": [
        0.2,
        0.5,
        0.8,
        1.1
      ],
      "offset": 0
    },
    "我是老师",
    "unchanged",
    null
  ],
  [
    "duplicate timing",
    {
      "text": "你好",
      "tokens": [
        "你",
        "好"
      ],
      "timestamps": [
        0.3,
        0.3
      ],
      "offset": 0
    },
    "你好",
    "unchanged",
    null
  ],
  [
    "padding timestamp",
    {
      "text": "你好",
      "tokens": [
        "你",
        "好"
      ],
      "timestamps": [
        0.3,
        2.4
      ],
      "offset": 0
    },
    "你好",
    "unchanged",
    null
  ],
  [
    "missing timings",
    {
      "text": "你好",
      "tokens": [
        "你",
        "好"
      ],
      "offset": 0
    },
    "你好",
    "unchanged",
    null
  ],
  [
    "unreviewed change",
    {
      "text": "我是学生",
      "tokens": [
        "我",
        "是",
        "学",
        "生"
      ],
      "timestamps": [
        0.2,
        0.5,
        0.8,
        1.1
      ],
      "offset": 0
    },
    "我是老师",
    "recovered",
    null
  ],
  [
    "non-Han token",
    {
      "text": "你好",
      "tokens": [
        "你",
        "好啊"
      ],
      "timestamps": [
        0.3,
        0.6
      ],
      "offset": 0
    },
    "你好",
    "unchanged",
    null
  ],
  [
    "negative timestamp",
    {
      "text": "你好",
      "tokens": [
        "你",
        "好"
      ],
      "timestamps": [
        -0.1,
        0.6
      ],
      "offset": 0
    },
    "你好",
    "unchanged",
    null
  ]
];
for(const [name,e,target,recovery,expected] of cases)test(name,()=>assert.deepEqual(callToneAnchors(e,target,recovery,2),expected));
