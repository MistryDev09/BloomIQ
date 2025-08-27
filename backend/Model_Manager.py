import json

import requests
from transformers import pipeline

bloom_model = pipeline("text-classification", model="uw-vta/bloominzer-0.1", return_all_scores=True)


class ModelManager:

    def __init__(self):
        self.model = bloom_model

    def compute_question(self, question):
        model_results = self.model(question)
        sorted_results = sorted(model_results[0], key=lambda x: x['score'], reverse=True)
        return sorted_results

    def classify_single_question(self, question_json):

        data = requests.get(question_json).json()
        question_text = data['question_text']

        model_results = self.compute_question(question_text)

        results = (
            {'q_text': question_text,
             'model_distribution': model_results})
        json_str = json.dumps(results)
        return json_str

    def classify_multi_question(self, question_json):
        data = requests.get(question_json).json()

        questions = data['questions']

        results = []

        for question_data in questions:

            question_text = question_data['question_text']

            model_results = self.compute_question(question_text)

            result = {
                'q_text': question_text,
                'model_distribution': model_results
            }
            results.append(result)

        json_str = json.dumps(results)
        return json_str


