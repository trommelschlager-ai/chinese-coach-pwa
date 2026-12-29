// A connection deadline is only for the HTTP Upgrade, never for the live audio.
// streamToVendor owns cancellation and closes the established socket.
export async function openVendorSocket(url, signal, {fetchImpl=fetch,timeoutMs=8000}={}){
 const handshake=new AbortController();
 const abort=()=>handshake.abort(signal?.reason??Error('CANCELLED'));
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(()=>handshake.abort(Error('VENDOR_CONNECT_TIMEOUT')),timeoutMs);
 try{
  const response=await fetchImpl(url,{headers:{Upgrade:'websocket'},redirect:'manual',signal:handshake.signal});
  if(handshake.signal.aborted){try{response.webSocket?.close(1000,'cancelled')}catch{};throw handshake.signal.reason}
  return response.webSocket;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
