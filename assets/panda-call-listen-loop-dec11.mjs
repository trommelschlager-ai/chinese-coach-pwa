// Turn-taking gate: one capture per queued turn, after playback and analysis.
export function nextListenTurn(state,input){
 const {enabled,armed,queued,connected,done,blocked,now}=input;
 if(!enabled||!armed||!queued||!connected||done||blocked)return {idleSince:null,start:false};
 const idleSince=state.idleSince??now;
 return {idleSince,start:now-idleSince>=350};
}
