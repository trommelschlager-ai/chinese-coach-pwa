import os,asyncio
from pathlib import Path
import edge_tts
import edge_tts.communicate as lib
cafile='/etc/ssl/certs/ca-certificates.crt'
if hasattr(lib,'SSL_CTX') and Path(cafile).is_file():
 lib.SSL_CTX.load_verify_locations(cafile)
lines={'opening':'对了，你哪年的？','answer':'我九九年的，你呢？','reply':'我零二年的。','reaction':'哦，那你比我小。','short':'我九九年的。'}
out=Path(os.environ.get('PANDA_AUDIO_OUT','recorded'))
out.mkdir(parents=True,exist_ok=True)
async def synth(k,zh):
 p=out/(k+'.mp3')
 await asyncio.wait_for(edge_tts.Communicate(zh,'zh-CN-YunjianNeural',rate='-15%',volume='+10%',pitch='+0Hz',connect_timeout=15,receive_timeout=20).save(str(p)),35)
 assert p.stat().st_size>1000
 print(k,p.stat().st_size,flush=True)
async def main():
 for k,zh in lines.items():await synth(k,zh)
asyncio.run(main())
