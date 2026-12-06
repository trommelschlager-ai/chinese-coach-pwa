import {lookupLessonAudio as lookupApproved, loadVerifiedGreeting} from './panda-street-hsk2-lesson1-audio.mjs';
export {loadVerifiedGreeting};
export const lookupLessonAudio=text=>lookupApproved(text);
export const openingHint=["我二〇〇二年出生。","Wǒ èr líng líng èr nián chūshēng.","Я родился в 2002 году."];
export const tiredHint=["不太方便说。","Bú tài fāngbiàn shuō.","Мне не очень удобно об этом говорить."];
