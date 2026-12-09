"""Paired offline research replay, no ISE calls, no production grading."""
import base64,csv,hashlib,json,math,os,runpy,subprocess
from pathlib import Path
import numpy as np
import parselmouth,pronunciada
from imageio_ffmpeg import get_ffmpeg_exe

audit=Path(os.environ['AUDIT_ROOT']).resolve()
native=Path(os.environ['NATIVE_CORPUS']).resolve()/'audio'
v7=Path(os.environ['V7_ROOT']).resolve()
v71=Path(os.environ['V71_ROOT']).resolve()
out=audit/'qa/iflytek-paired-replay';out.mkdir(parents=True,exist_ok=True)
cases=[]
def add(path,syll,tone,speaker,char,source):
    cases.append(dict(path=path,syll=syll,tone=tone,speaker=speaker,char=char,source=source,id=path.name))
for i,char in enumerate('诗十始是',1):add(audit/'assets/panda-street-voice-v20261125'/f'{i+14}.mp3','shi',i,'street',char,'street')
for i,char in enumerate('妈麻马骂',1):add(native/f'ma{i}_FV1.mp3','ma',i,'FV1',char,'native')
for sp in ('FV1','MV1'):
    for i,char in enumerate('十始是',2):add(native/f'shi{i}_{sp}.mp3','shi',i,sp,char,'native')
assert len(cases)==14
# Four exact clips from the completed ISE native36 run, independent of the reference bank.
ise_hashes={"妈":"6a3194446f891fceb224d2a2497c284203566a2859cc7e0ac2fe4060be69ec3f","麻":"6d4b7c152e7ec45401671720b5a5c3108d86bd236ba6b2620f9030844837ad6a","马":"4cdae1bfc1b997396fd0d4944a1298268c95bb10f5bc9519b93e343e9d0d3961","骂":"24d86eca4f0d42b776c3b786dbb2ce65ef3f0238018099deb895197afc86f892"}
for i,char in enumerate('妈麻马骂',1):
    path=audit/'assets/course-human'/('cmn-'+char+'.mp3')
    assert hashlib.sha256(path.read_bytes()).hexdigest()==ise_hashes[char], 'ISE source hash mismatch'
    add(path,'ma',i,'course-human',''+char,'ise_native36')
assert len(cases)==18
scorer=pronunciada.Scorer('zh')
decoded={}
for c in cases:
    c['sha256']=hashlib.sha256(c['path'].read_bytes()).hexdigest()
    raw=subprocess.check_output([get_ffmpeg_exe(),'-nostdin','-v','error','-i',str(c['path']),'-ac','1','-ar','24000','-f','f32le','-'],timeout=30)
    x=np.frombuffer(raw,dtype='<f4').copy()
    p=parselmouth.Sound(x.astype(float),sampling_frequency=24000).to_pitch_ac(time_step=.01,pitch_floor=60,pitch_ceiling=650)
    pitch=[dict(time=float(t),semitone=float(12*np.log2(f))) for t,f in zip(p.xs(),p.selected_array['frequency']) if f>0]
    decoded[c['id']]=(raw,x,pitch)
def prep(c,prompt):
    raw,x,pitch=decoded[c['id']]
    q=dict(id=c['id']+':'+prompt,pcm=base64.b64encode(raw).decode(),tokens=[prompt],praat=pitch)
    try:
        d=scorer.score((x,24000),prompt).to_dict()
        s=[s for w in d['words'] for s in w['syllables']]
        if len(s)==1 and s[0]['text']==prompt and 0<=s[0]['start']<s[0]['end']<=len(x)/24000:
            q.update(intervals=[dict(token=prompt,start=s[0]['start'],end=s[0]['end'])],prosody=s)
    except Exception as e:
        q['alignment_error']=type(e).__name__
    return q
# Refit exactly the frozen development-only V7.1 implementation and data;
# the 14 new controls are never passed to the fit or threshold selection.
os.chdir(v71)
model_ctx=runpy.run_path(str(v71/'scripts/fit-street-v71.py'))
os.chdir(audit)
model=model_ctx['m']; rules=model_ctx['rules']; vector=model_ctx['vector']; eligible=model_ctx['eligible']
# Read-only probe of frozen V6, independent of hybrid decision thresholds.
probe = r"""
import {createInterface} from 'node:readline';
import {analyzeAlignedPrompt} from '../assets/panda-tone-validator-v6.mjs';
for await (const line of createInterface({input:process.stdin})) {
 const q=JSON.parse(line);
 if(!q.intervals){console.log(JSON.stringify({reason:'missing_alignment'}));continue;}
 const raw=Buffer.from(q.pcm,'base64');
 const x=Float32Array.from({length:raw.length/4},(_,i)=>raw.readFloatLE(i*4));
 const a=analyzeAlignedPrompt({sampleRate:24000,getChannelData:()=>x},q.tokens,q.intervals);
 const s=a.syllables[0];
 if(!s){console.log(JSON.stringify({reason:a.status}));continue;}
 const points=a.points.filter(p=>p.t>=s.start&&p.t<s.end);
 const span=points.length?points.at(-1).t-points[0].t:0;
 const bins=[0,0,0,0,0];
 if(span>0)for(const p of points)bins[Math.min(4,Math.floor(5*(p.t-points[0].t)/span))]++;
 const reason=points.length<8?'few_points':span<.05||span<(s.end-s.start)*.35?'short_span':!bins[0]||!bins[4]||bins.filter(Boolean).length<4?'sparse_bins':s.contour?'ok':'other';
 // Single-syllable research control only: compare full recording and voiced envelope.
 const candidates={};
 for(const [name,start,end] of [['full',0,x.length/24000],['voiced',Math.max(0,Math.min(...a.points.map(p=>p.t),...q.praat.map(p=>p.time))-.015),Math.min(x.length/24000,Math.max(...a.points.map(p=>p.t),...q.praat.map(p=>p.time))+.015)]]){
   if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start){candidates[name]=null;continue;}
   const b=analyzeAlignedPrompt({sampleRate:24000,getChannelData:()=>x},q.tokens,[{token:q.tokens[0],start,end}]);
   candidates[name]={start,end,contour:b.syllables[0]?.contour??null,points:b.points.filter(p=>p.t>=start&&p.t<end).length};
 }
 const pp=q.praat.filter(p=>p.time>=s.start&&p.time<s.end);
 console.log(JSON.stringify({candidate_full:candidates,reason,points:points.length,span,bins,duration:s.end-s.start,praat_points:pp.length,praat_span:pp.length?pp.at(-1).time-pp[0].time:0,start:s.start,end:s.end,audio_duration:x.length/24000,full_v6_points:a.points.length,full_praat_points:q.praat.length,v6_before:a.points.filter(p=>p.t<s.start).length,v6_after:a.points.filter(p=>p.t>=s.end).length,praat_before:q.praat.filter(p=>p.time<s.start).length,praat_after:q.praat.filter(p=>p.time>=s.end).length,full_praat_span:q.praat.length?q.praat.at(-1).time-q.praat[0].time:0}));
}
"""
probe_path=v7/'scripts/contour-probe.mjs'
assert not probe_path.exists()
probe_path.write_text(probe)
try:
    inputs=[prep(c,c['char']) for c in cases]
    result=subprocess.run(['node','--experimental-strip-types',str(probe_path)],input=''.join(json.dumps(q)+chr(10) for q in inputs),text=True,capture_output=True,check=False,timeout=120,cwd=v7)
    if result.returncode:
        print('Contour probe failed; stderr suppressed to avoid logging PCM payloads',flush=True)
        raise RuntimeError(f'Contour probe exited {result.returncode}')
    measures=[json.loads(line) for line in result.stdout.splitlines()]
    assert len(measures)==len(cases)
    report=[dict(file=c['id'],sha256=c['sha256'],**m) for c,m in zip(cases,measures)]
    (out/'contour-probe.json').write_text(json.dumps(report,indent=2))
    print('CONTOUR_PROBE '+json.dumps(report))
finally:
    probe_path.unlink()
nodes=[subprocess.Popen(['node','--experimental-strip-types','scripts/measure-street-v7.mjs'],cwd=p,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) for p in (v7,v71)]
def send(node,q):
    node.stdin.write(json.dumps(q)+'\n');node.stdin.flush()
    line=node.stdout.readline()
    if not line:raise RuntimeError('Measurement subprocess exited')
    return json.loads(line)
def measure(node,q):
    a=send(node,q)
    return a['rows'][0] if not a.get('error') and len(a.get('rows',[]))==1 else {}
rows=[]
try:
    for ref in cases:
        if ref['source']!='native':continue
        q=prep(ref,ref['char']);q['retain']=True
        for n in nodes:send(n,q)
    for c in cases:
        candidates=[r for r in cases if r['source']=='native' and r['syll']==c['syll'] and r['id']!=c['id']]
        for ref in candidates:
            q=prep(c,ref['char']);q['ref']=ref['id']+':'+ref['char']
            a,b=[measure(n,q) for n in nodes]
            aligned=bool(q.get('intervals'))
            expected_ok=b.get('expected')==ref['tone'] and a.get('expected')==ref['tone']
            d=a.get('distance')
            # This is the V6 acoustic-distance rule used in the published
            # V7 benchmark, not V6's independent-ASR-verified grade.
            v6='uncertain' if d is None or not aligned else 'accept' if d<=1.5 else 'reject' if d>=3.5 else 'uncertain'
            v7_dec=a.get('decision','uncertain') if aligned and expected_ok else 'uncertain'
            score=None;decision='uncertain'
            if aligned and expected_ok and eligible(b) and rules.get(b['expected']) and b.get('distance') is not None:
                score=float(model.predict_proba(np.array([vector(b)]))[0,1])
                rule=rules[b['expected']]
                decision='reject' if score<=rule['lo'] else 'accept' if score>=rule['hi'] else 'uncertain'
            rows.append(dict(file=c['id'],sha256=c['sha256'],source=c['source'],intended=c['tone'],
                reference=ref['id'],reference_sha256=ref['sha256'],prompt=ref['char'],prompt_tone=ref['tone'],
                same_intended_tone=c['tone']==ref['tone'],native_label=(int(c['tone']==ref['tone']) if c['source'] in ('native','ise_native36') else None),
                alignment=aligned,expected_consistent=expected_ok,v6_distance=d,v6_proxy=v6,v7=v7_dec,v71=decision,v71_score=score,
                v7_features=a,v71_features=b))
finally:
    for n in nodes:
        n.stdin.close();n.wait(timeout=30)
manifest=[{k:v for k,v in c.items() if k!='path'} for c in cases]
def stats(group,key):
    judged=[r for r in group if r[key]!='uncertain']
    known=[r for r in judged if r['native_label'] is not None]
    return dict(pairs=len(group),graded=len(judged),native_labeled_graded=len(known),
                native_false_accept=sum(r['native_label']==0 and r[key]=='accept' for r in known),
                native_false_reject=sum(r['native_label']==1 and r[key]=='reject' for r in known))
summary=dict(clips=len(cases),pairs=len(rows),native_pairs=sum(r['native_label'] is not None for r in rows),
    versions={k:stats(rows,k) for k in ('v6_proxy','v7','v71')},
    by_clip=[dict(file=c['id'],source=c['source'],intended=c['tone'],same_tone_reference_available=any(r['file']==c['id'] and r['same_intended_tone'] for r in rows),
      comparisons=[{k:r[k] for k in ('reference','prompt_tone','v6_distance','v6_proxy','v7','v71','v71_score')} for r in rows if r['file']==c['id']]) for c in cases],
    limits=['No independent ASR or reviewed boundaries; V6 proxy only','Native labels from corpus; Street labels intended only','No native shi1; no independent same-tone ma references','Repeated pairs are dependent; no general accuracy claim','V7.1 trained only on frozen previous dev rows; research only'])
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
(out/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2,allow_nan=False))
# Separate missing evidence from decision thresholds; do not change grades.
from collections import Counter
diagnostics={}
for key,feature in [('v7','v7_features'),('v71','v71_features')]:
    counts=Counter()
    for r in rows:
        a=r[feature]
        if not r['alignment']: counts['missing_alignment']+=1
        if not r['expected_consistent']: counts['expected_mismatch_or_missing']+=1
        if a.get('distance') is None: counts['missing_distance']+=1
        if a.get('mirror') is None: counts['missing_praat_class']+=1
        if a.get('pronProb') is None: counts['missing_pronunciation_probability']+=1
        if key=='v71' and not rules.get(a.get('expected')): counts['missing_adaptive_rule']+=1
        if r[key]=='uncertain': counts['uncertain']+=1
    diagnostics[key]=dict(counts)
diagnostic_report=dict(pairs=len(rows),counts_overlap=True,versions=diagnostics)
(out/'diagnostics.json').write_text(json.dumps(diagnostic_report,indent=2))
print('DIAGNOSTIC_SUMMARY '+json.dumps(diagnostic_report))
# Compare only the identical audio/prompt pairs from ISE native36.
# Independent corpus recordings are used as acoustic references, not the query itself.
ise_rows=[r for r in rows if r['source']=='ise_native36']
assert len(ise_rows)==16
for r in ise_rows:
    r['ise_score']=100 if r['same_intended_tone'] else 0
    r['ise_decision']='accept' if r['ise_score']==100 else 'reject'
def common_stats(group,key):
    yes=[r for r in group if r[key]=='accept']
    no=[r for r in group if r[key]=='reject']
    return dict(pairs=len(group),accepted=len(yes),rejected=len(no),
                uncertain=len(group)-len(yes)-len(no),
                true_accept=sum(r['native_label']==1 for r in yes),
                false_accept=sum(r['native_label']==0 for r in yes),
                true_reject=sum(r['native_label']==0 for r in no),
                false_reject=sum(r['native_label']==1 for r in no))
ise_report=dict(clips=4,pairs=16,expected_positive=4,expected_negative=12,
                source_run=48195742784,source_artifact=16233358013,hashes=ise_hashes,
                metrics={k:common_stats(ise_rows,k) for k in ('ise_decision','v6_proxy','v7','v71')},
                rows=[{k:r[k] for k in ('file','sha256','prompt','prompt_tone','reference','reference_sha256','native_label','ise_score','ise_decision','alignment','v6_distance','v6_proxy','v7','v71')} for r in ise_rows],
                limitations=['four fixed clips, dependent comparisons; corpus labels, not new human review','ISE scores transcribed from verified native36 artifact; no live requests','V6 proxy is not a full independent ASR-verified grade','Different reference recordings used by local engines; first query tone uses a different speaker','No independently recorded learner errors; no general accuracy claim'])
(out/'ise-native36-paired.json').write_text(json.dumps(ise_report,ensure_ascii=False,indent=2))
print('ISE_NATIVE36_PAIRED '+json.dumps(ise_report,ensure_ascii=False),flush=True)
(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2,allow_nan=False))
print('PAIRED_SUMMARY '+json.dumps(summary,ensure_ascii=False,allow_nan=False))
