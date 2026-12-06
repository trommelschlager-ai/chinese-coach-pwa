import {mountStreetLesson} from './panda-street-hsk2-course-flow.mjs';
import {LESSON2} from './panda-street-hsk2-lesson2-content.mjs';
import * as audio from './panda-street-hsk2-lesson2-audio.mjs';
import * as dialogue from './panda-street-hsk2-lesson2-dialogue.mjs';
export const {go,openLessonCall}=mountStreetLesson({lesson:LESSON2,audio,dialogue});
