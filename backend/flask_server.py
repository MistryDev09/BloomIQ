import json
from flask import Flask, request, jsonify
from pymongo import MongoClient
import os

app = Flask(__name__)

client = MongoClient(os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017"))

#database connection
db = client.flask_database

# collection
todos = db.todos

@app.route('/add_todo', methods=['POST'])
def add_todo():
    data = request.get_json()
    text = data.get('text')
    if not text:
        return jsonify({'error': 'Text is required'}), 400
    result = todos.insert_one({'text': text})
    return jsonify({'message': 'Todo added', 'id': str(result.inserted_id)}), 201

@app.route('/get_todos', methods=['GET'])
def get_todos():
    all_todos = list(todos.find())  # Fetch all todos from the database
    for todo in all_todos:
        todo['_id'] = str(todo['_id'])  # Convert MongoDB ObjectId to string
    return jsonify(all_todos)  # Return todos in JSON format

if __name__ == '__main__':
    app.run(debug=True)