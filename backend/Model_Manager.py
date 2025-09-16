import json

import requests
from transformers import pipeline

bloom_model = pipeline("text-classification", model="uw-vta/bloominzer-0.1", top_k=None)


class ModelManager:

    def __init__(self):
        self.model = bloom_model

    def compute_question(self, question):
        model_results = self.model(question)
        sorted_results = sorted(model_results[0], key=lambda x: x['score'], reverse=True)
        return sorted_results

