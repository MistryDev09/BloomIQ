import json
from flask import Flask, request, jsonify
from pymongo import MongoClient
import torch
from transformers import pipeline
import os
from DBcomunicator import dbCommunicator
from text_Manager import text_Manager

from backend.Model_Manager import ModelManager

""" STARTING MONGO SERVER
brew services start mongodb/brew/mongodb-community
"""

app = Flask(__name__)

'''DB CONNECTION'''
db = dbCommunicator()

'''MODEL LOADING'''
model = text_Manager()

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

    model_results = model.compute_question(question_text)  # Classify the question using the Bloom model

    result_data = {
        'q_text': question_text,
        'model_distribution': model_results
    }
    insert_result = questions.insert_one(result_data)  # Insert the question into the database
    return jsonify({'message': 'question added', 'id': str(insert_result.inserted_id)}), 201

@app.route('/analyze_single_question', methods=['GET'])
def analyze_single_question():
    """
    Analyze a single question passed as a query parameter.
    :return:
    """
    question_text = request.args.get('q_text')
    classification_results = model.analyze_single_question(question_text)
    result_data = {
        'text': question_text,
        'model_distribution': classification_results
    }
    return jsonify(result_data)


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

#TO::DO
''' Implement multi_question endpoint'''
'''add the proper flags when storing the question in the database given the sensitivity'''


if __name__ == '__main__':
    app.run(debug=True)