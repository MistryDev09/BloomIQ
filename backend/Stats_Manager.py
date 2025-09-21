from collections import Counter, defaultdict
import json
from typing import List, Dict, Any, Tuple


class StatsManager:
    def __init__(self):
        self.stats = {}



    def get_pie_chart_data(self, questions: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], int]:
        # Optional: restrict to known categories (if you want to filter unknowns)
        allowed = {"Evaluation", "Synthesis", "Analysis", "Application", "Comprehension", "Knowledge"}

        category_marks = defaultdict(int)

        for q in questions:
            label = q.get("label")
            if not label:
                continue  # skip unlabeled questions
            # If you want to filter to your taxonomy only:
            # if label not in allowed: continue

            raw_mark = q.get("mark", 0)

            # Robust coercion: None, "", "7", 7.0 → int or 0
            try:
                mark = int(raw_mark)
            except (TypeError, ValueError):
                mark = 0

            # Optional: prevent negative marks from skewing totals
            if mark < 0:
                mark = 0

            print(label, mark)

            category_marks[label] += mark

        print(category_marks)
        total_marks = sum(category_marks.values())

        pie_data = []
        for category, marks in category_marks.items():
            pct = (marks / total_marks * 100.0) if total_marks > 0 else 0.0
            pie_data.append({
                "category": category,
                "marks": marks,
                "percentage": round(pct, 2)
            })

        # Sort once, outside the loop
        pie_data.sort(key=lambda x: x["marks"], reverse=True)

        return pie_data, total_marks

    def get_statistics(self, questions, document_id):
        total_questions = len(questions)
        errors = 0
        skipped = 0  # your schema doesn't include 'skipped'; keep for shape parity
        valid_questions = 0

        flag_counts = Counter()  # -1=unclassified, 0=classified, 1=reviewed
        category_counts = Counter()
        confidence_scores: List[float] = []
        marks: List[int] = []
        mark_distribution = Counter()


        '''return the highest confidence score from classifications or based on label'''
        def top_conf(classifications, label=0):
            if not classifications:
                return None
            return classifications[label]['score']


        for q in questions:
            if not isinstance(q, dict):
                errors += 1
                continue

            flag = q.get("flag")
            if flag in (-1, 0, 1):
                flag_counts[flag] += 1

            has_label = bool(q.get("label"))
            has_cls = bool(q.get("classifications"))
            has_mark = (q.get("mark") is not None)

            # Consider a question "valid" if it has at least label/classifications/mark
            if not (has_label or has_cls or has_mark):
                errors += 1
                continue

            valid_questions += 1

            # Category: prefer explicit top-level label if present
            if has_label:
                category_counts[q["label"]] += 1
            elif has_cls and q["classifications"][0].get("label"):
                category_counts[q["classifications"][0]["label"]] += 1

            # Confidence from top classification
            if has_cls:
                tc = top_conf(q["classifications"])
                if tc is not None:
                    confidence_scores.append(tc)

            # Marks
            if has_mark:
                try:
                    m = int(q["mark"])
                    marks.append(m)
                    mark_distribution[m] += 1
                except (ValueError, TypeError):
                    pass

        # Aggregates
        most_common_category = category_counts.most_common(1)[0] if category_counts else ("N/A", 0)
        avg_conf = (sum(confidence_scores) / len(confidence_scores)) if confidence_scores else 0.0
        avg_mark = (sum(marks) / len(marks)) if marks else 0.0
        max_mark = max(marks) if marks else 0
        min_mark = min(marks) if marks else 0

        # Buckets for a 1–10 mark scale
        mark_ranges = {"1-2": 0, "3-4": 0, "5-6": 0, "7-8": 0, "9-10": 0}
        for m in marks:
            if 1 <= m <= 2:
                mark_ranges["1-2"] += 1
            elif 3 <= m <= 4:
                mark_ranges["3-4"] += 1
            elif 5 <= m <= 6:
                mark_ranges["5-6"] += 1
            elif 7 <= m <= 8:
                mark_ranges["7-8"] += 1
            elif 9 <= m <= 10:
                mark_ranges["9-10"] += 1

        category_distribution = []
        for cat, count in category_counts.most_common():
            pct = (count / valid_questions * 100.0) if valid_questions else 0.0
            category_distribution.append({"category": cat, "count": count, "percentage": round(pct, 2)})

        confidence_distribution = {
            "very_high (>0.9)": len([c for c in confidence_scores if c > 0.9]),
            "high (0.8-0.9)": len([c for c in confidence_scores if 0.8 <= c <= 0.9]),
            "medium (0.5-0.8)": len([c for c in confidence_scores if 0.5 <= c < 0.8]),
            "low (<0.5)": len([c for c in confidence_scores if c < 0.5]),
        }

        return {
            "document_id": document_id,
            "overview": {
                "total_questions": total_questions,
                "valid_questions": valid_questions,
                "errors": errors,
                "skipped": skipped,
                "success_rate": round((valid_questions / total_questions * 100.0), 2) if total_questions else 0.0
            },
            "flags": {
                "unclassified": flag_counts.get(-1, 0),
                "classified": flag_counts.get(0, 0),
                "reviewed": flag_counts.get(1, 0)
            },
            "bloom_taxonomy": {
                "most_common_category": {
                    "category": most_common_category[0],
                    "count": most_common_category[1],
                    "percentage": round((most_common_category[1] / valid_questions * 100.0),
                                        2) if valid_questions else 0.0
                },
                "category_distribution": category_distribution,
                "total_categories_identified": len(category_counts)
            },
            "confidence_analysis": {
                "average_confidence": round(avg_conf, 4),
                "high_confidence_questions": len([c for c in confidence_scores if c > 0.8]),
                "low_confidence_questions": len([c for c in confidence_scores if c < 0.5]),
                "confidence_distribution": confidence_distribution
            },
            "mark_analysis": {
                "total_questions_with_marks": len(marks),
                "average_mark": round(avg_mark, 2),
                "highest_mark": max_mark,
                "lowest_mark": min_mark,
                "total_marks": sum(marks),
                "mark_ranges": mark_ranges,
                "individual_mark_distribution": dict(mark_distribution)
            }
        }



