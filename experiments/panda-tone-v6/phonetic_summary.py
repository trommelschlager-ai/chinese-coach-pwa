"""Compare the same OMPAL labels and LDC boundaries before and after MFA."""
import argparse
import json
from pathlib import Path

import numpy as np

from report import group, plot_image, plt, read_rows, separation


def statistics(rows):
    counts, groups = group(rows, "tone", "1")
    return {
        "correct": counts[True],
        "incorrect": counts[False],
        "measured_correct": len(groups[True]),
        "measured_incorrect": len(groups[False]),
        "auc": separation(groups[True], groups[False])
    }


def utterance_metrics(root, name):
    rows = read_rows(root, name)
    return {row["clip"]: row for row in rows}


def syllable_metrics(root, name):
    rows = read_rows(root, name)
    return {(row["clip"], row["index"]): row for row in rows}


def boundary_statistics(rows, column):
    errors = [abs(float(row[column]) - float(row["labeled"])) * 1000 for row in rows]
    return {
        "boundaries": len(errors),
        "mean_absolute_ms": float(np.mean(errors)),
        "median_absolute_ms": float(np.median(errors)),
        "max_absolute_ms": max(errors),
        "within_20_ms": sum(error <= 20 for error in errors)
    }


def summarize(previous, current):
    original = syllable_metrics(previous, "syllables.csv")
    acoustic = syllable_metrics(current, "phonetic-syllables.csv")
    if original.keys() != acoustic.keys() or any(original[k]["tone"] != acoustic[k]["tone"] for k in original):
        raise ValueError("OMPAL syllables must match the original benchmark")
    common = [key for key in original if original[key]["distance"] and acoustic[key]["distance"]]
    original_clips = utterance_metrics(previous, "recordings.csv")
    new_clips = utterance_metrics(current, "phonetic-recordings.csv")
    if original_clips.keys() != new_clips.keys():
        raise ValueError("OMPAL recordings must match the original benchmark")
    old_ldc = read_rows(previous, "ldc-boundaries.csv")
    new_ldc = read_rows(current, "phonetic-ldc.csv")
    if [(row["after_index"], row["labeled"]) for row in old_ldc] != [
        (row["after_index"], row["labeled"]) for row in new_ldc
    ]:
        raise ValueError("LDC boundary labels must match")
    return {
        "recordings": len(new_clips),
        "speakers": len({row["speaker"] for row in new_clips.values()}),
        "mfa_boundaries_available": sum(row["status"] == "candidate" for row in new_clips.values()),
        "mfa_attempt_and_reference_aligned": sum(row["comparison"] == "candidate" for row in new_clips.values()),
        "all": {"energy": statistics(original.values()), "mfa": statistics(acoustic.values())},
        "paired": {
            "energy": statistics(original[key] for key in common),
            "mfa": statistics(acoustic[key] for key in common)
        },
        "ldc": {
            "equal_time": boundary_statistics(old_ldc, "equal_time"),
            "energy": boundary_statistics(old_ldc, "candidate"),
            "mfa": boundary_statistics(new_ldc, "candidate")
        }
    }


def write_report(output, previous, current, report):
    old = read_rows(previous, "ldc-boundaries.csv")
    new = read_rows(current, "phonetic-ldc.csv")
    figure, axis = plt.subplots(figsize=(8, 3.5))
    for source, key, name in ((old, "equal_time", "Равные интервалы"),
                              (old, "candidate", "V6 по энергии"),
                              (new, "candidate", "V6 с MFA")):
        values = [1000 * (float(row[key]) - float(row["labeled"])) for row in source]
        indices = [int(row["after_index"]) for row in source]
        axis.plot(indices, values, "o-", label=name)
    axis.axhline(0, color="gray", linewidth=.8)
    axis.set(xticks=indices, xlabel="Номер границы", ylabel="Смещение, мс")
    axis.legend()
    graph = plot_image(figure, "Смещение десяти границ относительно фонетической разметки LDC")
    boundary_rows = ""
    for method, title in (("equal_time", "Равные интервалы"), ("energy", "V6 по энергии"), ("mfa", "V6 с MFA")):
        m = report["ldc"][method]
        boundary_rows += (f"<tr><td>{title}</td><td>{m['mean_absolute_ms']:.1f}</td>"
                          f"<td>{m['max_absolute_ms']:.1f}</td>"
                          f"<td>{m['within_20_ms']} / {m['boundaries']}</td></tr>")
    tone_rows = ""
    for key, subset in (("all", "Все доступные"), ("paired", "Измерены обоими методами")):
        for method, title in (("energy", "V6 по энергии"), ("mfa", "V6 с MFA")):
            m = report[key][method]
            auc = f"{m['auc']:.3f}" if m["auc"] is not None else "нет данных"
            tone_rows += (f"<tr><td>{subset}</td><td>{title}</td><td>{m['measured_correct']} / {m['correct']}</td>"
                          f"<td>{m['measured_incorrect']} / {m['incorrect']}</td><td>{auc}</td></tr>")
    output.write_text(f"""<!doctype html>
<html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Panda Tone V6 · проверка выравнивания по фонемам</title>
<style>
body{{font:16px/1.55 system-ui,sans-serif;max-width:900px;margin:38px auto;padding:0 18px;color:#203329;background:#fafbf8}}
h1,h2{{line-height:1.16}}img{{width:100%;height:auto}}table{{width:100%;border-collapse:collapse}}th,td{{text-align:left;border-bottom:1px solid #bbb;padding:.45em}}
</style>
<h1>Panda Tone V6 · проверка выравнивания по фонемам</h1>
<p>29 ноября 2026. Повторный прогон исследовательского прототипа.</p>
<h2>Границы слогов</h2>
<p>Сравнение с опубликованным примером LDC2015S05. Одна фраза, десять внутренних границ.
Границы MFA берутся из интервалов отдельных иероглифов. График показывает измеренные расхождения.</p>
<table><thead><tr><th>Метод</th><th>Средняя абсолютная ошибка, мс</th><th>Максимум, мс</th>
<th>В пределах 20 мс</th></tr></thead><tbody>{boundary_rows}</tbody></table>
{graph}
<h2>Сравнение с экспертной разметкой тонов</h2>
<p>{report['recordings']} записей от {report['speakers']} учащихся OMPAL из исходного эксперимента V6.
Границы доступны для {report['mfa_boundaries_available']} записей. В {report['mfa_attempt_and_reference_aligned']}
случаях доступны границы и ученика, и эталона. Использовался прежний расчёт F0 и расхождения формы контура.
Сравнение на общем подмножестве отделяет эффект границ от эффекта изменения покрытия.</p>
<table><thead><tr><th>Выборка</th><th>Метод</th><th>Верные с измерением / всего</th><th>Ошибочные с измерением / всего</th>
<th>ROC AUC</th></tr></thead><tbody>{tone_rows}</tbody></table>
<h2>Ограничения</h2>
<p>OMPAL даёт экспертные оценки тонов без ручных временных меток. Это повтор той же выборки,
поэтому для подтверждения результата нужен новый набор дикторов. Одна фраза LDC показывает локальную
точность границ. При пропусках, заменах и повторах принудительное выравнивание всё равно может
поставить метку ожидаемого слога. Это подтвердилось в двух контрольных вариантах LDC:
после удаления и после удвоения слога 就 (0,7725–0,9225 с) модель вернула все 11 меток исходной фразы.
Эти примеры получены монтажом исходного WAV и не входят в 600 записей OMPAL.
Для обратной связи ученику нужна отдельная проверка произнесённого текста
и новая независимая проверка тонов. Исследовательский режим не выставляет учебных оценок.</p>
<p>Источники: <a href="https://github.com/phantomhsieh/OMPAL-corpus">OMPAL</a>,
<a href="https://catalog.ldc.upenn.edu/LDC2015S05">LDC2015S05</a>,
<a href="https://mfa-models.readthedocs.io/en/latest/acoustic/Mandarin/Mandarin%20MFA%20acoustic%20model%20v3_0_0.html">Mandarin MFA v3.0.0</a>.</p>
</html>""", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("previous", type=Path)
    parser.add_argument("current", type=Path)
    parser.add_argument("--html", type=Path)
    args = parser.parse_args()
    report = summarize(args.previous, args.current)
    if args.html:
        write_report(args.html, args.previous, args.current, report)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
