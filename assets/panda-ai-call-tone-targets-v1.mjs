// HSK1 call research targets. Expected tones are pedagogical, not grades.
const rows=[
 ["冰",["bīng"],[1],[1]],
 ["睡觉",["shuì","jiào"],[4,4],[4,4]],
 // In these counting phrases 一 becomes yì (tone 4) before third-tone 本.
 ["一本",["yì","běn"],[1,3],[4,3]],
 ["一本书",["yì","běn","shū"],[1,3,1],[4,3,1]],
 ["你好呀",["nǐ","hǎo","ya"],[3,3,0],[2,3,0]],
 ["你好啊",["nǐ","hǎo","a"],[3,3,0],[2,3,0]],
 ["很好",["hěn","hǎo"],[3,3],[2,3]],
 ["还行",["hái","xíng"],[2,2],[2,2]],
 ["挺好",["tǐng","hǎo"],[3,3],[2,3]],
 ["我挺好",["wǒ","tǐng","hǎo"],[3,3,3],[null,2,3]],
 ["还好",["hái","hǎo"],[2,3],[2,3]],
 ["我还好",["wǒ","hái","hǎo"],[3,2,3],[3,2,3]],
 ["不太好",["bú","tài","hǎo"],[4,4,3],[2,4,3]],
 ["我不太好",["wǒ","bú","tài","hǎo"],[3,4,4,3],[3,2,4,3]],
 ["谢谢",["xiè","xie"],[4,0],[4,0]],
 ["很好谢谢",["hěn","hǎo","xiè","xie"],[3,3,4,0],[2,3,4,0]],
 ["我很好你呢",["wǒ","hěn","hǎo","nǐ","ne"],[3,3,3,3,0],[null,2,3,3,0]],
 ["早上好",["zǎo","shang","hǎo"],[3,0,3],[3,0,3]],["中午好",["zhōng","wǔ","hǎo"],[1,3,3],[1,2,3]],["下午好",["xià","wǔ","hǎo"],[4,3,3],[4,2,3]],["晚上好",["wǎn","shang","hǎo"],[3,0,3],[3,0,3]],["你好",["nǐ","hǎo"],[3,3],[2,3]],["我很好",["wǒ","hěn","hǎo"],[3,3,3],[null,2,3]],["我是学生",["wǒ","shì","xué","sheng"],[3,4,2,0],[3,4,2,0]]];
// Fixed lesson phrases include only manually reviewed readings; other phrases fall back
// to the actual voice contour without any invented target tones or boundaries.
const studyRows=[
 ["是",["shì"],[4],[4]],
 ["是的",["shì","de"],[4,0],[4,0]],
 ["不是",["bú","shì"],[4,4],[2,4]],
 ["我学中文",["wǒ","xué","zhōng","wén"],[3,2,1,2],[3,2,1,2]],
 ["我学习中文",["wǒ","xué","xí","zhōng","wén"],[3,2,2,1,2],[3,2,2,1,2]],
 ["我在学中文",["wǒ","zài","xué","zhōng","wén"],[3,4,2,1,2],[3,4,2,1,2]],
 ["因为我喜欢中文",["yīn","wèi","wǒ","xǐ","huan","zhōng","wén"],[1,4,3,3,0,1,2],[1,4,2,3,0,1,2]],
 ["我喜欢中文",["wǒ","xǐ","huan","zhōng","wén"],[3,3,0,1,2],[2,3,0,1,2]],
 ["我想去中国",["wǒ","xiǎng","qù","zhōng","guó"],[3,3,4,1,2],[2,3,4,1,2]],
 ["为了工作",["wèi","le","gōng","zuò"],[4,0,1,4],[4,0,1,4]],
 ["我喜欢中国文化",["wǒ","xǐ","huan","zhōng","guó","wén","huà"],[3,3,0,1,2,2,4],[2,3,0,1,2,2,4]],
 ["我不知道",["wǒ","bù","zhī","dào"],[3,4,1,4],[3,4,1,4]],
 ["我每天学中文",["wǒ","měi","tiān","xué","zhōng","wén"],[3,3,1,2,1,2],[2,3,1,2,1,2]],
 ["我每天学习中文",["wǒ","měi","tiān","xué","xí","zhōng","wén"],[3,3,1,2,2,1,2],[2,3,1,2,2,1,2]],
 ["我不是每天都学",["wǒ","bú","shì","měi","tiān","dōu","xué"],[3,4,4,3,1,1,2],[3,2,4,3,1,1,2]]
];
const dayRows=[
 ["我早上刷牙",["wǒ","zǎo","shang","shuā","yá"],[3,3,0,1,2],[null,3,0,1,2]],
 ["我早上洗脸",["wǒ","zǎo","shang","xǐ","liǎn"],[3,3,0,3,3],[null,3,0,2,3]],
 ["我早上吃早饭",["wǒ","zǎo","shang","chī","zǎo","fàn"],[3,3,0,1,3,4],[null,3,0,1,3,4]],
 ["我每天七点起床",["wǒ","měi","tiān","qī","diǎn","qǐ","chuáng"],[3,3,1,1,3,3,2],[null,3,1,1,null,3,2]],
 ["我起床以后洗脸",["wǒ","qǐ","chuáng","yǐ","hòu","xǐ","liǎn"],[3,3,2,3,4,3,3],[null,3,2,3,4,2,3]],
 ["我起床以后刷牙",["wǒ","qǐ","chuáng","yǐ","hòu","shuā","yá"],[3,3,2,3,4,1,2],[null,3,2,3,4,1,2]],
 ["我晚上十点睡觉",["wǒ","wǎn","shang","shí","diǎn","shuì","jiào"],[3,3,0,2,3,4,4],[null,3,0,2,3,4,4]],
 ["我不是学生",["wǒ","bú","shì","xué","sheng"],[3,4,4,2,0],[3,2,4,2,0]]
];
// Exact course references: manually checked conversational phrases and existing
// HSK1 hint readings with one pinyin syllable per character. No guessed alignment.
const conversationRows=[
 ["你是老师吗",["nǐ","shì","lǎo","shī","ma"],[3,4,3,1,0],[3,4,3,1,0]],
 ["你是学生吗",["nǐ","shì","xué","sheng","ma"],[3,4,2,0,0],[3,4,2,0,0]],
 ["我是老师",["wǒ","shì","lǎo","shī"],[3,4,3,1],[3,4,3,1]],
 ["我不是老师",["wǒ","bú","shì","lǎo","shī"],[3,4,4,3,1],[3,2,4,3,1]],
 ["我也很好",["wǒ","yě","hěn","hǎo"],[3,3,3,3],[null,null,2,3]],
 ["我也很喜欢",["wǒ","yě","hěn","xǐ","huan"],[3,3,3,3,0],[null,null,null,3,0]],
 ["你今天怎么样",["nǐ","jīn","tiān","zěn","me","yàng"],[3,1,1,3,0,4],[3,1,1,3,0,4]],
 ["你最近怎么样",["nǐ","zuì","jìn","zěn","me","yàng"],[3,4,4,3,0,4],[3,4,4,3,0,4]],
 ["你好吗",["nǐ","hǎo","ma"],[3,3,0],[2,3,0]],
 ["你今天好吗",["nǐ","jīn","tiān","hǎo","ma"],[3,1,1,3,0],[3,1,1,3,0]],
 ["你呢",["nǐ","ne"],[3,0],[3,0]],
 ["我呢",["wǒ","ne"],[3,0],[3,0]],
 ["我今天很好",["wǒ","jīn","tiān","hěn","hǎo"],[3,1,1,3,3],[3,1,1,2,3]],
 ["我今天很好谢谢",["wǒ","jīn","tiān","hěn","hǎo","xiè","xie"],[3,1,1,3,3,4,0],[3,1,1,2,3,4,0]],
 ["我很好谢谢",["wǒ","hěn","hǎo","xiè","xie"],[3,3,3,4,0],[null,2,3,4,0]],
 ["我也很好谢谢",["wǒ","yě","hěn","hǎo","xiè","xie"],[3,3,3,3,4,0],[null,null,2,3,4,0]],
 ["我很不错",["wǒ","hěn","bú","cuò"],[3,3,4,4],[2,3,2,4]],
 ["不错",["bú","cuò"],[4,4],[2,4]],
 ["非常好",["fēi","cháng","hǎo"],[1,2,3],[1,2,3]],
 ["我非常好",["wǒ","fēi","cháng","hǎo"],[3,1,2,3],[3,1,2,3]],
 ["不好",["bù","hǎo"],[4,3],[4,3]],
 ["我不好",["wǒ","bù","hǎo"],[3,4,3],[3,4,3]],
 ["你喜欢中文吗",["nǐ","xǐ","huan","zhōng","wén","ma"],[3,3,0,1,2,0],[2,3,0,1,2,0]],
 ["我喜欢听音乐",["wǒ","xǐ","huan","tīng","yīn","yuè"],[3,3,0,1,1,4],[2,3,0,1,1,4]],
 ["你会说中文吗",["nǐ","huì","shuō","zhōng","wén","ma"],[3,4,1,1,2,0],[3,4,1,1,2,0]],
 ["我会说中文",["wǒ","huì","shuō","zhōng","wén"],[3,4,1,1,2],[3,4,1,1,2]],
 ["你叫什么名字",["nǐ","jiào","shén","me","míng","zi"],[3,4,2,0,2,0],[3,4,2,0,2,0]],
 ["我叫安东",["wǒ","jiào","ān","dōng"],[3,4,1,1],[3,4,1,1]],
 ["你为什么学中文",["nǐ","wèi","shén","me","xué","zhōng","wén"],[3,4,2,0,2,1,2],[3,4,2,0,2,1,2]],
 ["你为什么学习中文",["nǐ","wèi","shén","me","xué","xí","zhōng","wén"],[3,4,2,0,2,2,1,2],[3,4,2,0,2,2,1,2]],
 ["你每天学中文吗",["nǐ","měi","tiān","xué","zhōng","wén","ma"],[3,3,1,2,1,2,0],[2,3,1,2,1,2,0]],
 ["我来自俄罗斯",["wǒ","lái","zì","é","luó","sī"],[3,2,4,2,2,1],[3,2,4,2,2,1]],
 ["我来自中国",["wǒ","lái","zì","zhōng","guó"],[3,2,4,1,2],[3,2,4,1,2]],
 ["你来自哪里",["nǐ","lái","zì","nǎ","lǐ"],[3,2,4,3,3],[3,2,4,2,3]],
 ["你在哪里工作",["nǐ","zài","nǎ","lǐ","gōng","zuò"],[3,4,3,3,1,4],[3,4,2,3,1,4]],
 ["我在家工作",["wǒ","zài","jiā","gōng","zuò"],[3,4,1,1,4],[3,4,1,1,4]],
 ["我今天很忙",["wǒ","jīn","tiān","hěn","máng"],[3,1,1,3,2],[3,1,1,3,2]],
 ["我今天喝咖啡",["wǒ","jīn","tiān","hē","kā","fēi"],[3,1,1,1,1,1],[3,1,1,1,1,1]],
 ["我每天喝咖啡",["wǒ","měi","tiān","hē","kā","fēi"],[3,3,1,1,1,1],[2,3,1,1,1,1]],
 ["我想喝咖啡",["wǒ","xiǎng","hē","kā","fēi"],[3,3,1,1,1],[2,3,1,1,1]],
 ["我想休息",["wǒ","xiǎng","xiū","xi"],[3,3,1,0],[2,3,1,0]],
 ["我想睡觉",["wǒ","xiǎng","shuì","jiào"],[3,3,4,4],[2,3,4,4]],
 ["我喜欢跑步",["wǒ","xǐ","huan","pǎo","bù"],[3,3,0,3,4],[2,3,0,3,4]],
 ["我喜欢看电影",["wǒ","xǐ","huan","kàn","diàn","yǐng"],[3,3,0,4,4,3],[2,3,0,4,4,3]],
 ["我喜欢喝咖啡",["wǒ","xǐ","huan","hē","kā","fēi"],[3,3,0,1,1,1],[2,3,0,1,1,1]],
 ["我很高兴",["wǒ","hěn","gāo","xìng"],[3,3,1,4],[2,3,1,4]],
 ["很高兴认识你",["hěn","gāo","xìng","rèn","shi","nǐ"],[3,1,4,4,0,3],[3,1,4,4,0,3]],
 ["再见",["zài","jiàn"],[4,4],[4,4]],
 ["对",["duì"],[4],[4]],
 ["好的",["hǎo","de"],[3,0],[3,0]],
 ["可以",["kě","yǐ"],[3,3],[2,3]],
 ["我叫小明",["wǒ","jiào","xiǎo","míng"],[3,4,3,2],[3,4,3,2]],
 ["一个",["yí","ge"],[1,0],[2,0]],
 ["两个",["liǎng","ge"],[3,0],[3,0]],
 ["我有两个",["wó","yǒu","liǎng","ge"],[3,3,3,0],[2,3,3,0]],
 ["我有一个朋友",["wó","yǒu","yí","ge","péng","you"],[3,3,1,0,2,0],[2,3,2,0,2,0]],
 ["我有两个朋友",["wó","yǒu","liǎng","ge","péng","you"],[3,3,3,0,2,0],[2,3,3,0,2,0]],
 ["我有三个朋友",["wó","yǒu","sān","ge","péng","you"],[3,3,1,0,2,0],[2,3,1,0,2,0]],
 ["两本",["liáng","běn"],[3,3],[2,3]],
 ["三本",["sān","běn"],[1,3],[1,3]],
 ["我有一本书",["wó","yǒu","yì","běn","shū"],[3,3,1,3,1],[2,3,4,3,1]],
 ["我有两本书",["wó","yǒu","liáng","běn","shū"],[3,3,3,3,1],[2,3,2,3,1]],
 ["我有三本书",["wó","yǒu","sān","běn","shū"],[3,3,1,3,1],[2,3,1,3,1]],
 ["星期一",["xīng","qī","yī"],[1,1,1],[1,1,1]],
 ["星期三",["xīng","qī","sān"],[1,1,1],[1,1,1]],
 ["星期五",["xīng","qī","wǔ"],[1,1,3],[1,1,3]],
 ["今天星期一",["jīn","tiān","xīng","qī","yī"],[1,1,1,1,1],[1,1,1,1,1]],
 ["今天星期三",["jīn","tiān","xīng","qī","sān"],[1,1,1,1,1],[1,1,1,1,1]],
 ["今天是星期五",["jīn","tiān","shì","xīng","qī","wǔ"],[1,1,4,1,1,3],[1,1,4,1,1,3]],
 ["星期六",["xīng","qī","liù"],[1,1,4],[1,1,4]],
 ["星期天",["xīng","qī","tiān"],[1,1,1],[1,1,1]],
 ["我星期三有空",["wǒ","xīng","qī","sān","yǒu","kòng"],[3,1,1,1,3,4],[3,1,1,1,3,4]],
 ["我星期六有空",["wǒ","xīng","qī","liù","yǒu","kòng"],[3,1,1,4,3,4],[3,1,1,4,3,4]],
 ["我星期天有空",["wǒ","xīng","qī","tiān","yǒu","kòng"],[3,1,1,1,3,4],[3,1,1,1,3,4]],
 ["三月六号",["sān","yuè","liù","hào"],[1,4,4,4],[1,4,4,4]],
 ["五月十号",["wǔ","yuè","shí","hào"],[3,4,2,4],[3,4,2,4]],
 ["八月六号",["bā","yuè","liù","hào"],[1,4,4,4],[1,4,4,4]],
 ["明天三月六号",["míng","tiān","sān","yuè","liù","hào"],[2,1,1,4,4,4],[2,1,1,4,4,4]],
 ["明天五月十号",["míng","tiān","wǔ","yuè","shí","hào"],[2,1,3,4,2,4],[2,1,3,4,2,4]],
 ["明天八月六号",["míng","tiān","bā","yuè","liù","hào"],[2,1,1,4,4,4],[2,1,1,4,4,4]],
 ["二十八天",["èr","shí","bā","tiān"],[4,2,1,1],[4,2,1,1]],
 ["三十天",["sān","shí","tiān"],[1,2,1],[1,2,1]],
 ["三十一天",["sān","shí","yì","tiān"],[1,2,1,1],[1,2,4,1]],
 ["这个月有二十八天",["zhè","ge","yuè","yǒu","èr","shí","bā","tiān"],[4,0,4,3,4,2,1,1],[4,0,4,3,4,2,1,1]],
 ["这个月有三十天",["zhè","ge","yuè","yǒu","sān","shí","tiān"],[4,0,4,3,1,2,1],[4,0,4,3,1,2,1]],
 ["这个月有三十一天",["zhè","ge","yuè","yǒu","sān","shí","yì","tiān"],[4,0,4,3,1,2,1,1],[4,0,4,3,1,2,4,1]],
 ["三口人",["sān","kǒu","rén"],[1,3,2],[1,3,2]],
 ["四口人",["sì","kǒu","rén"],[4,3,2],[4,3,2]],
 ["五口人",["wú","kǒu","rén"],[3,3,2],[2,3,2]],
 ["我家有三口人",["wǒ","jiā","yǒu","sān","kǒu","rén"],[3,1,3,1,3,2],[3,1,3,1,3,2]],
 ["我家有四口人",["wǒ","jiā","yǒu","sì","kǒu","rén"],[3,1,3,4,3,2],[3,1,3,4,3,2]],
 ["我家有五口人",["wǒ","jiā","yǒu","wú","kǒu","rén"],[3,1,3,3,3,2],[3,1,3,2,3,2]],
 ["有",["yǒu"],[3],[3]],
 ["没有",["méi","yǒu"],[2,3],[2,3]],
 ["有妹妹",["yǒu","mèi","mei"],[3,4,0],[3,4,0]],
 ["我有妹妹",["wǒ","yǒu","mèi","mei"],[3,3,4,0],[3,3,4,0]],
 ["我没有妹妹",["wǒ","méi","yǒu","mèi","mei"],[3,2,3,4,0],[3,2,3,4,0]],
 ["我有一个妹妹",["wó","yǒu","yí","ge","mèi","mei"],[3,3,1,0,4,0],[2,3,2,0,4,0]],
 ["很冷",["hén","lěng"],[3,3],[2,3]],
 ["下雨",["xià","yǔ"],[4,3],[4,3]],
 ["下雪",["xià","xuě"],[4,3],[4,3]],
 ["今天很冷",["jīn","tiān","hén","lěng"],[1,1,3,3],[1,1,2,3]],
 ["今天下雨",["jīn","tiān","xià","yǔ"],[1,1,4,3],[1,1,4,3]],
 ["今天天气很好",["jīn","tiān","tiān","qì","hén","hǎo"],[1,1,1,4,3,3],[1,1,1,4,2,3]],
 ["没风",["méi","fēng"],[2,1],[2,1]],
 ["今天有风",["jīn","tiān","yǒu","fēng"],[1,1,3,1],[1,1,3,1]],
 ["今天风很大",["jīn","tiān","fēng","hěn","dà"],[1,1,1,3,4],[1,1,1,3,4]],
 ["今天没有风",["jīn","tiān","méi","yǒu","fēng"],[1,1,2,3,1],[1,1,2,3,1]]
];
// HSK2 and My Day: exact existing course pinyin, split by explicitly reviewed word boundaries.
// Uncertain runs of three or more third tones are not assigned a surface grade.
const courseToneRows=[
 ["我来自北京",["wǒ","lái","zì","běi","jīng"],[3,2,4,3,1],[3,2,4,3,1]],
 ["我来自上海",["wǒ","lái","zì","shàng","hǎi"],[3,2,4,4,3],[3,2,4,4,3]],
 ["我来自吉尔吉斯斯坦",["wǒ","lái","zì","jí","ěr","jí","sī","sī","tǎn"],[3,2,4,2,3,2,1,1,3],[3,2,4,2,3,2,1,1,3]],
 ["我来自一个小城市",["wǒ","lái","zì","yí","ge","xiǎo","chéng","shì"],[3,2,4,1,0,3,2,4],[3,2,4,2,0,3,2,4]],
 ["我住在北京",["wǒ","zhù","zài","běi","jīng"],[3,4,4,3,1],[3,4,4,3,1]],
 ["我住在中国",["wǒ","zhù","zài","zhōng","guó"],[3,4,4,1,2],[3,4,4,1,2]],
 ["我住在上海",["wǒ","zhù","zài","shàng","hǎi"],[3,4,4,4,3],[3,4,4,4,3]],
 ["我现在住在莫斯科",["wǒ","xiàn","zài","zhù","zài","mò","sī","kē"],[3,4,4,4,4,4,1,1],[3,4,4,4,4,4,1,1]],
 ["我现在住在北京",["wǒ","xiàn","zài","zhù","zài","běi","jīng"],[3,4,4,4,4,3,1],[3,4,4,4,4,3,1]],
 ["我现在住在一个小城市",["wǒ","xiàn","zài","zhù","zài","yí","ge","xiǎo","chéng","shì"],[3,4,4,4,4,1,0,3,2,4],[3,4,4,4,4,2,0,3,2,4]],
 ["我现在不工作",["wǒ","xiàn","zài","bù","gōng","zuò"],[3,4,4,4,1,4],[3,4,4,4,1,4]],
 ["我在公司工作",["wǒ","zài","gōng","sī","gōng","zuò"],[3,4,1,1,1,4],[3,4,1,1,1,4]],
 ["我在学校工作",["wǒ","zài","xué","xiào","gōng","zuò"],[3,4,2,4,1,4],[3,4,2,4,1,4]],
 ["我在一家商店工作",["wǒ","zài","yì","jiā","shāng","diàn","gōng","zuò"],[3,4,1,1,1,4,1,4],[3,4,4,1,1,4,1,4]],
 ["会",["huì"],[4],[4]],
 ["不会",["bú","huì"],[4,4],[2,4]],
 ["会一点",["huì","yì","diǎn"],[4,1,3],[4,4,3]],
 ["我会用电脑",["wǒ","huì","yòng","diàn","nǎo"],[3,4,4,4,3],[3,4,4,4,3]],
 ["我不会用电脑",["wǒ","bú","huì","yòng","diàn","nǎo"],[3,4,4,4,4,3],[3,2,4,4,4,3]],
 ["会我会用电脑",["huì","wǒ","huì","yòng","diàn","nǎo"],[4,3,4,4,4,3],[4,3,4,4,4,3]],
 ["我很忙",["wǒ","hěn","máng"],[3,3,2],[2,3,2]],
 ["我不忙",["wǒ","bù","máng"],[3,4,2],[3,4,2]],
 ["有点忙",["yǒu","diǎn","máng"],[3,3,2],[2,3,2]],
 ["我今天不太忙",["wǒ","jīn","tiān","bú","tài","máng"],[3,1,1,4,4,2],[3,1,1,2,4,2]],
 ["我今天有点忙",["wǒ","jīn","tiān","yǒu","diǎn","máng"],[3,1,1,3,3,2],[3,1,1,2,3,2]],
 ["我喜欢看书",["wǒ","xǐ","huan","kàn","shū"],[3,3,0,4,1],[2,3,0,4,1]],
 ["我喜欢游泳",["wǒ","xǐ","huan","yóu","yǒng"],[3,3,0,2,3],[2,3,0,2,3]],
 ["我的爱好是运动",["wǒ","de","ài","hào","shì","yùn","dòng"],[3,0,4,4,4,4,4],[3,0,4,4,4,4,4]],
 ["我的爱好是听音乐",["wǒ","de","ài","hào","shì","tīng","yīn","yuè"],[3,0,4,4,4,1,1,4],[3,0,4,4,4,1,1,4]],
 ["我看书",["wǒ","kàn","shū"],[3,4,1],[3,4,1]],
 ["我周末常常跑步",["wǒ","zhōu","mò","cháng","cháng","pǎo","bù"],[3,1,4,2,2,3,4],[3,1,4,2,2,3,4]],
 ["我周末喜欢看书",["wǒ","zhōu","mò","xǐ","huan","kàn","shū"],[3,1,4,3,0,4,1],[3,1,4,3,0,4,1]],
 ["周末我常常看电影",["zhōu","mò","wǒ","cháng","cháng","kàn","diàn","yǐng"],[1,4,3,2,2,4,4,3],[1,4,3,2,2,4,4,3]],
 ["很好看",["hěn","hǎo","kàn"],[3,3,4],[2,3,4]],
 ["很有意思",["hěn","yǒu","yì","si"],[3,3,4,0],[2,3,4,0]],
 ["我觉得很有意思",["wǒ","jué","de","hěn","yǒu","yì","si"],[3,2,0,3,3,4,0],[3,2,0,2,3,4,0]],
 ["这部电影很好看",["zhè","bù","diàn","yǐng","hěn","hǎo","kàn"],[4,4,4,3,3,3,4],[4,4,4,null,null,3,4]],
 ["我觉得这部电影不错",["wǒ","jué","de","zhè","bù","diàn","yǐng","bú","cuò"],[3,2,0,4,4,4,3,4,4],[3,2,0,4,4,4,3,2,4]],
 ["有空",["yǒu","kòng"],[3,4],[3,4]],
 ["没空",["méi","kòng"],[2,4],[2,4]],
 ["我周六没空",["wǒ","zhōu","liù","méi","kòng"],[3,1,4,2,4],[3,1,4,2,4]],
 ["我星期六没有时间",["wǒ","xīng","qī","liù","méi","yǒu","shí","jiān"],[3,1,1,4,2,3,2,1],[3,1,1,4,2,3,2,1]],
 ["下午三点吧",["xià","wǔ","sān","diǎn","ba"],[4,3,1,3,0],[4,3,1,3,0]],
 ["下午四点吧",["xià","wǔ","sì","diǎn","ba"],[4,3,4,3,0],[4,3,4,3,0]],
 ["下午五点吧",["xià","wǔ","wǔ","diǎn","ba"],[4,3,3,3,0],[4,null,null,3,0]],
 ["我们下午三点见面",["wǒ","men","xià","wǔ","sān","diǎn","jiàn","miàn"],[3,0,4,3,1,3,4,4],[3,0,4,3,1,3,4,4]],
 ["我们晚上七点见面",["wǒ","men","wǎn","shang","qī","diǎn","jiàn","miàn"],[3,0,3,0,1,3,4,4],[3,0,3,0,1,3,4,4]],
 ["我们下午两点半见面",["wǒ","men","xià","wǔ","liǎng","diǎn","bàn","jiàn","miàn"],[3,0,4,3,3,3,4,4,4],[3,0,4,null,null,3,4,4,4]],
 ["看电影",["kàn","diàn","yǐng"],[4,4,3],[4,4,3]],
 ["去散步",["qù","sàn","bù"],[4,4,4],[4,4,4]],
 ["去公园",["qù","gōng","yuán"],[4,1,2],[4,1,2]],
 ["我们一起去公园吧",["wǒ","men","yì","qǐ","qù","gōng","yuán","ba"],[3,0,1,3,4,1,2,0],[3,0,4,3,4,1,2,0]],
 ["我们一起看电影吧",["wǒ","men","yì","qǐ","kàn","diàn","yǐng","ba"],[3,0,1,3,4,4,3,0],[3,0,4,3,4,4,3,0]],
 ["我们一起喝咖啡吧",["wǒ","men","yì","qǐ","hē","kā","fēi","ba"],[3,0,1,3,1,1,1,0],[3,0,4,3,1,1,1,0]],
 ["看了书",["kàn","le","shū"],[4,0,1],[4,0,1]],
 ["听了音乐",["tīng","le","yīn","yuè"],[1,0,1,4],[1,0,1,4]],
 ["看了电影",["kàn","le","diàn","yǐng"],[4,0,4,3],[4,0,4,3]],
 ["我昨天看了书",["wǒ","zuó","tiān","kàn","le","shū"],[3,2,1,4,0,1],[3,2,1,4,0,1]],
 ["我昨天听了音乐",["wǒ","zuó","tiān","tīng","le","yīn","yuè"],[3,2,1,1,0,1,4],[3,2,1,1,0,1,4]],
 ["我昨天看了电影",["wǒ","zuó","tiān","kàn","le","diàn","yǐng"],[3,2,1,4,0,4,3],[3,2,1,4,0,4,3]],
 ["上了",["shàng","le"],[4,0],[4,0]],
 ["没上班",["méi","shàng","bān"],[2,4,1],[2,4,1]],
 ["我昨天上班了",["wǒ","zuó","tiān","shàng","bān","le"],[3,2,1,4,1,0],[3,2,1,4,1,0]],
 ["我昨天没有上班",["wǒ","zuó","tiān","méi","yǒu","shàng","bān"],[3,2,1,2,3,4,1],[3,2,1,2,3,4,1]],
 ["没有我昨天没有上班",["méi","yǒu","wǒ","zuó","tiān","méi","yǒu","shàng","bān"],[2,3,3,2,1,2,3,4,1],[2,2,3,2,1,2,3,4,1]],
 ["去过",["qù","guo"],[4,0],[4,0]],
 ["没去过",["méi","qù","guo"],[2,4,0],[2,4,0]],
 ["我去过上海",["wǒ","qù","guo","shàng","hǎi"],[3,4,0,4,3],[3,4,0,4,3]],
 ["我没去过上海",["wǒ","méi","qù","guo","shàng","hǎi"],[3,2,4,0,4,3],[3,2,4,0,4,3]],
 ["我以前去过上海",["wǒ","yǐ","qián","qù","guo","shàng","hǎi"],[3,3,2,4,0,4,3],[2,3,2,4,0,4,3]],
 ["没有我没去过上海",["méi","yǒu","wǒ","méi","qù","guo","shàng","hǎi"],[2,3,3,2,4,0,4,3],[2,2,3,2,4,0,4,3]],
 ["去旅行",["qù","lǚ","xíng"],[4,3,2],[4,3,2]],
 ["我想去上海",["wǒ","xiǎng","qù","shàng","hǎi"],[3,3,4,4,3],[2,3,4,4,3]],
 ["我打算学中文",["wǒ","dǎ","suàn","xué","zhōng","wén"],[3,3,4,2,1,2],[2,3,4,2,1,2]],
 ["我下个月去中国",["wǒ","xià","ge","yuè","qù","zhōng","guó"],[3,4,0,4,4,1,2],[3,4,0,4,4,1,2]],
 ["我下个月想去旅行",["wǒ","xià","ge","yuè","xiǎng","qù","lǚ","xíng"],[3,4,0,4,3,4,3,2],[3,4,0,4,3,4,3,2]],
 ["我下个月想去中国",["wǒ","xià","ge","yuè","xiǎng","qù","zhōng","guó"],[3,4,0,4,3,4,1,2],[3,4,0,4,3,4,1,2]],
 ["因为我想去中国",["yīn","wèi","wǒ","xiǎng","qù","zhōng","guó"],[1,4,3,3,4,1,2],[1,4,2,3,4,1,2]],
 ["因为我想和朋友说中文",["yīn","wèi","wǒ","xiǎng","hé","péng","you","shuō","zhōng","wén"],[1,4,3,3,2,2,0,1,1,2],[1,4,2,3,2,2,0,1,1,2]],
 ["因为我喜欢中国电影",["yīn","wèi","wǒ","xǐ","huan","zhōng","guó","diàn","yǐng"],[1,4,3,3,0,1,2,4,3],[1,4,2,3,0,1,2,4,3]],
 ["我想看电影",["wǒ","xiǎng","kàn","diàn","yǐng"],[3,3,4,4,3],[2,3,4,4,3]],
 ["我想去公园",["wǒ","xiǎng","qù","gōng","yuán"],[3,3,4,1,2],[2,3,4,1,2]],
 ["我明天要运动",["wǒ","míng","tiān","yào","yùn","dòng"],[3,2,1,4,4,4],[3,2,1,4,4,4]],
 ["我打算明天学中文",["wǒ","dǎ","suàn","míng","tiān","xué","zhōng","wén"],[3,3,4,2,1,2,1,2],[2,3,4,2,1,2,1,2]],
 ["我打算在家休息",["wǒ","dǎ","suàn","zài","jiā","xiū","xi"],[3,3,4,4,1,1,0],[2,3,4,4,1,1,0]],
 ["五十块钱",["wǔ","shí","kuài","qián"],[3,2,4,2],[3,2,4,2]],
 ["三十块",["sān","shí","kuài"],[1,2,4],[1,2,4]],
 ["一百块",["yì","bǎi","kuài"],[1,3,4],[4,3,4]],
 ["这件衣服五十块",["zhè","jiàn","yī","fu","wǔ","shí","kuài"],[4,4,1,0,3,2,4],[4,4,1,0,3,2,4]],
 ["这件九十块",["zhè","jiàn","jiǔ","shí","kuài"],[4,4,3,2,4],[4,4,3,2,4]],
 ["这件衣服要一百二十块",["zhè","jiàn","yī","fu","yào","yì","bǎi","èr","shí","kuài"],[4,4,1,0,4,1,3,4,2,4],[4,4,1,0,4,4,3,4,2,4]],
 ["便宜",["pián","yi"],[2,0],[2,0]],
 ["这件衣服很好看",["zhè","jiàn","yī","fu","hěn","hǎo","kàn"],[4,4,1,0,3,3,4],[4,4,1,0,2,3,4]],
 ["这件衣服很便宜",["zhè","jiàn","yī","fu","hěn","pián","yi"],[4,4,1,0,3,2,0],[4,4,1,0,3,2,0]],
 ["这个太贵了",["zhè","ge","tài","guì","le"],[4,0,4,4,0],[4,0,4,4,0]],
 ["喜欢",["xǐ","huan"],[3,0],[3,0]],
 ["不太喜欢",["bú","tài","xǐ","huan"],[4,4,3,0],[2,4,3,0]],
 ["我很喜欢",["wǒ","hěn","xǐ","huan"],[3,3,3,0],[null,null,3,0]],
 ["我喜欢这个颜色",["wǒ","xǐ","huan","zhè","ge","yán","sè"],[3,3,0,4,0,2,4],[2,3,0,4,0,2,4]],
 ["我更喜欢那件",["wǒ","gèng","xǐ","huan","nà","jiàn"],[3,4,3,0,4,4],[3,4,3,0,4,4]],
 ["喜欢但是太贵了",["xǐ","huan","dàn","shì","tài","guì","le"],[3,0,4,4,4,4,0],[3,0,4,4,4,4,0]],
 ["头疼",["tóu","téng"],[2,2],[2,2]],
 ["发烧",["fā","shāo"],[1,1],[1,1]],
 ["我没事",["wǒ","méi","shì"],[3,2,4],[3,2,4]],
 ["我头疼",["wǒ","tóu","téng"],[3,2,2],[3,2,2]],
 ["我肚子疼",["wǒ","dù","zi","téng"],[3,4,0,2],[3,4,0,2]],
 ["我嗓子有点疼",["wǒ","sǎng","zi","yǒu","diǎn","téng"],[3,3,0,3,3,2],[2,3,0,2,3,2]],
 ["我想喝水",["wǒ","xiǎng","hē","shuǐ"],[3,3,1,3],[2,3,1,3]],
 ["我想休息一下",["wǒ","xiǎng","xiū","xi","yí","xià"],[3,3,1,0,1,4],[2,3,1,0,2,4]],
 ["我现在想回家",["wǒ","xiàn","zài","xiǎng","huí","jiā"],[3,4,4,3,2,1],[3,4,4,3,2,1]],
 ["我想去看医生",["wǒ","xiǎng","qù","kàn","yī","shēng"],[3,3,4,4,1,1],[2,3,4,4,1,1]],
 ["好啊",["hǎo","a"],[3,0],[3,0]],
 ["谢谢下次吧",["xiè","xie","xià","cì","ba"],[4,0,4,4,0],[4,0,4,4,0]],
 ["周末我有空",["zhōu","mò","wǒ","yǒu","kòng"],[1,4,3,3,4],[1,4,2,3,4]],
 ["不好意思我周末没空",["bù","hǎo","yì","si","wǒ","zhōu","mò","méi","kòng"],[4,3,4,0,3,1,4,2,4],[4,3,4,0,3,1,4,2,4]],
 ["好啊我们几点见面",["hǎo","a","wǒ","men","jǐ","diǎn","jiàn","miàn"],[3,0,3,0,3,3,4,4],[3,0,3,0,2,3,4,4]],
 ["在咖啡馆见面吧",["zài","kā","fēi","guǎn","jiàn","miàn","ba"],[4,1,1,3,4,4,0],[4,1,1,3,4,4,0]],
 ["在学校门口",["zài","xué","xiào","mén","kǒu"],[4,2,4,2,3],[4,2,4,2,3]],
 ["在地铁站见吧",["zài","dì","tiě","zhàn","jiàn","ba"],[4,4,3,4,4,0],[4,4,3,4,4,0]],
 ["我们在公园门口见面吧",["wǒ","men","zài","gōng","yuán","mén","kǒu","jiàn","miàn","ba"],[3,0,4,1,2,2,3,4,4,0],[3,0,4,1,2,2,3,4,4,0]],
 ["我们在咖啡馆见面吧",["wǒ","men","zài","kā","fēi","guǎn","jiàn","miàn","ba"],[3,0,4,1,1,3,4,4,0],[3,0,4,1,1,3,4,4,0]],
 ["我们就在电影院门口见吧",["wǒ","men","jiù","zài","diàn","yǐng","yuàn","mén","kǒu","jiàn","ba"],[3,0,4,4,4,3,4,2,3,4,0],[3,0,4,4,4,3,4,2,3,4,0]],
 ["我七点起床",["wǒ","qī","diǎn","qǐ","chuáng"],[3,1,3,3,2],[3,1,2,3,2]],
 ["我每天早上六点半起床",["wǒ","měi","tiān","zǎo","shang","liù","diǎn","bàn","qǐ","chuáng"],[3,3,1,3,0,4,3,4,3,2],[2,3,1,3,0,4,3,4,3,2]],
 ["我每天早上都学习中文",["wǒ","měi","tiān","zǎo","shang","dōu","xué","xí","zhōng","wén"],[3,3,1,3,0,1,2,2,1,2],[2,3,1,3,0,1,2,2,1,2]],
 ["我洗脸",["wǒ","xǐ","liǎn"],[3,3,3],[null,null,3]],
 ["我刷牙",["wǒ","shuā","yá"],[3,1,2],[3,1,2]],
 ["我每天起床以后都刷牙",["wǒ","měi","tiān","qǐ","chuáng","yǐ","hòu","dōu","shuā","yá"],[3,3,1,3,2,3,4,1,1,2],[2,3,1,3,2,3,4,1,1,2]],
 ["我上午上班",["wǒ","shàng","wǔ","shàng","bān"],[3,4,3,4,1],[3,4,3,4,1]],
 ["我每天上午看书",["wǒ","měi","tiān","shàng","wǔ","kàn","shū"],[3,3,1,4,3,4,1],[2,3,1,4,3,4,1]],
 ["我每天上午都学习中文",["wǒ","měi","tiān","shàng","wǔ","dōu","xué","xí","zhōng","wén"],[3,3,1,4,3,1,2,2,1,2],[2,3,1,4,3,1,2,2,1,2]],
 ["我今天上午不上班",["wǒ","jīn","tiān","shàng","wǔ","bú","shàng","bān"],[3,1,1,4,3,4,4,1],[3,1,1,4,3,2,4,1]],
 ["我上班",["wǒ","shàng","bān"],[3,4,1],[3,4,1]],
 ["我休息",["wǒ","xiū","xi"],[3,1,0],[3,1,0]],
 ["我今天做饭",["wǒ","jīn","tiān","zuò","fàn"],[3,1,1,4,4],[3,1,1,4,4]],
 ["我今天学习中文",["wǒ","jīn","tiān","xué","xí","zhōng","wén"],[3,1,1,2,2,1,2],[3,1,1,2,2,1,2]],
 ["我今天早上先吃早饭再去上班",["wǒ","jīn","tiān","zǎo","shang","xiān","chī","zǎo","fàn","zài","qù","shàng","bān"],[3,1,1,3,0,1,1,3,4,4,4,4,1],[3,1,1,3,0,1,1,3,4,4,4,4,1]],
 ["我晚上休息",["wǒ","wǎn","shang","xiū","xi"],[3,3,0,1,0],[2,3,0,1,0]],
 ["我晚上看电影",["wǒ","wǎn","shang","kàn","diàn","yǐng"],[3,3,0,4,4,3],[2,3,0,4,4,3]],
 ["我晚上常常看书",["wǒ","wǎn","shang","cháng","cháng","kàn","shū"],[3,3,0,2,2,4,1],[2,3,0,2,2,4,1]],
 ["我晚上经常学习中文",["wǒ","wǎn","shang","jīng","cháng","xué","xí","zhōng","wén"],[3,3,0,1,2,2,2,1,2],[2,3,0,1,2,2,2,1,2]],
 ["我晚上通常看电影",["wǒ","wǎn","shang","tōng","cháng","kàn","diàn","yǐng"],[3,3,0,1,2,4,4,3],[2,3,0,1,2,4,4,3]]
];
// Context-aware, bounded composition from explicitly reviewed word readings.
 // No general character-to-pinyin guessing, no grading of composed targets.
const CALL_WORD_READINGS=[["我","wǒ","3"],["你","nǐ","3"],["他","tā","1"],["她","tā","1"],["我们","wǒ men","30"],["你们","nǐ men","30"],["他们","tā men","10"],["您","nín","2"],["的","de","0"],["是","shì","4"],["不","bù","4"],["没","méi","2"],["没有","méi yǒu","23"],["有","yǒu","3"],["吗","ma","0"],["呢","ne","0"],["吧","ba","0"],["了","le","0"],["也","yě","3"],["都","dōu","1"],["很","hěn","3"],["好","hǎo","3"],["太","tài","4"],["更","gèng","4"],["最","zuì","4"],["真","zhēn","1"],["真的","zhēn de","10"],["正在","zhèng zài","44"],["在","zài","4"],["和","hé","2"],["想","xiǎng","3"],["要","yào","4"],["会","huì","4"],["能","néng","2"],["可以","kě yǐ","33"],["喜欢","xǐ huan","30"],["爱好","ài hào","44"],["什么","shén me","20"],["怎么样","zěn me yàng","304"],["怎么","zěn me","30"],["为什么","wèi shén me","420"],["因为","yīn wèi","14"],["所以","suǒ yǐ","33"],["哪里","nǎ lǐ","33"],["今天","jīn tiān","11"],["昨天","zuó tiān","21"],["明天","míng tiān","21"],["每天","měi tiān","31"],["现在","xiàn zài","44"],["最近","zuì jìn","44"],["时候","shí hou","20"],["有时候","yǒu shí hou","320"],["经常","jīng cháng","12"],["常常","cháng cháng","22"],["偶尔","ǒu ěr","33"],["学习","xué xí","22"],["学","xué","2"],["中文","zhōng wén","12"],["汉语","hàn yǔ","43"],["汉字","hàn zì","44"],["中国","zhōng guó","12"],["俄罗斯","é luó sī","221"],["俄语","é yǔ","23"],["英语","yīng yǔ","13"],["说","shuō","1"],["听","tīng","1"],["写","xiě","3"],["看","kàn","4"],["读","dú","2"],["音乐","yīn yuè","14"],["电影","diàn yǐng","43"],["电视","diàn shì","44"],["书","shū","1"],["朋友","péng you","20"],["老师","lǎo shī","31"],["学生","xué sheng","20"],["医生","yī shēng","11"],["工作","gōng zuò","14"],["上班","shàng bān","41"],["下班","xià bān","41"],["公司","gōng sī","11"],["学校","xué xiào","24"],["家","jiā","1"],["回家","huí jiā","21"],["住在","zhù zài","44"],["来自","lái zì","24"],["名字","míng zi","20"],["叫","jiào","4"],["认识","rèn shi","40"],["高兴","gāo xìng","14"],["开心","kāi xīn","11"],["谢谢","xiè xie","40"],["再见","zài jiàn","44"],["你好","nǐ hǎo","33"],["身体","shēn tǐ","13"],["心情","xīn qíng","12"],["休息","xiū xi","10"],["睡觉","shuì jiào","44"],["起床","qǐ chuáng","32"],["刷牙","shuā yá","12"],["洗脸","xǐ liǎn","33"],["运动","yùn dòng","44"],["跑步","pǎo bù","34"],["吃饭","chī fàn","14"],["喝水","hē shuǐ","13"],["喝","hē","1"],["吃","chī","1"],["咖啡","kā fēi","11"],["水","shuǐ","3"],["早上","zǎo shang","30"],["上午","shàng wǔ","43"],["中午","zhōng wǔ","13"],["下午","xià wǔ","43"],["晚上","wǎn shang","30"],["以后","yǐ hòu","34"],["以前","yǐ qián","32"],["先","xiān","1"],["再","zài","4"],["去","qù","4"],["回来","huí lái","21"],["做","zuò","4"],["做饭","zuò fàn","44"],["聊天","liáo tiān","21"],["旅行","lǚ xíng","32"],["觉得","jué de","20"],["知道","zhī dào","14"],["懂","dǒng","3"],["明白","míng bai","20"],["请","qǐng","3"],["慢","màn","4"],["一点","yī diǎn","13"],["一","yī","1"],["二","èr","4"],["三","sān","1"],["四","sì","4"],["五","wǔ","3"],["六","liù","4"],["七","qī","1"],["八","bā","1"],["九","jiǔ","3"],["十","shí","2"],["两","liǎng","3"],["点","diǎn","3"],["半","bàn","4"],["几","jǐ","3"],["多少","duō shao","10"],["时间","shí jiān","21"],["星期","xīng qī","11"],["月","yuè","4"],["号","hào","4"],["岁","suì","4"],["个","ge","0"],["本","běn","3"],["妈妈","mā ma","10"],["爸爸","bà ba","40"],["哥哥","gē ge","10"],["姐姐","jiě jie","30"],["弟弟","dì di","40"],["妹妹","mèi mei","40"],["买","mǎi","3"],["钱","qián","2"],["贵","guì","4"],["便宜","pián yi","20"],["颜色","yán sè","24"],["这个","zhè ge","40"],["那个","nà ge","40"],["这些","zhè xiē","41"],["那些","nà xiē","41"],["对","duì","4"],["错","cuò","4"],["不用","bù yòng","44"],["忙","máng","2"],["累","lèi","4"],["冷","lěng","3"],["热","rè","4"],["天气","tiān qì","14"],["下雨","xià yǔ","43"],["有空","yǒu kòng","34"],["没事","méi shì","24"],["帮助","bāng zhù","14"],["需要","xū yào","14"],["难","nán","2"],["容易","róng yì","24"]];
const wordMap=new Map(CALL_WORD_READINGS.map(([han,py,t])=>[han,{py:py.split(' '),tones:[...t].map(Number)}]));
const maxWord=Math.max(...CALL_WORD_READINGS.map(([han])=>han.length));
function composeCallTone(zh){
 if(!/^\p{Script=Han}{1,40}$/u.test(zh))return null;
 const dp=Array(zh.length+1).fill(null);dp[zh.length]=[];
 for(let i=zh.length-1;i>=0;i--){
  for(let len=Math.min(maxWord,zh.length-i);len>=1;len--){
   const w=zh.slice(i,i+len),entry=wordMap.get(w);
   if(!entry||!dp[i+len])continue;
   const choice=[{w,...entry},...dp[i+len]];
   if(!dp[i]||choice.length<dp[i].length)dp[i]=choice;
  }
 }
 if(!dp[0])return null;
 const syllables=dp[0].flatMap((word,group)=>Array.from(word.w,(han,i)=>({han,py:word.py[i],lexical:word.tones[i],expected:word.tones[i],group})));
 // Sandhi across a word boundary depends on actual phrasing. For ambiguous
 // third-tone groups and 一 before neutral tones, retain the lexical label
 // and do not assert a specific surface tone.
 for(let i=0;i<syllables.length;i++){
  const s=syllables[i],n=syllables[i+1],p=syllables[i-1];
  if(s.han==='不'&&n?.lexical===4){s.expected=2;s.py='bú';}
  if(s.han==='一'&&n){s.expected=n.lexical===4?2:[1,2,3].includes(n.lexical)?4:null;s.py=s.expected===2?'yí':s.expected===4?'yì':'yī';}
  if(s.lexical===3&&n?.lexical===3){
   s.expected=p?.lexical===3||syllables[i+2]?.lexical===3||s.group!==n.group?null:2;
  }
 }
 return {zh,syllables:syllables.map(({group,...s})=>s),composed:true};
}
const extraCallRows=[
 ["您的爱好是什么",["nín","de","ài","hào","shì","shén","me"],[2,0,4,4,4,2,0],[2,0,4,4,4,2,0]],
 ["您怎么样",["nín","zěn","me","yàng"],[2,3,0,4],[2,3,0,4]],
 ["你学习中文吗",["nǐ","xué","xí","zhōng","wén","ma"],[3,2,2,1,2,0],[3,2,2,1,2,0]],
 ["你怎么样",["nǐ","zěn","me","yàng"],[3,3,0,4],[2,3,0,4]],
 ["爱好是什么",["ài","hào","shì","shén","me"],[4,4,4,2,0],[4,4,4,2,0]],
 ["你的爱好是什么",["nǐ","de","ài","hào","shì","shén","me"],[3,0,4,4,4,2,0],[3,0,4,4,4,2,0]],
 ["你有什么爱好",["nǐ","yǒu","shén","me","ài","hào"],[3,3,2,0,4,4],[2,3,2,0,4,4]],
 ["今天我学习中文",["jīn","tiān","wǒ","xué","xí","zhōng","wén"],[1,1,3,2,2,1,2],[1,1,3,2,2,1,2]]
];
export function callToneTarget(text,{fallback=false}={}){
 const raw=String(text??'').normalize('NFC');
 const zh=raw.replace(/[\p{P}\s]/gu,'');
 const row=rows.concat(dayRows,studyRows,conversationRows,courseToneRows,extraCallRows).find(x=>x[0]===zh);
 if(row)return {zh,syllables:Array.from(zh,(han,i)=>({han,py:row[1][i],lexical:row[2][i],expected:row[3][i]}))};
 // Do not infer cross-clause sandhi or pronunciation of unfamiliar characters.
 const composed=!/[,，、。！？!?；;：:]\s*[^,，、。！？!?；;：:\s]/u.test(raw)?composeCallTone(zh):null;
 if(composed)return composed;
 return fallback&&zh.length<=72?{zh,syllables:[],rawOnly:true}:null;
}
// Pedagogical shapes, not measured native speaker pitch or a classifier.
// A non-final third tone is usually low/falling; final third tone can dip and rise.
export function callToneGuide(s,index,count){
 if(s.expected===1)return [3,3,3,3,3];
 if(s.expected===2)return [-3,-2,0,2,3];
 if(s.expected===3)return index===count-1?[1,-2,-3,-1,2]:[0,-1,-2,-3,-3];
 if(s.expected===4)return [3,2,0,-2,-3];
 return null;
}
// Red is reserved for a clear mismatch: all five pitch bins must be present,
// the contour must be large enough to classify, and an alternate tone must fit
// substantially better than the context-adjusted target. Neutral tones and
// unknown surface tones are deliberately never graded.
export function classifyCallTone(syllable,index,count){
 const values=syllable?.shape;
 const expected=syllable?.expected;
 if(![1,2,3,4].includes(expected)||!Array.isArray(values)||values.length!==5||values.some(v=>!Number.isFinite(v)))return 'uncertain';
 const amplitude=Math.max(...values)-Math.min(...values);
 if(amplitude<3)return 'uncertain';
 const distance=tone=>{
  const guide=callToneGuide({expected:tone},index,count);
  if(!guide)return Infinity;
  const mean=guide.reduce((a,b)=>a+b,0)/guide.length;
  return Math.sqrt(guide.reduce((sum,value,i)=>sum+(values[i]-(value-mean))**2,0)/guide.length);
 };
 const targetDistance=distance(expected);
 const alternatives=[1,2,3,4].filter(t=>t!==expected).map(distance).sort((a,b)=>a-b);
 const bestAlternative=alternatives[0];
 if(targetDistance<=1.15)return 'ok';
 // A final third tone can remain low/falling without a full rise. Centered
 // pitch shapes do not contain register evidence to distinguish 3 from 4.
 if(expected===3&&values.every((v,i)=>i===0||v<=values[i-1]+.25))return 'uncertain';
 // A canonical falling/rising contour is ~2.28 semitones RMS from a flat
 // first-tone shape. The generic 2.8 threshold misses that clear contrast.
 // This is a contour candidate, not evidence of correct syllable alignment.
 const monotonic=values.every((v,i)=>i===0||v<=values[i-1]+.25)||values.every((v,i)=>i===0||v>=values[i-1]-.25);
 if(expected===1&&amplitude>=5&&monotonic&&targetDistance>=2&&bestAlternative<=1.15&&targetDistance-bestAlternative>=2)return 'error';
 if(targetDistance>=2.8&&bestAlternative<=1.15&&targetDistance-bestAlternative>=2.1)return 'error';
 return 'uncertain';
}
// Display real pitch from short syllables even without a complete five-bin contour.
export function callSyllableTrace(points,start,end){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end-start<.07||!Array.isArray(points))return null;
 const voiced=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.hz)&&p.hz>0&&p.t>=start&&p.t<end).sort((a,b)=>a.t-b.t);
 if(voiced.length<3||voiced.at(-1).t-voiced[0].t<.025)return null;
 const values=voiced.map(p=>12*Math.log2(p.hz)),sorted=values.slice().sort((a,b)=>a-b),mid=sorted[Math.floor(sorted.length/2)];
 const trace=[];let connected=false;
 for(let i=0;i<voiced.length;i++){
  const p=voiced[i],x=(p.t-start)/(end-start),y=Math.max(-24,Math.min(24,values[i]-mid));
  if(i){if(p.break||p.t-voiced[i-1].t>.035||Math.abs(values[i]-values[i-1])>6)trace.push([x,null]);else connected=true;}
  trace.push([x,y]);
 }
 return connected?trace:null;
}
export function callToneResult(target,analysis,{gradeEligible=false,alignmentVerified=false}={}){
 const measured=analysis?.status==='candidate'&&analysis.syllables?.length===target.syllables.length&&analysis.syllables.every((x,i)=>x.token===target.syllables[i].han);
 const syllables=target.syllables.map((s,i)=>{
  const a=measured?analysis.syllables[i]:null;
  const shape=Array.isArray(a?.contour?.shape)?a.contour.shape.map(v=>Number.isFinite(v)?Math.max(-24,Math.min(24,v)):null):null;
  const trace=a?callSyllableTrace(analysis.points,a.start,a.end):null;
  const candidateGrade=!target.composed?classifyCallTone({...s,shape},i,target.syllables.length):'uncertain';
  // Energy segmentation uses the expected token count; it does not verify phones.
  // Only independently verified acoustic boundaries can authorize a red grade.
  const verified=gradeEligible&&alignmentVerified&&analysis?.boundarySource==='external-acoustic';
  return {...s,guide:callToneGuide(s,i,target.syllables.length),candidateGrade,grade:verified?candidateGrade:'uncertain',shape,trace};
 });
 return {status:syllables.some(s=>s.shape?.some(Number.isFinite)||s.trace?.length)?'measured':'unavailable',phrase:target.zh,syllables,reason:analysis?.status==='candidate'?'insufficient-pitch':analysis?.status||'insufficient-signal',voicedFrames:analysis?.points?.length??0,grade:null,boundaries:alignmentVerified&&analysis?.boundarySource==='external-acoustic'?'verified':'estimated',boundarySource:analysis?.boundarySource??null,canAffectProgress:false};
}

// Compensate for quiet device gain, not pitch. Keep raw diagnostic level separate.
// Never amplify digital silence; low-quality audio still goes through V6 voicing checks.
export function prepareCallToneAudio(samples){
 let peak=0;for(const value of samples){if(!Number.isFinite(value))return {samples,gain:1};peak=Math.max(peak,Math.abs(value))}
 const gain=peak>=.001&&peak<.12?Math.min(16,.12/peak):1;
 return {samples:gain===1?samples:Float32Array.from(samples,v=>v*gain),gain};
}


// ASR timestamps are token emission hints, not verified phoneme boundaries.
export function callToneAnchors(evidence,target,recovery,duration){
 const key=v=>String(v??'').normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 const raw=key(evidence?.text),zh=key(target);
 const tokens=evidence?.tokens,ts=evidence?.timestamps,offset=evidence?.offset;
 if(!raw||!zh||!Array.isArray(tokens)||!Array.isArray(ts)||tokens.length!==Array.from(zh).length||tokens.length!==ts.length||tokens.length>64||!Number.isFinite(offset)||offset<0||!Number.isFinite(duration)||duration<=0)return null;
 if(tokens.some(t=>typeof t!=='string'||!(/^\p{Script=Han}$/u.test(t)))||tokens.join('')!==raw)return null;
 if(raw!==zh){
  const reviewed=new Map([['我式老式','我是老师'],['我式老师','我是老师'],['我是老式','我是老师'],['泥好','你好'],['拟好','你好'],['你号','你好']]);
  if(recovery!=='recovered'||reviewed.get(raw)!==zh)return null;
 }
 const out=ts.map(t=>typeof t==='number'&&Number.isFinite(t)&&t>=0?Math.round((t+offset)*1e6)/1e6:NaN);
 if(out.some((t,i)=>!Number.isFinite(t)||t>=duration||(i>0&&t-out[i-1]<.055)))return null;
 return out;
}
