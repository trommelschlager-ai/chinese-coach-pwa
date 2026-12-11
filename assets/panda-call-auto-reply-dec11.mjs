// Auto-submit only the actual transcript, once, after the tone preview has settled.
// Unknown ASR confidence is not a verified pronunciation grade.
export function nextAutoReply(state, input){
 const {draftId,text,now,blocked,toneStatus}=input;
 if(!draftId||!String(text||'').trim())return {id:null,readyAt:null,send:false};
 const current=state.id===draftId?state:{id:draftId,readyAt:null,send:false};
 if(current.sent)return {...current,send:false};
 if(blocked||['recording','processing','analyzing'].includes(toneStatus))return {...current,readyAt:null,send:false};
 const readyAt=current.readyAt??now;
 return {...current,readyAt,send:now-readyAt>=1000};
}
