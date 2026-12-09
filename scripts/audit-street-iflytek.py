"""Read-only iFLYTEK ISE pilot. Never prints credentials, URLs or raw responses."""
import argparse, base64, hashlib, hmac, json, math, os, re, subprocess, time
from datetime import datetime, timezone
from email.utils import formatdate
from pathlib import Path
from urllib.parse import urlencode
import xml.etree.ElementTree as ET

ROOT=Path.cwd().resolve()
OUT=ROOT/'qa/iflytek-street'
HOST='ise-api-sg.xf-yun.com'
ENDPOINT='/v2/ise'
CONTROLS={'诗':1,'十':2,'始':3,'是':4}
CAP=250
def b64(data): return base64.b64encode(data).decode('ascii')
def sha(data): return hashlib.sha256(data).hexdigest()
def inventory():
    source=(ROOT/'assets/panda-street-voice-v20261125.js').read_text(encoding='utf-8')
    base=json.loads(re.search(r'const clips=(\[\[.*?\]\]);',source,re.S)[1])
    batches=json.loads(source.split('/* street-audio-batches */')[1].split('/* end street-audio-batches */')[0])
    rows=[dict(hanzi=h,role=r,src='assets/panda-street-voice-v20261125/'+f) for h,r,f in base]
    originals=[]
    for batch in batches.values():
        rows.extend(batch['clips'])
        originals.extend(batch['originals'])
    seen={}
    for c in rows:
        path=(ROOT/c['src']).resolve()
        if not path.is_relative_to(ROOT/'assets') or path.suffix!='.mp3': raise ValueError('Unsafe clip path')
        raw=path.read_bytes(); digest=sha(raw)
        if c.get('sha256',digest)!=digest: raise ValueError('Clip checksum mismatch')
        row=dict(path=path.relative_to(ROOT).as_posix(),text=c['hanzi'],role=c['role'],sha256=digest)
        if row['path'] in seen and seen[row['path']]!=row: raise ValueError('Conflicting clip metadata')
        seen[row['path']]=row
    for o in originals:
        path=(ROOT/o['src']).resolve()
        if not path.is_relative_to(ROOT/'audio-source') or sha(path.read_bytes())!=o['sha256']:
            raise ValueError('Source archive integrity failure')
    return list(seen.values()), len(originals)
def url(key,secret):
    date=formatdate(usegmt=True)
    message=f'host: {HOST}\ndate: {date}\nGET {ENDPOINT} HTTP/1.1'
    sig=b64(hmac.new(secret.encode(),message.encode(),hashlib.sha256).digest())
    auth=b64(f'api_key="{key}", algorithm="hmac-sha256", headers="host date request-line", signature="{sig}"'.encode())
    return f'wss://{HOST}{ENDPOINT}?'+urlencode(dict(authorization=auth,date=date,host=HOST))
def pcm(row):
    raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',row['path'],'-ac','1','-ar','16000','-f','s16le','-'],stderr=subprocess.DEVNULL,timeout=30)
    if not 3200<=len(raw)<=960000: raise ValueError('Audio outside pilot duration bounds')
    return raw
def parse(raw):
    if len(raw)>2_000_000 or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper(): raise ValueError('Unsafe XML')
    doc=ET.fromstring(raw)
    nodes=[]
    allowed={'content','symbol','tone_score','phone_score','total_score','fluency_score','accuracy_score','integrity_score','is_rejected','except_info','dp_message','perr_msg','mono_tone','perr_level_msg','is_yun','rec_node_type','beg_pos','end_pos'}
    for n in doc.iter():
        fields={k:v for k,v in n.attrib.items() if k in allowed}
        if fields: nodes.append(dict(tag=n.tag,**fields))
    tone_scores=[float(n['tone_score']) for n in nodes if 'tone_score' in n and n['tag'] in ('read_syllable','read_word','read_sentence','sentence')]
    return dict(nodes=nodes,tone_score=tone_scores[0] if tone_scores and math.isfinite(tone_scores[0]) else None,
                rejected=any(n.get('is_rejected','').lower()=='true' for n in nodes))
def assess(row,prompt,category):
    import websocket
    app,key,secret=[os.environ.get(k,'').strip() for k in ('IFLYTEK_APP_ID','IFLYTEK_API_KEY','IFLYTEK_API_SECRET')]
    if not all((app,key,secret)): raise ValueError('Missing IFLYTEK secrets')
    audio=pcm(row)
    ws=websocket.create_connection(url(key,secret),timeout=15,enable_multithread=True)
    try:
        ws.send(json.dumps(dict(common=dict(app_id=app),business=dict(sub='ise',ent='cn_vip',category=category,cmd='ssb',text='\ufeff'+prompt,tte='utf-8',ttp_skip=True,aue='raw',auf='audio/L16;rate=16000',rstcd='utf8',rst='entirety',ise_unite='1',extra_ability='syll_phone_err_msg;multi_dimension',group='adult'),data=dict(status=0,data=''))))
        for i in range(0,len(audio),1280):
            ws.send(json.dumps(dict(business=dict(cmd='auw',aus=1 if i==0 else 2,aue='raw'),data=dict(status=1,data=b64(audio[i:i+1280])))))
            time.sleep(.04)
        ws.send(json.dumps(dict(business=dict(cmd='auw',aus=4,aue='raw'),data=dict(status=2,data=''))))
        deadline=time.monotonic()+45
        while time.monotonic()<deadline:
            result=json.loads(ws.recv())
            if result.get('code')!=0:
                code=result.get('code')
                raise RuntimeError('ISE error code '+str(code if isinstance(code,int) else 'unknown'))
            d=result.get('data') or {}
            if str(d.get('status'))=='2':
                return parse(base64.b64decode(d['data'],validate=True))
        raise TimeoutError('No final result')
    finally: ws.close()
def write(name,obj):
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
def native36():
    # Explicit research-only run; original owner-authorized recordings and licensed human syllables.
    request=json.loads((ROOT/'qa/iflytek-run-request.json').read_text(encoding='utf-8'))
    if request.get('suite')!='native36' or request.get('max_requests')!=36:
        raise ValueError('Native suite requires explicit 36-session authorization')
    src=(ROOT/'assets/hsk1-human-voice-v183.js').read_text(encoding='utf-8')
    clips=json.loads(re.search(r'const clips=(\{.*?\});',src,re.S)[1])
    words=json.loads(re.search(r'const words=(\{.*?\});',src,re.S)[1])
    chars=list('妈麻马骂')
    phrases=['我是学生','今天下雨','今天几月几号','今天天气怎么样','今天很冷','今天星期五','今天是星期五','他是老师','你是老师吗','冬天很冷']
    plan=[]
    for tone,char in enumerate(chars,1):
        path=ROOT/'assets/course-human'/('cmn-'+char+'.mp3')
        if not path.is_file(): raise ValueError('Missing licensed control')
        row=dict(path=str(path),sha256=sha(path.read_bytes()),text=char,source='course-human; see AUDIO-CREDITS.md')
        for pt,prompt in enumerate(chars,1):
            plan.append(dict(row=row,prompt=prompt,category='read_syllable',phase='tone_matrix',expected_tone=tone,prompt_tone=pt))
    # Decode unchanged MP3 bytes into a temporary directory, never upload the clips as artifacts.
    import tempfile
    with tempfile.TemporaryDirectory(prefix='panda-native36-') as tmp:
        for text in phrases:
            clip_id=str(words[text]).zfill(2)
            uri=clips[clip_id]
            prefix='data:audio/mpeg;base64,'
            if not uri.startswith(prefix): raise ValueError('Unexpected original audio encoding')
            raw=base64.b64decode(uri[len(prefix):],validate=True)
            path=Path(tmp)/(clip_id+'.mp3')
            path.write_bytes(raw)
            row=dict(path=str(path),sha256=sha(raw),text=text,source='owner-authorized 2026-11-07 v183 clip '+clip_id)
            plan.append(dict(row=row,prompt=text,category='read_sentence',phase='sentence'))
        plan.extend([dict(item,phase='repeat') for item in plan if item['phase']=='sentence'])
        if len(plan)!=36: raise ValueError('Unexpected native session count')
        # Validate all audio before spending a live request.
        for item in plan: pcm(item['row'])
        results=[]
        write('native36.json',results)
        for i,item in enumerate(plan,1):
            t=time.monotonic()
            row=item['row']
            result=assess(row,item['prompt'],item['category'])
            record=dict(index=i,phase=item['phase'],text=row['text'],sha256=row['sha256'],source=row['source'],prompt=item['prompt'],expected_tone=item.get('expected_tone'),prompt_tone=item.get('prompt_tone'),elapsed_seconds=round(time.monotonic()-t,3),**result)
            results.append(record)
            write('native36.json',results)
            print('Native assessment',i,'/ 36',flush=True)
        outcomes=[]
        for tone,char in enumerate(chars,1):
            group=[r for r in results if r['phase']=='tone_matrix' and r['expected_tone']==tone]
            match=next(r for r in group if r['prompt_tone']==tone)
            scores=[r['tone_score'] for r in group]
            ok=not match['rejected'] and all(v is not None for v in scores) and all(match['tone_score']>r['tone_score'] for r in group if r is not match)
            outcomes.append(dict(text=char,tone=tone,scores=scores,passed=ok))
        pairs=[]
        for text in phrases:
            a,b=[r for r in results if r['text']==text and r['phase'] in ('sentence','repeat')]
            pairs.append(dict(text=text,first_rejected=a['rejected'],repeat_rejected=b['rejected'],first_tone_score=a['tone_score'],repeat_tone_score=b['tone_score'],first_seconds=a['elapsed_seconds'],repeat_seconds=b['elapsed_seconds']))
        write('native36-summary.json',dict(requests=len(results),matrix=outcomes,matched_unique=sum(x['passed'] for x in outcomes),repeats=pairs,limitations=['ma1 speaker differs from other course-human recordings','prompt scores are not independent tone predictions','positive sentences not independently labeled per syllable','research only; no learner scoring']))
        print('Native matrix unique matches:',sum(x['passed'] for x in outcomes),'/ 4',flush=True)
        print('Native suite completed:',len(results),'sessions',flush=True)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--mode',choices=['inventory','controls','batch'],default='inventory')
    args=ap.parse_args()
    clips,originals=inventory()
    write('inventory.json',dict(clips=clips,original_sources=originals))
    print('Inventory:',len(clips),'clips;',originals,'preserved sources')
    if args.mode=='inventory': return
    if datetime.now(timezone.utc).date().isoformat()>='2027-03-01': raise ValueError('Pilot quota period expired')
    if not all(os.environ.get(k) for k in ('IFLYTEK_APP_ID','IFLYTEK_API_KEY','IFLYTEK_API_SECRET')): raise ValueError('Missing IFLYTEK secrets')
    request=json.loads((ROOT/'qa/iflytek-run-request.json').read_text(encoding='utf-8'))
    if args.mode=='controls' and request.get('suite')=='native36': return native36()
    controls={c['text']:c for c in clips if c['text'] in CONTROLS and c['path'].startswith('assets/panda-street-voice-v20261125/')}
    if set(controls)!=set(CONTROLS): raise ValueError('Missing control files')
    if 16+len(clips)>CAP: raise ValueError('Per-run request cap exceeded')
    results=[]
    for actual,row in controls.items():
        for prompt in CONTROLS:
            r=assess(row,prompt,'read_syllable')
            results.append(dict(path=row['path'],sha256=row['sha256'],expected_audio_tone=CONTROLS[actual],prompt=prompt,prompt_tone=CONTROLS[prompt],**r))
            write('controls.json',results)
    # Strict provisional gate: matched prompt must uniquely outrank all three alternatives.
    passed=True
    for tone in CONTROLS.values():
        group=[r for r in results if r['expected_audio_tone']==tone]
        match=next(r for r in group if r['prompt_tone']==tone)
        other=[r['tone_score'] for r in group if r['prompt_tone']!=tone]
        if match['rejected'] or match['tone_score'] is None or any(v is None for v in other) or not all(match['tone_score']>v for v in other):
            passed=False
    write('gate.json',dict(passed=passed,requests=16,criterion='matched tone score uniquely exceeds all three wrong prompts for every clip; research only'))
    print('Controls passed:',passed)
    if not passed: raise ValueError('Control gate did not pass; no batch requests')
    if args.mode!='batch': return
    batch=[]
    for row in clips:
        text=row['text']
        category='read_syllable' if len(text)==1 else 'read_sentence'
        r=assess(row,text,category)
        batch.append(dict(**row,**r))
        write('batch.json',batch)
    print('Batch completed:',len(batch))
if __name__=='__main__':
    try: main()
    except Exception as e:
        # Never include arbitrary exception text (it may contain a signed URL).
        print('Audit stopped:',type(e).__name__)
        if type(e).__name__=='WebSocketBadStatusException':
            print('Handshake HTTP status:',getattr(e,'status_code',None))
            body=getattr(e,'resp_body',b'') or b''
            if isinstance(body,bytes): body=body.decode('utf-8',errors='replace')
            # Only emit fixed classifications, never response body or credential data.
            for message,label in [('HMAC signature does not match','signature mismatch'),('HMAC signature cannot be verified','signature verification failed'),('Your IP address is not allowed','IP restriction'),('Unauthorized','unauthorized')]:
                if message.lower() in body.lower():
                    print('Handshake diagnostic:',label)
                    break
            else: print('Handshake diagnostic: unclassified response')
        if isinstance(e,RuntimeError) and re.fullmatch(r'ISE error code (?:-?\d+|unknown)',str(e)): print(str(e))
        raise SystemExit(1) from None
