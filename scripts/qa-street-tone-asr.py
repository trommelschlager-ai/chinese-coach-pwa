"""Local unprompted ASR audit. Text agreement is not a tone or alignment score."""
import json,re,subprocess,unicodedata,time
from pathlib import Path
import numpy as np
import sherpa_onnx
from vosk import Model, KaldiRecognizer, SetLogLevel

rate=16000
def norm(text):
    return ''.join(c for c in unicodedata.normalize('NFC',str(text)) if not c.isspace() and not unicodedata.category(c).startswith('P'))
def decode(data):
    args=['ffmpeg','-v','error','-i','pipe:0' if isinstance(data,bytes) else str(data),'-ac','1','-ar',str(rate),'-f','f32le','pipe:1']
    raw=subprocess.check_output(args,input=data if isinstance(data,bytes) else None)
    return np.frombuffer(raw,dtype='<f4').copy()
source=subprocess.check_output(['git','show','1bf72dc405276347c341b6f3b7e5a65d305de51e:street-hsk2-lesson1-preview/index.html'],text=True)
import base64
matches=re.findall(r'"我有点忙"\s*:\s*"data:audio/mpeg;base64,([A-Za-z0-9+/=]+)"',source)
assert len(matches)==1
registry=Path('assets/panda-ai-call-hint-audio-v1.mjs').read_text()
clips={norm(m[0]):m[1] for m in re.findall(r'"zh"\s*:\s*"([^"]+)"\s*,\s*"src"\s*:\s*"([^"]+)"',registry)}
texts=['我有点忙','我今天很好','我每天早上六点半起床','我今天早上先吃早饭再去上班']
audio={texts[0]:decode(base64.b64decode(matches[0]))}
for text in texts[1:]: audio[text]=decode(clips[text])
d=Path('.audit-models/sherpa')
sherpa=sherpa_onnx.OnlineRecognizer.from_transducer(tokens=str(d/'tokens.txt'),encoder=str(d/'encoder.onnx'),decoder=str(d/'decoder.onnx'),joiner=str(d/'joiner.onnx'),num_threads=1,sample_rate=rate,feature_dim=80,decoding_method='greedy_search',provider='cpu')
SetLogLevel(-1)
vosk=Model('.audit-models/vosk-model-small-cn-0.22')
def decode_sherpa(pcm):
    s=sherpa.create_stream()
    s.accept_waveform(rate,pcm)
    s.accept_waveform(rate,np.zeros(int(rate*.6),dtype=np.float32))
    s.input_finished()
    while sherpa.is_ready(s): sherpa.decode_stream(s)
    return str(sherpa.get_result(s))
def decode_vosk(pcm):
    rec=KaldiRecognizer(vosk,rate)
    raw=(np.clip(pcm,-1,1)*32767).astype('<i2').tobytes()
    parts=[]
    for i in range(0,len(raw),8000):
        if rec.AcceptWaveform(raw[i:i+8000]):parts.append(json.loads(rec.Result()).get('text',''))
    parts.append(json.loads(rec.FinalResult()).get('text',''))
    return ''.join(parts)
rows=[]
for i,text in enumerate(texts):
    pcm=audio[text];peak=float(np.max(np.abs(pcm)))
    variants={'original':pcm,'quiet':pcm*.015/max(peak,1e-8),'truncated':pcm[:int(len(pcm)*.55)],'repeated':np.concatenate([pcm,np.zeros(rate//4,dtype=np.float32),pcm]),'wrong_phrase':audio[texts[(i+1)%len(texts)]],'silence':np.zeros(rate,dtype=np.float32)}
    for variant,signal in variants.items():
        out={}
        for name,fn in [('sherpa',decode_sherpa),('vosk',decode_vosk)]:
            start=time.monotonic()
            try:
                raw=fn(signal)
                out[name]={'text':norm(raw),'match':norm(raw)==text,'ms':round((time.monotonic()-start)*1000)}
            except Exception as e: out[name]={'error':str(e),'match':False}
        rows.append({'expected':text,'variant':variant,'seconds':len(signal)/rate,'expected_complete':variant in ('original','quiet'),'engines':out,'dual_match':all(x['match'] for x in out.values()),'grade':None})
summary={}
for key in ('sherpa','vosk','dual'):
    match=lambda r:r['dual_match'] if key=='dual' else r['engines'][key]['match']
    summary[key]={v:{'matched':sum(match(r) for r in rows if r['variant']==v),'total':sum(r['variant']==v for r in rows)} for v in variants}
report={'scope':'native CPU runtimes, same 4 speech recordings, 24 variants; exact text match only, no tone scores, no browser latency claims; altered clips not independently transcribed','summary':summary,'rows':rows}
folder=Path('qa/street-tone-asr');folder.mkdir(parents=True,exist_ok=True)
(folder/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False,indent=2))
assert not any('error' in e for r in rows for e in r['engines'].values()),'Decoder error; inspect report'

# Paired extension: same proposed gain policy already used by Panda Tone audio prep.
# No target-conditioned recognition, no retry that chooses a matching transcript.
# These fixtures share sources; this is not a held-out learner benchmark.
def bounded_gain(pcm):
    peak=float(np.max(np.abs(pcm))) if len(pcm) else 0
    gain=min(16,.12/peak) if .001<=peak<.12 else 1.0
    return (pcm*gain).astype(np.float32),gain

extra_audio={texts[0]:audio[texts[0]]}
for phrase,clip in clips.items():
    if len(extra_audio)>=24: break
    if phrase in extra_audio: continue
    samples=audio.get(phrase)
    if samples is None: samples=decode(clip)
    if .25<=len(samples)/rate<=8: extra_audio[phrase]=samples
assert len(extra_audio)==24, 'Expected 24 unique usable recorded phrases'

paired=[]
extra_texts=list(extra_audio)
for i,(phrase,pcm) in enumerate(extra_audio.items()):
    peak=max(float(np.max(np.abs(pcm))),1e-8)
    quiet=(pcm*.015/peak).astype(np.float32)
    rng=np.random.default_rng(20261206+i)
    noise=(rng.uniform(-1,1,len(pcm))*.0015).astype(np.float32)
    variants={
        'original':pcm,
        'quiet':quiet,
        'quiet_noise':quiet+noise,
        'truncated':pcm[:int(len(pcm)*.55)],
        'quiet_truncated':quiet[:int(len(quiet)*.55)],
        'repeated':np.concatenate([pcm,np.zeros(rate//4,dtype=np.float32),pcm]),
        'wrong_phrase':extra_audio[extra_texts[(i+1)%len(extra_texts)]],
        'silence':np.zeros(rate,dtype=np.float32),
        'noise_only':noise
    }
    for variant,signal in variants.items():
        adjusted,gain=bounded_gain(signal)
        results={}
        for name,fn,samples in [
            ('sherpa_raw',decode_sherpa,signal),
            ('sherpa_gain',decode_sherpa,adjusted),
            ('vosk_raw',decode_vosk,signal)
        ]:
            start=time.monotonic()
            try:
                recognized=norm(fn(samples))
                results[name]={'text':recognized,'match':recognized==phrase,'ms':round((time.monotonic()-start)*1000)}
            except Exception as e:
                results[name]={'error':str(e),'match':False}
        results['dual_raw']={'match':results['sherpa_raw']['match'] and results['vosk_raw']['match']}
        results['dual_gain']={'match':results['sherpa_gain']['match'] and results['vosk_raw']['match']}
        paired.append({'expected':phrase,'variant':variant,'expected_complete':variant in ('original','quiet','quiet_noise'),'seconds':len(signal)/rate,'gain':gain,'results':results,'grade':None})
expanded={}
for method in ('sherpa_raw','sherpa_gain','vosk_raw','dual_raw','dual_gain'):
    expanded[method]={}
    for v in variants:
        cases=[r for r in paired if r['variant']==v]
        expanded[method][v]={'matched':sum(r['results'][method]['match'] for r in cases),'total':len(cases),'expected_complete':cases[0]['expected_complete']}
extended_report={'scope':'24 unique source phrases; native CPU only; paired gain ablation; constructed negative controls are not independently transcribed; exact transcript match is not a tone score','gain_policy':'peak in [.001,.12): min(16,.12/peak), otherwise unchanged','summary':expanded,'rows':paired}
(folder/'gain-comparison.json').write_text(json.dumps(extended_report,ensure_ascii=False,indent=2))
print(json.dumps({'gain_comparison':expanded,'total_variants':len(paired)},ensure_ascii=False,indent=2))
assert not any('error' in e for r in paired for e in r['results'].values()),'Decoder error in gain comparison; inspect report'

