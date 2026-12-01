import json
from pathlib import Path
import subprocess

out = Path(__file__).parent
groups = {
'hobby': ('听音乐 唱歌 跳舞 看书 看电影 跑步 游泳 打篮球 做饭 学中文 骑自行车 喝茶 去公园 逛商店 写汉字 和朋友聊天 给妈妈打电话 买东西 看中文书 打乒乓球', ['{}','我喜欢{}。','我平时爱{}呀。','周末我最喜欢{}。','我喜欢先{}，然后休息。','我以前不喜欢{}，现在喜欢了。']),
'yesterday': ('看了电影 看了书 上班了 学了中文 去了超市 吃了饭 做了饭 休息了 睡觉了 买了水果 去了学校 见了朋友 喝了茶 打了电话 听了音乐 写了汉字 买了衣服 打了球 坐了地铁 看了医生', ['{}','我昨天{}。','昨天我{}呀。','我上午{}。','我昨天{}，然后就回家了。','昨天没去上班，我{}。']),
'plans': ('去超市 去公园 看书 看电视 吃饭 做饭 学习 工作 散步 见朋友 给妈妈打电话 去学校 买衣服 听音乐 写汉字 打篮球 喝茶 洗衣服 看医生 去朋友家', ['{}','我晚上想{}。','晚上我准备{}呢。','我可能会{}。','我打算先{}，再回家。','我今晚不加班，想{}。']),
'directions': ('前面 后面 左边 右边 附近 学校旁边 医院旁边 银行旁边 公园旁边 超市旁边 饭店旁边 商店旁边 那边 这边 路口 学校后面 医院前面 公园东边 商店对面 银行对面', ['{}','就在{}。','地铁站在{}呀。','{}有个地铁站。','您往{}看，就能看见。','我记得在{}，您再问一下吧。']),
'transport': ('坐地铁 坐公交车 坐出租车 坐火车 骑车 骑自行车 走路 步行 开车 坐公共汽车 坐朋友的车 坐公司的车 骑电动车 坐一号线 坐二号线 搭地铁 打车 坐公交 开自己的车 走着去', ['{}','我一般{}。','我每天{}去上班呀。','上班我通常{}。','我不想开车，就{}吧。','有时候我步行，今天我{}。']),
}
extras = [
('hobby','你喜欢做什么？','question'),('hobby','我不喜欢。','clarify'),('hobby','八点。','reject'),
('hobby','我们说说明天吧。','switch'),('hobby','我爱游水。','accept'),('hobby','不是，我喜欢唱歌。','accept'),
('hobby','我游泳喜欢。','repair'),('hobby','我喜欢跑布。','verify'),
('yesterday','不是昨天，是今天。','clarify'),('yesterday','你昨天呢？','question'),('yesterday','明天去学校。','reject'),
('yesterday','我昨天没做什么。','accept'),('yesterday','不对，我昨天去了超市。','accept'),
('transport','我在家工作。','accept'),('transport','我今天不上班。','clarify'),('transport','你是开车来的吗？','question'),
('transport','三个人。','reject'),('transport','我座地铁。','verify'),('transport','我不是坐地铁，是坐公交车。','accept'),
('directions','您要去哪一个地铁站？','clarify'),('directions','我不知道。','clarify'),('directions','我昨天去了。','reject'),
('directions','别问这个了，聊聊吃饭吧。','switch'),('directions','不是右边，是左边。','accept'),
('plans','我还没想好。','accept'),('plans','你呢，有什么计划？','question'),('plans','我喜欢蓝色。','reject'),
('plans','我晚上回加。','verify'),('plans','晚上我去想超市。','repair')]
scripts=[
'你好吗|我今天很累|工作太忙了|你呢|我们聊聊家人吧|我家有三口人|我有一个姐姐|不对，我还有一个弟弟|那你呢|再见',
'你好|我很好|你叫什么名字|我叫安东|我在学习中文|你会说俄语吗|我们聊聊工作吧|我是老师|不是，我是学生|我在学校学习|我每天七点起床|今天八点|不对，今天九点|你几点起床|我们聊聊吃饭吧|我吃过了|我还没吃晚饭|你吃了吗|我不想说这个|下次聊',
'你好|我很好|你呢|我今天八点起床|说错了，七点|昨天也是七点|我们聊聊爱好吧|我喜欢看电影|你喜欢看电影吗|我也喜欢看书|我不喜欢跑步|你呢|换个话题吧|我家有四口人|我有两个姐姐|不，是一个姐姐|她住在北京|我住在上海|你住在哪里|我明天有空|我们明天见吧|我上午没空|下午可以|三点见|在学校门口见|不是学校，是公园|我想先坐地铁|你能再说一遍吗|谢谢|再见']

unique={}
for topic,(words,templates) in groups.items():
    for word in words.split():
        for i,template in enumerate(templates):
            text=template.format(word)
            label='clarify' if (topic,i,word)==('transport',4,'开车') else 'accept'
            unique[text]=dict(topic=topic,text=text,expected=label,family=f'{topic}-{i}')
for topic,text,label in extras:
    unique[text]=dict(topic=topic,text=text,expected=label,family='challenge')
fixture=dict(cases=list(unique.values()),dialogues=[s.split('|') for s in scripts])
assert len(unique)>=600
def save(name,value):
    (out / name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
save('corpus.json',fixture)
obs=json.loads(subprocess.check_output(['node', str(out/'street-observe.mjs')],input=json.dumps(fixture),text=True))
save('observations.json',obs)

def rate(n,d):
    return dict(numerator=n,denominator=d,percent=round(100*n/d,2) if d else None)
def metrics(rows):
    a=[r for r in rows if r['expected']=='accept']
    b=[r for r in rows if r['expected'] not in ('accept','repair')]
    c=[r for r in rows if r['expected'] not in ('repair','verify')]
    return dict(match=rate(sum(r['matched'] for r in rows),len(rows)),
                falseAccept=rate(sum(r['observed']=='accept' for r in b),len(b)),
                falseReject=rate(sum(r['observed']!='accept' for r in a),len(a)),
                falseGrammar=rate(sum(r['grammarErrors']>0 for r in c),len(c)))
rows=obs['cases']
stats=dict(overall=metrics(rows),byTopic={t:metrics([r for r in rows if r['topic']==t]) for t in groups},
           previousExactTest=metrics([r for r in rows if r['previousTestLiteral']]),
           noPreviousExactTest=metrics([r for r in rows if not r['previousTestLiteral']]),
           contextLoss=None,unjustifiedQuestionRepeats=None)
save('metrics.json',stats)
print(json.dumps(stats))
