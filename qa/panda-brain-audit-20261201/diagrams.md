## Образовательный цикл

```mermaid
flowchart TD
talk["Разговор"] --> sense["Смысл и контекст"]
sense --> rule["Объяснить проверенную ошибку"]
rule --> recall["Самостоятельно исправить"]
recall --> transfer["Новое предложение"]
transfer --> review["Повторение с согласия"]
review --> talk
```

## Логика разговора

```mermaid
flowchart TD
input["Реплика"] --> routing{"Намерение"}
routing -->|"Ответ"| slots["Сопоставить слоты"]
routing -->|"Вопрос"| answer["Ответить и вернуть цель"]
routing -->|"Смена темы"| switchTopic["Сохранить текущую цель"]
slots --> next["Следующий вопрос"]
```

## Дерево решений

```mermaid
flowchart TD
input["Текст или гипотеза ASR"] --> reliable{"Подтверждён текст?"}
reliable -->|"Нет"| verify["Подтвердить текст"]
reliable -->|"Да"| meaning{"Один смысл?"}
meaning -->|"Нет"| clarify["Уточнить"]
meaning -->|"Да"| response["Учебная реакция"]
```

## Контекст и память

```mermaid
flowchart TD
utterance["Факт с источником"] --> role{"Ролевая реплика?"}
role -->|"Да"| roleplay["Память миссии"]
role -->|"Нет"| session["Контекст звонка"]
session --> consent{"Согласие на эту цель?"}
consent -->|"Да"| personal["Локальные данные персонажа"]
personal --> erase["Удалить по назначению"]
```

## Исправление ошибок

```mermaid
flowchart TD
meaning["Подтверждённая реплика"] --> proof{"Проверенная учебная ошибка?"}
proof -->|"Нет"| keep["Продолжить разговор"]
proof -->|"Да"| explain["Объяснить правило на примере"]
explain --> attempt["Дать ученику исправить"]
attempt --> transfer["Проверить другое предложение"]
```

## Архитектура Panda Brain 2.0

```mermaid
flowchart TD
standard["Panda AI"] --> core["Общий контракт реплики"]
street["Panda Street"] --> core
speech["ASR и акустика"] --> core
core --> decide["Смысл, грамматика и контекст"]
decide --> dialogue["Диалог, эмоции и сложность"]
decide --> teacher["Исправление, перенос и повторение"]
decide --> memory["Контекст и память с согласиями"]
```
