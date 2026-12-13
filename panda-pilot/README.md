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

Prepare the four pinned runtime files with `node panda-pilot/prepare-call-runtime.mjs` (or pass a directory containing the same files). SHA-256 checks must all pass. Deploy the updated Worker to the existing private pilot without changing its bindings or access data. Then run `node panda-pilot/upload-lesson-one.mjs --call-runtime` with the existing Wrangler authorization: it uploads the four model/runtime dependencies before replacing the two loader scripts. Keep R2 private. On an authenticated browser verify the four assets return 200, the call accepts two consecutive spoken replies, and the unauthenticated runtime returns 401. This does not enable iFLYTEK or change another course.
