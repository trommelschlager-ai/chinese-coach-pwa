// Tone analysis is display-only, and the call still waits for playback and
// pending tone analysis before rearming the microphone for the next turn.
export function nextAutoReply(state,input){
 const {draftId,text,now,blocked,toneStatus}=input;
 if(!draftId||!String(text||'').trim())return {id:null,readyAt:null,send:false};
 const current=state.id===draftId?state:{id:draftId,readyAt:null,send:false};
 if(current.sent)return {...current,send:false};
 if(blocked||toneStatus==='recording')return {...current,readyAt:null,send:false};
 const readyAt=current.readyAt??now;
 return {...current,readyAt,send:now-readyAt>=200};
}
