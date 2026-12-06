import hashlib,json,re,sys
from pathlib import Path
out,model=map(Path,sys.argv[1:])
script=out/'sherpa-onnx-wasm-main-asr.js'
js=script.read_text()
files=[]; n=0
with (out/'sherpa-onnx-wasm-main-asr.data').open('wb') as f:
 for title in ('decoder','encoder','joiner','tokens'):
  source=next(model.glob(title+'-*.int8.onnx')) if title!='tokens' else model/'tokens.txt'
  name=title+('.onnx' if title!='tokens' else '.txt')
  payload=source.read_bytes()
  files.append(dict(filename='/'+name,start=n,end=n+len(payload)));n+=len(payload);f.write(payload)
 assert 10**7<n<30*10**6
new,count=re.subn(r'loadPackage\(\{.*?remote_package_size.*?\}\)',lambda _: 'loadPackage('+json.dumps(dict(files=files,remote_package_size=n),separators=(',',':'))+')',js,count=1)
assert count==1
script.write_text(new)
