import {mountStreetLesson} from './panda-street-hsk2-course-flow.mjs';
import {LESSON1} from './panda-street-hsk2-lesson1-content.mjs';
import * as audio from './panda-street-hsk2-lesson1-audio.mjs';
import * as dialogue from './panda-street-hsk2-dialogue-v1.mjs';

export const {go, openLessonCall}=mountStreetLesson({lesson:LESSON1, audio, dialogue});
