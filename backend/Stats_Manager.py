from collections import defaultdict
import json



class StatsManager:
    def __init__(self):
        self.stats = {}

    def get_pie_chart_data(self, questions):

        # Dictionary to accumulate marks per category
        classifications = ["Evaluation", "Synthesis", "Analysis", "Application", "Comprehension", "Knowledge"]

        # Dictionary to accumulate marks per category
        category_marks = defaultdict(int)

        for question in questions:
            label = question.get('label')
            mark = question.get('mark', 0)


            if label:
                category_marks[label] += mark

        pie_data = []
        total_marks = sum(category_marks.values())

        for category, marks in category_marks.items():
            percentage = (marks / total_marks * 100) if total_marks > 0 else 0
            pie_data.append({
                "category": category,
                "marks": marks,
                "percentage": round(percentage, 2)
            })

            # Sort by marks (descending)
            pie_data.sort(key=lambda x: x["marks"], reverse=True)

            return pie_data, total_marks

