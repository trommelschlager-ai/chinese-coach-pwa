import hashlib,json,os,pathlib,shutil,subprocess,zipfile,urllib.request
R=pathlib.Path.cwd(); S=R/'cloudflare/panda-tone-phone-auto/site'; S.mkdir(parents=True,exist_ok=False)
z=pathlib.Path('/tmp/panda-phone-artifact/panda-tone-phone-preview.zip')
assert hashlib.sha256(z.read_bytes()).hexdigest()=='ef930f5bf13f4af04ad800b368340c6a61bbbbebe8471ca68041df331da5835f'
with zipfile.ZipFile(z) as f:
 for name in f.namelist():
  p=pathlib.PurePosixPath(name);assert not p.is_absolute() and '..' not in p.parts
  dest=S/p;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(f.read(name))
for name in ['assets/panda-hsk2-preview-core-v1.mjs','assets/panda-ai-beginner-speech-v1.mjs','assets/panda-ai-call-pilot-v1.mjs','assets/panda-ai-call-tone-capture-v1.mjs','assets/panda-ai-call-tone-worker-v1.mjs','assets/panda-ai-call-tone-targets-v1.mjs','assets/panda-ai-call-reference-v3.mjs','assets/panda-ai-call-reference-v3.css','panda-ai-tone-evidence-preview.html','panda-tone-lab-v35/assets/panda-phrase-sherpa-v1.mjs','panda-tone-lab-v35/assets/panda-phrase-sherpa-worker-v1.js']:
 p=S/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(R/name,p)
p=S/'assets/panda-hsk2-preview-core-v1.mjs';s=p.read_text();old="if('serviceWorker' in navigator && !['localhost','127.0.0.1','terminal.local'].includes(location.hostname))";assert s.count(old)==1;p.write_text(s.replace(old,"if(false && 'serviceWorker' in navigator && !['localhost','127.0.0.1','terminal.local'].includes(location.hostname))"))
# Resolve the exact follow-up from the registry served by this preview.
registry=(S/'assets/panda-hsk2-preview-audio-v1.mjs').as_uri()
source=subprocess.check_output(['node','--input-type=module','-e',
 f'import {{lookupPandaVoiceClip}} from {json.dumps(registry)}; console.log(lookupPandaVoiceClip("你好吗？")?.src ?? "")'], text=True).strip()
clip=pathlib.PurePosixPath(source)
assert source and clip.parts[0]=='assets' and '..' not in clip.parts and clip.suffix=='.mp3',source
(S/clip).parent.mkdir(parents=True,exist_ok=True)
shutil.copyfile(R/clip,S/clip)
print('APPROVED_FOLLOWUP_AUDIO',source,flush=True)
# The local worker uses same-origin copies of the original frozen model. Git blob
# identities are checked before deployment. No user speech is sent to the model host.
model=S/'panda-tone-lab-v35/assets/panda-sherpa-v34';model.mkdir(parents=True)
commit='e4dcdd9af7b690b85a991961773daa5f56628e1d'
files={'sherpa-onnx-asr.js':'39abb82192b712fa0b13f893339d092402c4597c','sherpa-onnx-wasm-main-asr.data':'19e9863b84e24a13bf4bd6bf627346197b8bb027','sherpa-onnx-wasm-main-asr.js':'d2791b2ce1810eeac0caca0de6608925a8877674','sherpa-onnx-wasm-main-asr.wasm':'5e390b370826e5d9ebb9ee08212f7531aed26992'}
for name,expected in files.items():
 with urllib.request.urlopen('https://raw.githubusercontent.com/trommelschlager-ai/chinese-coach-pwa/'+commit+'/'+name,timeout=90) as r:b=r.read()
 assert hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==expected,name
 assert len(b)<25*1024*1024
 (model/name).write_bytes(b)
p=S/'index.html';s=p.read_text();p.write_text(s.replace('toneEvidence=1','toneEvidence=1&toneAuto=1'))
# Explicit entry parameters are kept on the shared preview URL.
print('AUTO_PACKAGE_READY',len(list(S.rglob('*'))),flush=True)
