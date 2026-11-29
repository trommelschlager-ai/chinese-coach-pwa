// Explicit pedagogical expectations, not a general sandhi engine or classifier.
import {validateDiagnostic} from './panda-tone-validator-bridge-v02.mjs';
const TARGETS=[["来自","lái zì",[2,4],[2,4]],["现在","xiàn zài",[4,4],[4,4]],["住在","zhù zài",[4,4],[4,4]],["工作","gōng zuò",[1,4],[1,4]],["爱好","ài hào",[4,4],[4,4]],["学习","xué xí",[2,2],[2,2]],["我叫米沙","wǒ jiào mǐ shā",[3,4,3,1],[3,4,3,1]],["我来自俄罗斯","wǒ lái zì é luó sī",[3,2,4,2,2,1],[3,2,4,2,2,1]],["我现在住在莫斯科","wǒ xiàn zài zhù zài mò sī kē",[3,4,4,4,4,4,1,1],[3,4,4,4,4,4,1,1]],["我在公司工作","wǒ zài gōng sī gōng zuò",[3,4,1,1,1,4],[3,4,1,1,1,4]],["我的爱好是听音乐","wǒ de ài hào shì tīng yīn yuè",[3,0,4,4,4,1,1,4],[3,0,4,4,4,1,1,4]],["我每天学习中文","wǒ měi tiān xué xí zhōng wén",[3,3,1,2,2,1,2],[null,3,1,2,2,1,2]],["你来自哪里","nǐ lái zì nǎ lǐ",[3,2,4,3,3],[3,2,4,2,3]],["你现在住在哪里","nǐ xiàn zài zhù zài nǎ lǐ",[3,4,4,4,4,3,3],[3,4,4,4,4,2,3]],["你的爱好是什么","nǐ de ài hào shì shén me",[3,0,4,4,4,2,0],[3,0,4,4,4,2,0]],["你好","nǐ hǎo",[3,3],[2,3]],["一天","yī tiān",[1,1],[4,1]],["一个","yī gè",[1,4],[2,null]],["不是","bù shì",[4,4],[2,4]],["不来","bù lái",[4,2],[4,2]],["妈妈","mā ma",[1,0],[1,0]],["喝汤","hē tāng",[1,1],[1,1]],["白糖","bái táng",[2,2],[2,2]],["躺下","tǎng xià",[3,4],[3,4]],["很烫","hěn tàng",[3,4],[3,4]]];
TARGETS.push(...[["我来自中国","wǒ lái zì zhōng guó",[3,2,4,1,2],[3,2,4,1,2]],["我现在住在北京","wǒ xiàn zài zhù zài běi jīng",[3,4,4,4,4,3,1],[3,4,4,4,4,3,1]],["我的爱好是运动","wǒ de ài hào shì yùn dòng",[3,0,4,4,4,4,4],[3,0,4,4,4,4,4]],["汤","tāng",[1],[1]],["糖","táng",[2],[2]],["躺","tǎng",[3],[3]],["烫","tàng",[4],[4]],["八","bā",[1],[1]],["拔","bá",[2],[2]],["把","bǎ",[3],[3]],["爸","bà",[4],[4]]]);
export const ABOUT_ME_DIAGNOSTIC_TEXTS=Object.freeze(["来自","现在","住在","工作","爱好","学习","我叫米沙","我来自俄罗斯","我现在住在莫斯科","我在公司工作","我的爱好是听音乐","我每天学习中文","你来自哪里","我来自中国","你现在住在哪里","我现在住在北京","你的爱好是什么","我的爱好是运动"]);
export const ISOLATED_DIAGNOSTIC_TEXTS=Object.freeze(["汤","糖","躺","烫","八","拔","把","爸"]);
TARGETS.push(["妈","mā",[1],[1]],["麻","má",[2],[2]],["马","mǎ",[3],[3]],["骂","mà",[4],[4]]);
function toneTarget(text){
 const normalized=String(text??"").replace(/[\p{P}\s]/gu,"");
 const row=TARGETS.find(x=>x[0]===normalized);if(!row)return null;
 const [zh,py,lexical,surface]=row;
 return {zh,syllables:[...zh].map((han,i)=>({han,pinyin:py.split(" ")[i],lexical:lexical[i],expected:surface[i],note:surface[i]===null?"context-review":surface[i]===0?"neutral-context-dependent":lexical[i]!==surface[i]?"sandhi":surface[i]===3?"third-tone-context-dependent":"lexical"})),grade:null};
}
function reviewAlignedSyllables({text,points,duration,intervals,textVerified=false,boundarySource}={}){
 const target=toneTarget(text);if(!target)return {status:"unknown-target",syllables:[],grade:null,canAffectProgress:false};
 if(!Array.isArray(intervals)||intervals.length!==target.syllables.length)return {status:"manual-boundaries-required",syllables:[],grade:null,canAffectProgress:false};
 if(!Number.isFinite(duration)||duration<=0||intervals.some((b,i)=>!Array.isArray(b)||b.length!==2||!b.every(Number.isFinite)||b[0]<0||b[1]>duration||b[0]>=b[1]||(i>0&&b[0]<intervals[i-1][1])))throw new TypeError("Invalid syllable intervals");
 const verified=textVerified===true&&boundarySource==="reviewed";
 const syllables=intervals.map(([start,end],i)=>({...target.syllables[i],start,end,...validateDiagnostic({points,start,end,duration,alignment:verified?"verified":"manual",textVerified:verified})}));
 return {status:verified?"diagnostic-only":"needs-review",syllables,grade:null,canAffectProgress:false};
}
export {toneTarget,reviewAlignedSyllables};
