# Закрытый пилот Panda Go HSK1

Пилот проверяет вход, выход и выдачу оригинального файла 你好 из первого урока. Действующее приложение публикуется отдельно.

- Worker: `panda-go-hsk1-security-pilot`
- D1: `panda-go-hsk1-pilot-grants`
- R2: `panda-go-hsk1-pilot-private`

В каталоге `panda-pilot` запустите `node --test`. Создайте указанные D1 и R2 в Cloudflare. Публичный доступ к R2 должен быть отключён. Укажите ID новой базы в копии `wrangler.example.jsonc`, затем примените `schema.sql` к этой базе.

Загрузите `panda-pilot/index.html` с ключом `index.html` и оригинальный `assets/lesson1-xiaoxiao-v260/nihao.mp3` с ключом `assets/lesson1-xiaoxiao-v260/nihao.mp3`. Разверните Worker с заполненной конфигурацией.

`node issue-code.mjs` создаёт одноразовый код и SQL для регистрации хеша в D1. Передайте код участнику тестирования приватно. Не добавляйте код или сгенерированный SQL в GitHub.

Проверьте доступ к аудио до входа, воспроизведение после входа, повторное использование кода и доступ после выхода. Для полноценного пилота ещё нужны зависимости первого урока, проверка голосовых API и правила для установленного PWA. Действующий service worker к этому пилоту не подключён, чтобы общие offline-кэши не хранили защищённые материалы.

## Local speech in the private lesson call

The call uses the pinned sherpa-onnx runtime from commit `e4dcdd9af7b690b85a991961773daa5f56628e1d`. The four assets must be prepared and SHA-256 verified before upload; the earlier pilot deploy omitted that step, so the browser fell back to tone-only feedback and did not produce recognized words. Keep the R2 bucket private and preserve the current Worker bindings, D1 data, session policy, voices, and access codes.

For a release, set the Cloudflare build command to `git fetch origin security/panda-go-hsk1-pilot && git checkout FETCH_HEAD && cd panda-pilot && node --test`. Use this deploy command so the runtime binaries are verified and uploaded before the private loaders and Worker are published:

```sh
cd panda-pilot && sed -i s/REPLACE_WITH_REAL_DATABASE_ID/14723bc1-f271-412e-a172-bc4ac19abcff/ wrangler.example.jsonc && npm exec -y --package=wrangler@4.173.1 -- sh -c 'node prepare-call-runtime.mjs && node upload-lesson-one.mjs --call-runtime && node upload-lesson-one.mjs --call-art && wrangler r2 object put panda-go-hsk1-pilot-private/index.html --remote --file index.html && wrangler deploy -c wrangler.example.jsonc'
```

After release, verify the four runtime assets return 200 after login, the call recognizes two consecutive spoken replies, and the same runtime URLs return 401 without a session. This does not enable iFLYTEK or change another course.
