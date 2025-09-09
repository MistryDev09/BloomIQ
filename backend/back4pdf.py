from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import transformers
import torch
from transformers import pipeline
import logging
import re
from bson import ObjectId  # <-- Needed to handle MongoDB _id

# ========================
# MongoDB Setup
# ========================
client = MongoClient("mongodb://localhost:27017/")
db = client["bloomiq_db"]
collection = db["analysis_results"]

# ========================
# Helper Function
# ========================
def extract_mark_and_clean_text(text):
    """
    Extract mark from square brackets at the end of text and return clean text + mark.
    Example: "What is K-means? [5]" -> ("What is K-means?", 5)
    """
    pattern = r'\s*\[(\d+)\]\s*$'
    match = re.search(pattern, text)

    if match:
        mark = int(match.group(1))
        clean_text = re.sub(pattern, '', text).strip()
        return clean_text, mark
    else:
        return text.strip(), None

# ========================
# Flask App Setup
# ========================
app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# ========================
# Load Hugging Face Model
# ========================
print("Loading BloomIQ model...")
try:
    pipe = pipeline("text-classification", model="uw-vta/bloominzer-0.1", top_k=None)
    print("Model loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")
    pipe = None

# ========================
# Analyze Endpoint
# ========================
@app.route('/api/analyze', methods=['POST'])
def analyze_texts():
    try:
        if pipe is None:
            return jsonify({"error": "Model not loaded"}), 500

        data = request.get_json()
        texts = data.get('texts', [])

        if not texts:
            return jsonify({"error": "No texts provided"}), 400

        results = []

        for i, text in enumerate(texts):
            if text and text.strip():
                try:
                    clean_text, mark = extract_mark_and_clean_text(text)
                    print(f"\nAnalyzing text {i+1}/{len(texts)}: '{clean_text}'")

                    # Run text through the model
                    all_scores = pipe(clean_text)
                    print("DEBUG all_scores:", all_scores, type(all_scores))

                    # Unwrap nested list if needed
                    if isinstance(all_scores, list) and len(all_scores) > 0 and isinstance(all_scores[0], list):
                        all_scores = all_scores[0]

                    # Sort by score
                    sorted_scores = sorted(all_scores, key=lambda x: x['score'], reverse=True)

                    # Build classifications safely
                    classifications = [
                        {
                            "label": cat["label"],
                            "confidence_score": cat["score"],
                            "confidence_percentage": f"{(cat['score'] * 100):.2f}%"
                        }
                        for cat in sorted_scores
                    ]

                    # Create the result document
                    result_doc = {
                        "text": text,
                        "clean_text": clean_text,
                        "mark": mark,
                        "classifications": classifications
                    }

                    # Insert into MongoDB
                    insert_result = collection.insert_one(result_doc)
                    print(f"Inserted document with _id: {insert_result.inserted_id}")

                    # Add the MongoDB ID to the response
                    result_doc["_id"] = str(insert_result.inserted_id)

                    results.append(result_doc)

                except Exception as e:
                    print(f"Exception analyzing text '{text[:50]}...': {str(e)}")
                    import traceback
                    traceback.print_exc()

                    # Return partial data with error
                    results.append({
                        "text": text,
                        "clean_text": clean_text,
                        "mark": mark,
                        "classifications": [{
                            "label": f"ERROR: {str(e)}",
                            "confidence_score": 0.0,
                            "confidence_percentage": "0.00%"
                        }]
                    })
            else:
                print(f"Skipping empty text at index {i}")

        return jsonify(results)

    except Exception as e:
        print(f"Error in analyze_texts: {e}")
        return jsonify({"error": str(e)}), 500

# ========================
# Health Check Endpoint
# ========================
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "model_loaded": pipe is not None
    })

# ========================
# Start the Server
# ========================
if __name__ == '__main__':
    print("Starting BloomIQ Analysis Server...")
    print("Server will run on: http://localhost:5001")
    print("Make sure to install dependencies: pip install flask flask-cors transformers torch pymongo")
    app.run(debug=True, port=5001, host='0.0.0.0')
