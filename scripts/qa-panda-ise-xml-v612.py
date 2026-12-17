"""Offline iFLYTEK ISE XML evidence adapter. Research only, no network or credentials."""
import re, unittest, xml.etree.ElementTree as ET
from dataclasses import dataclass
MAX_BYTES=2_000_000
@dataclass(frozen=True)
class Target:
    han: str
    surface: int|None
    reviewed: bool=False

def decode(xml, targets):
    unknown=lambda reason:[dict(index=i,han=t.han,prediction="uncertain",reason=reason) for i,t in enumerate(targets)]
    if not targets or any(not isinstance(t,Target) or not re.fullmatch(r"[\u3400-\u9fff]",t.han) for t in targets):
        raise ValueError("Need one expected Han character per target")
    if not isinstance(xml,(str,bytes)):return unknown("invalid-xml")
    raw=xml.encode("utf-8") if isinstance(xml,str) else xml
    if len(raw)>MAX_BYTES or re.search(rb"<!\s*(DOCTYPE|ENTITY)",raw,re.I) or b"\x00" in raw:return unknown("unsafe-xml")
    try: root=ET.fromstring(raw)
    except (ET.ParseError,ValueError):return unknown("invalid-xml")
    # Provider's detailed result, not transcript or overall score.
    papers=root.findall(".//rec_paper")
    if len(papers)!=1:return unknown("paper-unavailable")
    results=[n for n in papers[0] if n.tag in ("read_sentence","read_word","read_syllable")]
    if len(results)!=1:return unknown("result-unavailable")
    result=results[0]
    if result.get("is_rejected")!="false" or result.get("except_info")!="0":
        return unknown("provider-rejected-or-unverified")
    nodes=[]
    for word in result.findall("./sentence/word"):
        for syll in word.findall("./syll"):
            kind=syll.get("rec_node_type")
            if kind=="sil" and syll.get("content")=="sil":continue
            if kind=="fil" and syll.get("content")=="fil":return unknown("extra-speech")
            if kind!="paper":return unknown("unsupported-syllable")
            nodes.append(syll)
    if len(nodes)!=len(targets) or any(s.get("content")!=t.han for s,t in zip(nodes,targets)):
        return unknown("prompt-mismatch")
    out=[]
    prev=0
    for i,(s,t) in enumerate(zip(nodes,targets)):
        pred="uncertain";reason="unreviewed-target"
        try:
            start,end=int(s.get("beg_pos","")),int(s.get("end_pos",""))
            valid=start>=prev and end>start
        except ValueError: valid=False
        if not valid:return unknown("invalid-boundaries")
        prev=end
        if t.reviewed and t.surface in (1,2,3,4):
            phones=s.findall("./phone")
            vowels=[p for p in phones if p.get("is_yun")=="1"]
            reason="missing-or-ambiguous-vowel"
            if s.get("dp_message")!="0" or any(p.get("dp_message")!="0" for p in phones):
                reason="insertion-omission-or-replacement"
            elif len(vowels)==1:
                p=vowels[0]
                if p.get("mono_tone")!=f"TONE{t.surface}":reason="provider-target-mismatch"
                elif p.get("perr_level_msg")!="1":reason="low-or-unknown-confidence"
                elif p.get("perr_msg") in ("2","3"):pred="incorrect";reason="provider-tone-error"
                elif p.get("perr_msg") in ("0","1"):pred="correct";reason="provider-no-tone-error"
                else:reason="unknown-error-code"
        out.append(dict(index=i,han=t.han,prediction=pred,reason=reason))
    return out

# Synthetic fixtures, not provider measurements or teaching accuracy.
def fixture(syllables, rejected="false", exception="0"):
    return '<xml_result><read_sentence><rec_paper><read_sentence is_rejected="'+rejected+'" except_info="'+exception+'"><sentence>'+syllables+'</sentence></read_sentence></rec_paper></read_sentence></xml_result>'
def syl(h="你",tone="2",err="0",confidence="1",dp="0",begin="0",end="10"):
    return f'<word><syll content="{h}" rec_node_type="paper" dp_message="{dp}" beg_pos="{begin}" end_pos="{end}"><phone is_yun="1" dp_message="0" mono_tone="TONE{tone}" perr_msg="{err}" perr_level_msg="{confidence}"/></syll></word>'
class Tests(unittest.TestCase):
    def setUp(self):self.t=[Target("你",2,True)]
    def pred(self,xml,t=None):return decode(xml,self.t if t is None else t)[0]["prediction"]
    def test_correct(self):self.assertEqual(self.pred(fixture(syl())),"correct")
    def test_tone_error(self):self.assertEqual(self.pred(fixture(syl(err="2"))),"incorrect")
    def test_both_error(self):self.assertEqual(self.pred(fixture(syl(err="3"))),"incorrect")
    def test_vowel_only(self):self.assertEqual(self.pred(fixture(syl(err="1"))),"correct")
    def test_omission(self):self.assertEqual(self.pred(fixture(syl(dp="16"))),"uncertain")
    def test_confidence(self):self.assertEqual(self.pred(fixture(syl(confidence="2"))),"uncertain")
    def test_sandhi_disagreement(self):self.assertEqual(self.pred(fixture(syl(tone="3"))),"uncertain")
    def test_unreviewed(self):self.assertEqual(self.pred(fixture(syl()),[Target("你",2)]),"uncertain")
    def test_neutral(self):self.assertEqual(self.pred(fixture(syl(tone="0")),[Target("你",0,True)]),"uncertain")
    def test_wrong_prompt(self):self.assertEqual(self.pred(fixture(syl(h="好"))),"uncertain")
    def test_rejected(self):self.assertEqual(self.pred(fixture(syl(),rejected="true")),"uncertain")
    def test_exception(self):self.assertEqual(self.pred(fixture(syl(),exception="1")),"uncertain")
    def test_invalid_xml(self):self.assertEqual(self.pred("<x>"),"uncertain")
    def test_entities(self):self.assertEqual(self.pred('<!DOCTYPE x [<!ENTITY x "a">]><x>&x;</x>'),"uncertain")
    def test_nonmonotonic(self):self.assertEqual(self.pred(fixture(syl()+syl(h="好")), [Target("你",2,True),Target("好",3,True)]),"uncertain")
    def test_second_syllable(self):
        result=decode(fixture(syl()+syl(h="好",tone="3",err="2",begin="10",end="20")),[Target("你",2,True),Target("好",3,True)])
        self.assertEqual([x["prediction"] for x in result],["correct","incorrect"])
    def test_unknown_error(self):self.assertEqual(self.pred(fixture(syl(err="16"))),"uncertain")
if __name__=="__main__":unittest.main()
