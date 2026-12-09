// Deployment smoke test only. No iFLYTEK secrets or audio processing.
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const headers = {"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"};
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return new Response(JSON.stringify({service:"panda-iflytek",version:"cf-pilot-20261209-1",status:"ok",assessmentEnabled:false}),{headers});
    }
    return new Response(JSON.stringify({error:"PILOT_DISABLED",assessmentEnabled:false}),{status:503,headers});
  }
};
