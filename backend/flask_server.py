import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from DBcomunicator import dbCommunicator
from text_Manager import text_Manager
from Stats_Manager import StatsManager


""" STARTING MONGO SERVER on macos
brew services start mongodb/brew/mongodb-community
"""

# Initialize Flask app
app = Flask(__name__)

# Enable CORS for all routes and origins
CORS(app, origins="*", methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])


'''DB CONNECTION'''
db = dbCommunicator()

'''MODEL LOADING'''
model = text_Manager()

'''STATS MANAGER'''
stats = StatsManager()

@app.route('/test-cors', methods=['GET', 'POST', 'OPTIONS'])
def test_cors():
    """
    Test endpoint to verify CORS configuration

    Returns:
        JSON response confirming CORS functionality and the HTTP method used
    """
    return jsonify({
        'status': 'success',
        'message': 'CORS is working!',
        'method': request.method
    })

@app.route('/analyze_single_question', methods=['POST'])
def analyze_single_question():
    """
    Analyze and classify a single question

    Expected JSON payload:
        {
            "q_text": "Question text to analyze"
        }

    :return:
        JSON response containing the original text and classification results
        with confidence scores for different Bloom's taxonomy categories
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
        JSON array of document previews, ordered by most recent first.
        Each preview contains basic document information like ID, name,
        creation date, and summary statistics.
    """
    all_sessions = db.list_bloom_documents()
    return jsonify(all_sessions)

@app.route('/upload_questions', methods=['POST'])
def upload_questions():
    """
        Upload a batch of questions and create a new document in the database.

        Expected JSON payload:
            {
                "questions": [array of question objects],
                "document_name": "Name for the new document"
            }

        :return:
            JSON response with success status and the new document ID
    """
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
    Update the classification label of a specific question in a document.

    Expected JSON payload:
        {
            "document_id": "ID of the document containing the question",
            "question_id": "ID of the question to update",
            "new_label": "New Bloom's taxonomy label"
        }

    :return:
        JSON response with success status and updated question data,
        or error message if question not found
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
        JSON response with success status or error message if document not found
    """
    data = request.get_json()
    document_id = data['document_id']

    deletion_result = db.delete_bloom_document(document_id)

    if not deletion_result:
        return jsonify({'status': 'error', 'message': 'Document not found'}), 404

    return jsonify({'status': 'success', 'message': 'Document deleted'}), 200


@app.route('/get_pie_chart', methods=['POST'])
def get_pie_chart():
    """
    Get pie chart data for a specific document.
    Expects 'document_id' in JSON body.
    :return:
        pie chart data in JSON format
        total marks
        number of categories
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

@app.route('/get_statistics', methods=['POST'])
def get_statistics():
    """
    Get detailed statistics for a specific document.
    Expects 'document_id' in JSON body.
    :return:
        JSON with various statistics about the document's questions
    """
    document = request.get_json()
    document_id = document['document_id']
    questions = db.get_questions_from_document(document_id)

    if not questions:
        return jsonify({'status': 'error', 'message': 'Document not found'}), 404

    statistics = stats.get_statistics(questions, document_id)

    return jsonify(statistics), 200

@app.route('/get_questions_from_document', methods=['GET'])
def get_questions_from_document():
    """
    Get all questions from a document.
    Expects 'document_id' as a query parameter.
    :return:
        JSON array of all questions in the document
    """
    document_id = request.args.get('document_id')

    if not document_id:
        return jsonify({'status': 'error', 'message': 'document_id is required'}), 400

    questions = db.get_questions_from_document(document_id)

    if questions is None:
        return jsonify({'status': 'error', 'message': 'Document not found'}), 404

    return jsonify(questions), 200

if __name__ == '__main__':
    print("Starting BloomIQ Backend Server...")
    print("CORS enabled for all origins")
    print("Server will run on: http://localhost:5001")
    app.run(debug=False, port=5001, host='0.0.0.0')