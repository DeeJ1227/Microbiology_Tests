from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import datetime
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

from pypdf import PdfReader


PROJECT_ROOT = Path(__file__).resolve().parents[1]
QUESTION_BANK_PATH = PROJECT_ROOT / "public" / "question-bank.json"
PAST_EXAMS_DIR = PROJECT_ROOT / "tests"
OUTPUT_PATH = PROJECT_ROOT / "public" / "past-exams.json"
REPORT_PATH = PROJECT_ROOT / "tests" / "past-exams-match-report.md"
OPTION_KEYS = ("A", "B", "C", "D")


@dataclass
class CandidateScore:
    overall: float
    stem_ratio: float
    option_ratio: float
    exact_option_hits: int
    candidate: dict[str, Any]


def main() -> None:
    bank = json.loads(QUESTION_BANK_PATH.read_text(encoding="utf-8"))
    bank_questions = prepare_bank_questions(bank["questions"])
    exams = []
    report_lines = [
        "# Past Exam Match Report",
        "",
        f"Question bank source: `{QUESTION_BANK_PATH.name}`",
        "",
    ]

    for pdf_path in sorted(PAST_EXAMS_DIR.glob("*.pdf")):
        if pdf_path.name == OUTPUT_PATH.name:
            continue

        extracted_questions = extract_exam_questions(pdf_path)
        matched_questions = []
        exam_summary = {
            "totalQuestions": len(extracted_questions),
            "autoFilled": 0,
            "exactMatches": 0,
            "highMatches": 0,
            "reviewMatches": 0,
            "unmatched": 0,
        }
        unmatched_rows: list[str] = []

        for exam_question in extracted_questions:
            match = find_best_match(exam_question, bank_questions)
            enriched_question = build_exam_question(exam_question, match)
            matched_questions.append(enriched_question)

            match_type = enriched_question["match"]["type"]
            if enriched_question.get("answerKey"):
                exam_summary["autoFilled"] += 1
            if match_type == "exact":
                exam_summary["exactMatches"] += 1
            elif match_type == "high":
                exam_summary["highMatches"] += 1
            elif match_type == "review":
                exam_summary["reviewMatches"] += 1
            else:
                exam_summary["unmatched"] += 1

            if not enriched_question.get("answerKey"):
                unmatched_rows.append(
                    f"- Q{enriched_question['number']}: {enriched_question['prompt']}"
                )

        exams.append(
            {
                "id": build_exam_id(pdf_path),
                "title": pdf_path.stem,
                "sourcePdf": pdf_path.name,
                "summary": exam_summary,
                "questions": matched_questions,
            }
        )

        report_lines.extend(
            [
                f"## {pdf_path.name}",
                "",
                f"- Total questions: {exam_summary['totalQuestions']}",
                f"- Auto-filled with known answer/explanation: {exam_summary['autoFilled']}",
                f"- Exact matches: {exam_summary['exactMatches']}",
                f"- High-confidence fuzzy matches: {exam_summary['highMatches']}",
                f"- Review-only matches: {exam_summary['reviewMatches']}",
                f"- Still needs API/manual work: {exam_summary['unmatched']}",
                "",
            ]
        )

        if unmatched_rows:
            report_lines.append("### Questions Still Missing Answers")
            report_lines.append("")
            report_lines.extend(unmatched_rows)
            report_lines.append("")

    payload = {
        "generatedAt": datetime.now().isoformat(),
        "sourceQuestionBank": QUESTION_BANK_PATH.name,
        "exams": exams,
    }

    OUTPUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    REPORT_PATH.write_text("\n".join(report_lines) + "\n", encoding="utf-8")

    total_questions = sum(exam["summary"]["totalQuestions"] for exam in exams)
    total_filled = sum(exam["summary"]["autoFilled"] for exam in exams)
    total_unmatched = sum(exam["summary"]["unmatched"] for exam in exams)
    print(
        f"Generated {OUTPUT_PATH} with {len(exams)} exams, "
        f"{total_filled}/{total_questions} questions auto-filled, "
        f"{total_unmatched} still unmatched."
    )
    print(f"Report written to {REPORT_PATH}.")


def prepare_bank_questions(questions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    prepared = []
    for question in questions:
        prepared.append(
            {
                **question,
                "normPrompt": normalize_text(question["prompt"]),
                "normOptions": {
                    option["key"]: normalize_text(option["text"])
                    for option in question["options"]
                },
            }
        )
    return prepared


def extract_exam_questions(pdf_path: Path) -> list[dict[str, Any]]:
    reader = PdfReader(str(pdf_path))
    raw_text = "\n".join((page.extract_text() or "") for page in reader.pages)
    cleaned_text = collapse_whitespace(replace_ligatures(raw_text))
    markers = list(re.finditer(r"(?<![A-Za-z])(\d{1,2})\)\s", cleaned_text))
    questions: list[dict[str, Any]] = []

    for index, marker in enumerate(markers):
        start = marker.start()
        end = markers[index + 1].start() if index + 1 < len(markers) else len(cleaned_text)
        segment = cleaned_text[start:end].strip()
        parsed = parse_exam_question_segment(segment)
        if parsed:
            questions.append(parsed)

    return questions


def parse_exam_question_segment(segment: str) -> dict[str, Any] | None:
    number_match = re.match(r"(\d{1,2})\)\s*", segment)
    if not number_match:
        return None

    option_matches = list(re.finditer(r"([A-D])\)\s*", segment))
    if len(option_matches) < 4:
        return None

    number = int(number_match.group(1))
    stem = segment[number_match.end() : option_matches[0].start()].strip()
    options = []

    for index, match in enumerate(option_matches[:4]):
        key = match.group(1)
        start = match.end()
        end = (
            option_matches[index + 1].start()
            if index + 1 < len(option_matches[:4])
            else len(segment)
        )
        text = segment[start:end].strip()
        options.append({"key": key, "text": text})

    return {
        "number": number,
        "prompt": stem,
        "options": options,
        "normPrompt": normalize_text(stem),
        "normOptions": {option["key"]: normalize_text(option["text"]) for option in options},
    }


def find_best_match(
    exam_question: dict[str, Any],
    bank_questions: list[dict[str, Any]],
) -> CandidateScore | None:
    exact_candidates = [
        question
        for question in bank_questions
        if question["normPrompt"] == exam_question["normPrompt"]
    ]

    if exact_candidates:
        best_exact = max(
            (score_candidate(exam_question, candidate) for candidate in exact_candidates),
            key=lambda item: item.overall,
        )
        return best_exact

    best_match: CandidateScore | None = None
    for candidate in bank_questions:
        score = score_candidate(exam_question, candidate)
        if best_match is None or score.overall > best_match.overall:
            best_match = score

    return best_match


def score_candidate(
    exam_question: dict[str, Any],
    candidate: dict[str, Any],
) -> CandidateScore:
    stem_ratio = SequenceMatcher(
        None,
        exam_question["normPrompt"],
        candidate["normPrompt"],
    ).ratio()

    option_ratios = []
    exact_option_hits = 0
    for key in OPTION_KEYS:
        exam_option = exam_question["normOptions"].get(key, "")
        candidate_option = candidate["normOptions"].get(key, "")
        ratio = SequenceMatcher(None, exam_option, candidate_option).ratio()
        option_ratios.append(ratio)
        if ratio >= 0.98:
            exact_option_hits += 1

    option_ratio = sum(option_ratios) / len(option_ratios)
    overall = stem_ratio * 0.82 + option_ratio * 0.18
    return CandidateScore(
        overall=overall,
        stem_ratio=stem_ratio,
        option_ratio=option_ratio,
        exact_option_hits=exact_option_hits,
        candidate=candidate,
    )


def build_exam_question(
    exam_question: dict[str, Any],
    match: CandidateScore | None,
) -> dict[str, Any]:
    result = {
        "number": exam_question["number"],
        "prompt": exam_question["prompt"],
        "options": exam_question["options"],
        "answerKey": None,
        "aiExplanation": None,
        "match": {
            "type": "none",
            "score": 0.0,
            "stemRatio": 0.0,
            "optionRatio": 0.0,
            "sourceQuestionId": None,
            "sourceChapterId": None,
        },
    }

    if not match:
        return result

    source = match.candidate
    match_type = classify_match(exam_question, match)
    result["match"] = {
        "type": match_type,
        "score": round(match.overall, 4),
        "stemRatio": round(match.stem_ratio, 4),
        "optionRatio": round(match.option_ratio, 4),
        "sourceQuestionId": source["id"],
        "sourceChapterId": source["chapterId"],
    }

    if match_type in {"exact", "high"}:
        result["answerKey"] = source["answerKey"]
        result["aiExplanation"] = source.get("aiExplanation")

    return result


def classify_match(exam_question: dict[str, Any], match: CandidateScore) -> str:
    if (
        exam_question["normPrompt"] == match.candidate["normPrompt"]
        and match.option_ratio >= 0.82
    ):
        return "exact"

    if (
        match.stem_ratio >= 0.9
        and match.option_ratio >= 0.7
        and match.exact_option_hits >= 2
    ):
        return "high"

    if match.stem_ratio >= 0.82 and match.option_ratio >= 0.55:
        return "review"

    return "none"


def build_exam_id(pdf_path: Path) -> str:
    digits = re.findall(r"\d+", pdf_path.stem)
    if digits:
        return f"midterm-{digits[0]}"

    text = pdf_path.stem.lower()
    text = re.sub(r"\s+", "-", text)
    text = re.sub(r"[^0-9a-z-]+", "", text)
    return text or "midterm-unknown"


def normalize_text(text: str) -> str:
    cleaned = replace_ligatures(text)
    cleaned = cleaned.lower().replace("____", " ")
    cleaned = re.sub(r"\s+", " ", cleaned)
    cleaned = re.sub(r"[^a-z0-9 ]+", "", cleaned)
    return cleaned.strip()


def collapse_whitespace(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def replace_ligatures(text: str) -> str:
    return (
        text.replace("\ufb01", "fi")
        .replace("\ufb02", "fl")
        .replace("ß", "b")
        .replace("", "D")
        .replace("₂", "2")
    )


if __name__ == "__main__":
    main()
