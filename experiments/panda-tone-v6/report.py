"""Build the standalone Russian report from measured V6 data."""
import argparse
import base64
import csv
import io
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


def read_rows(root, name):
    with (root / name).open() as file:
        return list(csv.DictReader(file))


def plot_image(figure, alt):
    output = io.BytesIO()
    figure.savefig(output, format="png", dpi=150, bbox_inches="tight")
    plt.close(figure)
    encoded = base64.b64encode(output.getvalue()).decode("ascii")
    return f'<img alt="{alt}" src="data:image/png;base64,{encoded}">'


def separation(correct, incorrect):
    if not correct or not incorrect:
        return None
    left = np.sort(correct)
    right = np.array(incorrect)
    wins = np.searchsorted(left, right, side="left")
    ties = np.searchsorted(left, right, side="right") - wins
    return float(np.mean(wins + .5 * ties) / len(left))


def group(rows, key, correct_value):
    labels = {True: [], False: []}
    counts = {True: 0, False: 0}
    for row in rows:
        if row[key] not in ("0", "1"):
            continue
        correct = row[key] == correct_value
        counts[correct] += 1
        if row["distance"]:
            labels[correct].append(float(row["distance"]))
    return counts, labels


def label_table(title, counts, groups):
    value = separation(groups[True], groups[False])
    auc = f"{value:.3f}" if value is not None else "нет данных"
    return (f"<tr><td>{title}</td><td>{len(groups[True])} / {counts[True]}</td>"
            f"<td>{len(groups[False])} / {counts[False]}</td><td>{auc}</td></tr>")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data", type=Path)
    parser.add_argument("report", type=Path)
    args = parser.parse_args()
    recordings = read_rows(args.data, "recordings.csv")
    syllables = read_rows(args.data, "syllables.csv")
    contrasts = read_rows(args.data, "controlled-contrasts.csv")
    boundaries = read_rows(args.data, "ldc-boundaries.csv")
    examples = json.loads((args.data / "examples.json").read_text())
    plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False})

    total = {k: sum(int(row[k]) for row in recordings) for k in ("eligible", "matched", "within1", "gross")}
    speaker_count = len({row["speaker"] for row in recordings})
    ref_count = len({row["reference"] for row in recordings})
    segmented_count = sum(row["status"] == "candidate" for row in recordings)
    clean = [row for row in syllables if row["consonant"] == row["vowel"] == "1"]
    actual_counts, actual_groups = group(syllables, "tone", "1")
    clean_counts, clean_groups = group(clean, "tone", "1")
    contrast_counts, contrast_groups = group(contrasts, "expected_match", "1")

    fig, ax = plt.subplots(figsize=(8, 3.2))
    rates = [int(row["matched"]) / int(row["eligible"]) * 100 for row in recordings if int(row["eligible"])]
    ax.hist(rates, bins=np.linspace(0, 100, 21), color="#22715b", edgecolor="white")
    ax.set(xlabel="Доля совпавших по времени кадров Praat, %", ylabel="Записи", xlim=(0, 100))
    coverage_plot = plot_image(fig, "Покрытие F0 по отдельным записям OMPAL")

    fig, axes = plt.subplots(len(examples), 1, figsize=(8, 2.5 * len(examples)), squeeze=False)
    for subplot, example in zip(axes.flat, examples):
        for segment in example["syllables"]:
            subplot.axvline(segment["end"], color="#999999", lw=.7)
        if example["praat"]:
            times, hz = zip(*example["praat"])
            subplot.scatter(times, hz, s=7, color="#22715b", label="Praat AC с подтверждением CC")
        points = example["points"]
        subplot.scatter([p["t"] for p in points], [p["hz"] for p in points], s=8,
                        marker="+", color="#d2522d", label="Panda V6 / F0 V5")
        subplot.set(title=f'Запись {example["clip"]}', xlabel="Время, с", ylabel="F0, Гц")
    axes.flat[0].legend(loc="best", fontsize=8)
    pitch_plot = plot_image(fig, "Измеренные точки F0 и предполагаемые границы слогов")

    fig, axes = plt.subplots(1, 2, figsize=(8.5, 3.4), sharey=True)
    for ax, groups, title in zip(axes, (actual_groups, contrast_groups), ("OMPAL", "Контролируемая подмена тона")):
        for label, color, correct in (("совпадает", "#22715b", True), ("ошибка", "#d2522d", False)):
            values = sorted(groups[correct])
            if values:
                ax.step(values, np.arange(1, len(values) + 1) / len(values), where="post", color=color, label=label)
        ax.set(title=title, xlabel="Расхождение контура, полутоны", ylim=(0, 1.03))
        ax.legend(fontsize=8)
    axes[0].set(ylabel="Доля измерений")
    separation_plot = plot_image(fig, "Распределения расхождений для правильных и ошибочных тонов")

    fig, ax = plt.subplots(figsize=(8, 3.2))
    candidate_ms = np.array([(float(row["candidate"]) - float(row["labeled"])) * 1000 for row in boundaries])
    equal_ms = np.array([(float(row["equal_time"]) - float(row["labeled"])) * 1000 for row in boundaries])
    indices = np.arange(1, len(boundaries) + 1)
    ax.axhline(0, color="#aaaaaa", lw=1)
    ax.plot(indices, candidate_ms, "o-", color="#22715b", label="V6")
    ax.plot(indices, equal_ms, "s--", color="#6f617e", label="Равные интервалы")
    ax.set(xticks=indices, xlabel="Номер слога перед границей", ylabel="Сдвиг относительно LDC, мс")
    ax.legend()
    boundary_plot = plot_image(fig, "Погрешность временных границ на опубликованном примере LDC")

    unknown = len(syllables) - sum(actual_counts.values())
    def percent(n, d):
        return f"{100 * n / d:.2f}%" if d else "нет данных"

    report = f"""<!doctype html>
<html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Panda Tone Validator V6 — проверка</title>
<style>
body{{margin:36px auto;padding:0 18px;max-width:870px;background:#fbfbf8;color:#172821;font:16px/1.55 system-ui,sans-serif}}
h1,h2{{line-height:1.16}}h2{{margin-top:2em}}img{{width:100%;height:auto}}table{{width:100%;border-collapse:collapse}}
th,td{{border-bottom:1px solid #ccc;padding:.45em;text-align:left}}blockquote{{border-left:4px solid #d2522d;padding-left:1em;margin-left:0}}
code{{overflow-wrap:anywhere}}a{{color:#17624d}}
</style>
<h1>Panda Tone Validator V6</h1>
<p>29 ноября 2026 · Проверка исследовательского прототипа Panda Go</p>
<blockquote>Отдельная тестовая версия не опубликована. Точность границ ещё не подтверждена
на корпусе с ручными временными метками. Расхождение двух контуров пока остаётся диагностическим показателем.</blockquote>
<h2>Независимая выборка</h2>
<p>{len(recordings)} уникальных записей из OMPAL от {speaker_count} учащихся с французским родным языком
и {ref_count} однопромптовых записей носителей в роли эталонов. Отбор сделан по фиксированному хешу
идентификаторов. Дикторы из ранее просмотренного раздела test_1 исключены. Повторы проверены
по SHA-256 декодированного PCM. Настройки заморожены до подсчёта экспертного сравнения.
Границы-кандидаты построены для {segmented_count} записей из {len(recordings)}. Две записи длиннее
20 секунд выходят за пределы текущего диагностического режима и учтены в исходной выборке.</p>
<h2>Измерения F0 против Praat</h2>
<p>Моно PCM 24 кГц. Сравнивались совпадающие по времени кадры с допуском 5,1 мс.
Контрольная точка Praat включалась, если AC и CC согласовались в пределах полутона
(шаг 10 мс, 65–550 Гц). Это сравнение на согласованном подмножестве кадров,
поэтому оно не измеряет ложные срабатывания на тишине или согласных.</p>
<table><thead><tr><th>Показатель</th><th>Кадры</th><th>Доля</th></tr></thead><tbody>
<tr><td>Совпали по времени</td><td>{total['matched']} / {total['eligible']}</td><td>{percent(total['matched'],total['eligible'])}</td></tr>
<tr><td>Ошибка не более полутона</td><td>{total['within1']} / {total['eligible']}</td><td>{percent(total['within1'],total['eligible'])}</td></tr>
<tr><td>Ошибка более шести полутонов</td><td>{total['gross']} / {total['matched']}</td><td>{percent(total['gross'],total['matched'])}</td></tr>
</tbody></table>
{coverage_plot}
{pitch_plot}
<p>Три примера взяты первыми в фиксированной выборке. Серые линии показывают предполагаемые границы V6.
Графики построены по измеренным точкам в герцах.</p>
<h2>Послоговое сравнение с экспертной разметкой</h2>
<p>Для каждой пары одинаковых фраз сравнивались измеренные медианы F0 в пяти временных интервалах
звонкой части слога. Медиана каждого слога вычитается для сопоставления голосов разной высоты,
поэтому метрика теряет часть информации о регистре тона. Пустые интервалы остаются пропусками.
Для утверждённых учебных фраз используется словарь контекстных тонов, включая 你好, 一 и 不.
Сравнение воздерживается на размеченном нейтральном тоне и при неоднозначном контексте.
В OMPAL сравниваются два наблюдаемых контура одной фразы.</p>
<table><thead><tr><th>Набор</th><th>Правильные с измерением / всего</th>
<th>Ошибочные с измерением / всего</th><th>ROC AUC</th></tr></thead><tbody>
{label_table('OMPAL, все двоичные отметки тона', actual_counts, actual_groups)}
{label_table('OMPAL, согласная и гласная отмечены верными', clean_counts, clean_groups)}
{label_table('Tone Perfect, контролируемая подмена', contrast_counts, contrast_groups)}
</tbody></table>
<p>AUC вычислена среди доступных сравнений. 0,5 соответствует случайному ранжированию, 1,0 — полному разделению.
Из-за пропусков показатель следует читать вместе с покрытием обеих групп. Исключено отметок OMPAL
без двоичного значения: {unknown}. Контролируемая подмена использует реальные слоги с совпадающим
звуковым составом и альтернативным записанным тоном. Эти пары могут использовать одну запись несколько раз
и не входят в 600 независимых записей OMPAL.</p>
{separation_plot}
<h2>Проверка границ слогов</h2>
<p>Открытый пример LDC2015S05 даёт {len(boundaries)} внутренних границ. Средняя абсолютная ошибка V6
{np.mean(abs(candidate_ms)):.1f} мс, у деления на равные интервалы {np.mean(abs(equal_ms)):.1f} мс.
В пределах 20 мс совпало {int(np.sum(abs(candidate_ms) <= 20))} из {len(boundaries)}, максимальный сдвиг
{np.max(abs(candidate_ms)):.1f} мс. Одной фразы недостаточно, чтобы оценить точность на уровне курса.
OMPAL даёт метки правильности, но без ручного времени каждого слога.</p>
{boundary_plot}
<h2>Что блокирует публикацию</h2>
<ol><li>Проверить принудительное выравнивание с моделью китайских фонем на независимой ручной разметке,
включая пропуски, повторы, слитные гласные и длинные паузы. Текущий алгоритм делит сигнал по известному
числу слогов и не определяет, какие слоги реально были произнесены. В проверенной фразе несколько первых
переходов смещены вправо, а средняя ошибка выше, чем у равных интервалов.</li>
<li>Проверить варианты третьего тона и нейтрального тона на нескольких носителях, затем зафиксировать
правила воздержания на отдельной выборке. Добавить намеренно произнесённые ошибки внутри фраз и записи
русскоязычных учеников.</li>
<li>После акустической проверки выполнить мобильную проверку микрофона и регрессию утверждённого интерфейса.</li></ol>
<h2>Воспроизводимость</h2>
<p>Premium V5 <code>1b9f396c1e42a82e402462baff0884450b8eb29f</code>. Исследование V5
<a href="https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/299">PR №299</a>.
Корпуса: <a href="https://github.com/phantomhsieh/OMPAL-corpus">OMPAL</a> (<code>98df343</code>),
<a href="https://github.com/jacqueline-1929/mandarin_tone_trainer">зеркало Tone Perfect</a> (<code>8477f95</code>),
<a href="https://catalog.ldc.upenn.edu/LDC2015S05">публичный пример LDC2015S05</a>.
Среда Praat/Parselmouth 0.4.7. Записи не включены в отчёт.
<a href="https://github.com/trommelschlager-ai/chinese-coach-pwa/pull/302">Черновой PR V6 №302</a>.
Целевые тесты V6 прошли. В старых тестах экспериментального интерфейса V0.1 остались два
несовпадения с текущим кодом Premium. Интерфейс урока и звук в V6 не менялись.</p></html>"""
    args.report.write_text(report, encoding="utf-8")


if __name__ == "__main__":
    main()
