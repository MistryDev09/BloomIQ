import json
from flask import Flask, request, jsonify
from pymongo import MongoClient
import torch
from transformers import pipeline
import os

app = Flask(__name__)

client = MongoClient(os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017"))
bloom_model = pipeline("text-classification", model="uw-vta/bloominzer-0.1", return_all_scores=True)

def classify_question(question):
    """
    Classify the question using the Bloom model.
    """
    results = bloom_model(question)[0]  # Get the first result from the model
    sorted_results = sorted(results, key=lambda x: x['score'], reverse=True)
    return sorted_results

#database connection
db = client.flask_database

# collection
questions = db.questions

@app.route('/add_question', methods=['POST'])
def add_question():
    """
    add a single question to the mongo database
    :return:
    """
    data = request.get_json()
    question_text = data.get('q_text') # the question text

    if not question_text:
        return jsonify({'error': 'question is required'}), 400

    model_dist = classify_question(question_text)  # Classify the question using the Bloom model

    result = questions.insert_one({'q_text': question_text, 'model_distribution': model_dist})  # Insert the question into the database
    return jsonify({'message': 'question added', 'id': str(result.inserted_id)}), 201

@app.route('/get_questions', methods=['GET'])
def get_question():
    """
    Get all questions from the database.
    :return:
    """
    all_questions = list(questions.find())  # Fetch all questions from the database
    for todo in all_questions:
        todo['_id'] = str(todo['_id'])  # Convert MongoDB ObjectId to string
    return jsonify(all_questions)  # Return questions in JSON format

if __name__ == '__main__':
    app.run(debug=True)