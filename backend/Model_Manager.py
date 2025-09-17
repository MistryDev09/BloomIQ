import json
import requests
from transformers import pipeline


class ModelManager:
    model = None

    def __init__(self):
        # Only load the model once for the entire class
        if ModelManager.model is None:
            print("Loading model...")
            ModelManager.model = pipeline("text-classification", model="uw-vta/bloominzer-0.1", top_k=None)

    def compute_question(self, question):
        model_results = ModelManager.model(question)
        sorted_results = sorted(model_results[0], key=lambda x: x['score'], reverse=True)
        return sorted_results