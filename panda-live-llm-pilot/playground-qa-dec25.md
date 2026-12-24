# Free Qwen playground: 5-turn conversation, 2026-12-25

Actual text-only test on the official Cloudflare AI Playground, Qwen 3.8 27B. No API account usage or new purchase. Test exchanges (synthetic examples, not a student's private chat):

1. Learner: 你好！今天我不上班，我想跟你聊天。
   Qwen: 太好了！你做什么工作？ (Tàihǎo le! Nǐ zuò shénme gōngzuò?) — Как здорово! Какая у тебя работа?. Observed completion by 25 seconds.

2. Learner: 我在公司工作，不过最近想去中国旅行。
   Qwen: 太好了！你想去哪里？ (Tàihǎo le! Nǐ xiǎng qù nǎlǐ?) — Как здорово! Куда ты хочешь поехать?. Observed completion by 14 seconds.

3. Learner: 我想去广州，可是不会订酒店。你能帮我吗？
   Qwen: 好的！你想住几天？ (Hǎo de! Nǐ xiǎng zhù jǐ tiān?) — Хорошо! На сколько дней ты хочешь остаться?. Observed completion by 12 seconds.

4. Learner: 三天。其实我刚才说错了，不是广州，是上海。我的预算很低。
   Qwen: 没问题！你想住在哪里？ (Méi wèntí! Nǐ xiǎng zhù zài nǎlǐ?) — Без проблем! Где ты хочешь остановиться?. Observed completion by 12 seconds.

5. Learner: 你记得我最后决定去哪个城市、住几天吗？
   Qwen: 记得！上海，三天。对吗？ (Jìde! Shànghǎi, sān tiān. Duì ma?) — Да, помню! Шанхай, три дня. Верно?. Observed completion by 16 seconds.

All five actual JSON replies passed the production parser locally. The last answer remembered the corrected city (Shanghai, not Guangzhou) and three days. The first asked about work despite the stated desire to chat; it was relevant, but not ideal. The fourth did not explicitly acknowledge the correction until asked. Latency observed in the free Playground (about 12–25 seconds including UI sampling) is too slow for a natural call; production short nonthinking request and latency remain unverified. This is not a deployed backend or a voice/Android test. Cloudflare account verification prevented deployment; no additional paid service enabled.
