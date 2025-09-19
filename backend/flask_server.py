import json
from flask import Flask, request, jsonify
from DBcomunicator import dbCommunicator
from text_Manager import text_Manager
from Stats_Manager import StatsManager

from pymongo import MongoClient
import torch
from transformers import pipeline
import os

""" STARTING MONGO SERVER
brew services start mongodb/brew/mongodb-community
"""

app = Flask(__name__)

'''DB CONNECTION'''
db = dbCommunicator()

'''MODEL LOADING'''
model = text_Manager()

'''STATS MANAGER'''
stats = StatsManager()

@app.route('/analyze_single_question', methods=['GET'])
def analyze_single_question():
    """
    Analyze a single question passed as a query parameter.
    :return:
    """
    data = request.get_json()
    question_text = data['q_text']
    classification_results = model.generate_classifications(question_text)
    result_data = {
        'text': question_text,
        'question_distribution': classification_results
    }
    return jsonify(result_data), 200

@app.route('/session_previews', methods=['GET'])
def session_previews():
    """
    Get previews of all sessions from the database. in order of most recent first
    :return:
    """
    all_sessions = db.list_bloom_documents()
    return jsonify(all_sessions)

@app.route('/upload_questions', methods=['POST'])
def upload_questions():
    data = request.get_json()
    all_new_questions = data['questions']
    document_name = data['document_name']
    document_id = db.create_bloom_document(document_name, all_new_questions)
    # Recalculate average confidence for the new document
    db.recalculate_average_confidence(document_id)

    return jsonify({'status': 'success', 'document_id': str(document_id)}), 200


@app.route('/update_single_question', methods=['POST'])
def update_single_question():
    """
    Update a single question's text and re-analyze it.
    Expects JSON with 'document_id', 'question_id', and 'new_label'.
    :return:
    """
    data = request.get_json()
    document_id = data['document_id']
    question_id = data['question_id']
    new_label = data['new_label']

    updated_question = db.update_question(document_id, question_id, new_label)
    # Recalculate average confidence for the document after updating the question
    db.recalculate_average_confidence(document_id)

    if not updated_question:
        return jsonify({'status': 'error', 'message': 'Question not found'}), 404

    return jsonify({'status': 'success', 'updated_question': updated_question}), 200

@app.route('/delete_document', methods=['DELETE'])
def delete_document():
    """
    Delete a document by its ID.
    Expects JSON with 'document_id'.
    :return:
    """
    data = request.get_json()
    document_id = data['document_id']

    deletion_result = db.delete_bloom_document(document_id)

    if not deletion_result:
        return jsonify({'status': 'error', 'message': 'Document not found'}), 404

    return jsonify({'status': 'success', 'message': 'Document deleted'}), 200


@app.route('/get_pie_chart', methods=['GET'])
def get_pie_chart():
    """
    Get pie chart data for a specific document.
    Expects 'document_id' as a query parameter.
    :return:
    """
    document = request.get_json()
    document_id = document['document_id']
    questions = db.get_questions_from_document(document_id)

    pie_data, total_marks = stats.get_pie_chart_data(questions)

    return jsonify(
        {'document_id': document_id,
         'pie_data': pie_data,
         'total_marks': total_marks,
        'categories_count' : len(pie_data)}), 200

@app.route('/get_statistics', methods=['GET'])
def get_statistics():
    """
    Get detailed statistics for a specific document.
    Expects 'document_id' as a query parameter.
    :return:
    """
    document = request.get_json()
    document_id = document['document_id']
    questions = db.get_questions_from_document(document_id)

    if not document:
        return jsonify({'status': 'error', 'message': 'Document not found'}), 404

    statistics = stats.get_statistics(questions, document_id)

    return jsonify(statistics), 200

if __name__ == '__main__':
    app.run(debug=True)