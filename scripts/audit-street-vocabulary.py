"""Conservative Panda Street lexicon index. Run from the repository root.
--flat supports an equivalent snapshot with __ separators."""
import argparse, ast, json, re, unicodedata
from collections import defaultdict
from pathlib import Path

def normalize(term):
    text=''.join(c for c in unicodedata.normalize('NFKC',term).casefold() if not c.isspace())
    while text and unicodedata.category(text[0]).startswith('P'): text=text[1:]
    while text and unicodedata.category(text[-1]).startswith('P'): text=text[:-1]
    return text

def gloss(text):
    return ' '.join(unicodedata.normalize('NFKC',text).casefold().split()).strip('. ')

def parse(text, marker):
    m=re.search(marker,text)
    if not m: raise ValueError('Missing explicit source marker '+marker)
    tail=text[m.end():].lstrip()
    try: return json.JSONDecoder().raw_decode(tail)[0]
    except json.JSONDecodeError:
        if not tail.startswith('['): raise
        depth=0; quote=''; escaped=False
        for i,char in enumerate(tail):
            if escaped:
                escaped=False
            elif quote:
                if char==chr(92):escaped=True
                elif char==quote:quote=''
            elif char in (chr(34),chr(39)):
                quote=char
            elif char=='[':depth+=1
            elif char==']':
                depth-=1
                if not depth:return ast.literal_eval(tail[:i+1])
        raise ValueError('Unclosed vocabulary array')

def extract(root, flat):
    def read(path): return (root/(path.replace('/','__') if flat else path)).read_text(encoding='utf8')
    out={}
    def add(level,n,source,groups):
        records={}
        for category,entries in groups.items():
            for x in entries:
                if isinstance(x,str): entry=(x,'','')
                elif isinstance(x,(list,tuple)) and len(x)>=3 and all(isinstance(v,str) for v in x[:3]): entry=tuple(x[:3])
                else: raise ValueError(f'{source}: unexpected entry {x!r}')
                term,py,ru=entry; key=normalize(term)
                if not key or not re.search(r'[\u3400-\u9fff]',key):raise ValueError(f'{source}: invalid term {term}')
                records[(key,category,gloss(ru))]={'key':key,'category':category,'zh':term,'pinyin':py,'gloss':ru}
        if not records: raise ValueError('No vocabulary in '+source)
        out[f'HSK{level}-{n:02}']={'source':source,'entries':list(records.values())}
    p1='assets/panda-street-hsk1-approved-v588.js'; core=parse(read(p1),r'\bconst DATA=')
    pextra='assets/panda-street-extra-lessons-v1.js'; extra=parse(read(pextra),r'globalThis.PandaStreetExtraLessons\s*=')
    for n in range(1,8):
        if n in (1,2): add(1,n,p1,{'core':core[str(n)]['words']})
        elif n==3:
            p='assets/panda-street-lesson3.js'
            add(1,n,p,{'core':parse(read(p),r'\bwords\s*:')})
        else:add(1,n,pextra,{'core':extra[str(n)]['words']})
    for n in range(1,11):
        p=f'street-hsk2-lesson{n}-preview/index.html'
        if n==1:groups={'core':parse(read(p),r'\bconst lesson=1,topic=')['words']}
        elif n==2:
            p='assets/street-hsk2-content/lesson-2.js'
            o=parse(read(p),r'root.PandaStreetLessons\[2\]=')
            groups={'core':o['words']}
        elif n==3:
            o=parse(read(p),r'root.PandaStreetGrammarLesson3=')
            groups={'core':[w for page in o['pages'] for w in page['words']],'extra':o['extra'],'review':o['reviewParticles']}
        elif 4<=n<=7:
            content=read(p); words=parse(content,r'\bconst W=')
            groups={'core':words}
            if n==7:
                g=parse(content,r'\bconst VOCAB_GROUPS=')
                indices=[i for a in g for i in a]
                if sorted(indices)!=list(range(len(words))):raise ValueError('HSK2-07: invalid vocabulary groups')
                groups={label:[words[i] for i in idx] for label,idx in zip(('new','review','extra'),g)}
        else:
            o=parse(read(p),r'\bconst D8=')
            groups={name:o[name] for name in ('new','review','extra')}
        add(2,n,p,groups)
    return out

def candidates(data):
    seen=defaultdict(list)
    rows=[]
    for lesson,group in data.items():
        for entry in group['entries']:
            past=seen[entry['key']]
            if entry['category'] in ('new','core') and past:
                matching=[p for p,e in past if gloss(entry['gloss']) and gloss(entry['gloss'])==gloss(e['gloss'])]
                rows.append({'lesson':lesson,'zh':entry['zh'],'category':entry['category'],'earlier':past[0][0],
                             'gloss':entry['gloss'],'earlier_gloss':past[0][1]['gloss'],
                             'triage':'same-gloss' if matching else 'verify-meaning','same_gloss_lessons':matching})
        for entry in group['entries']:seen[entry['key']].append((lesson,entry))
    return rows

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--root',type=Path,default=Path('.'))
    p.add_argument('--flat',action='store_true')
    p.add_argument('--index',type=Path)
    args=p.parse_args()
    data=extract(args.root,args.flat)
    rows=candidates(data)
    if args.index:args.index.write_text(json.dumps({'lessons':data,'review_candidates':rows},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(json.dumps({'lesson_count':len(data),'entry_count':sum(len(x['entries']) for x in data.values()),
          'candidate_count':len(rows),'explicit_new_candidates':sum(x['category']=='new' for x in rows),
          'same_gloss_candidates':sum(x['triage']=='same-gloss' for x in rows),
          'candidates':rows},ensure_ascii=False,indent=2))
