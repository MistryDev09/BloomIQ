from flask import Flask, request, jsonify
from flask_cors import CORS
import transformers
import torch
from transformers import pipeline
import logging

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Initialize the model pipeline with top_k=None to get all scores
print("Loading BloomIQ model...")
try:
    pipe = pipeline("text-classification", model="uw-vta/bloominzer-0.1", top_k=None)
    print("Model loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")
    pipe = None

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
                    print(f"Analyzing text {i+1}/{len(texts)}: '{text[:50]}...'")
                    
                    # Analyze the text with the model - returns all scores
                    all_scores = pipe(text.strip())
                    
                    print(f"Raw model output: {all_scores}")
                    print(f"Type of output: {type(all_scores)}")
                    
                    # With top_k=None, the pipeline should return a list of dicts directly
                    # Format: [{'label': 'Knowledge', 'score': 0.99}, {'label': 'Comprehension', 'score': 0.01}, ...]
                    if isinstance(all_scores, list) and len(all_scores) > 0 and isinstance(all_scores[0], dict):
                        print(f"Processing {len(all_scores)} classification results")
                        
                        # Sort by highest score first
                        sorted_scores = sorted(all_scores, key=lambda x: x['score'], reverse=True)
                        
                        # Create classification array with all categories
                        classifications = []
                        for category in sorted_scores:
                            classifications.append({
                                "label": category["label"],
                                "confidence_score": category["score"],
                                "confidence_percentage": f"{(category['score'] * 100):.2f}%"
                            })
                        
                        print(f"Created {len(classifications)} classifications")
                        
                        results.append({
                            "text": text[:100],  # Truncate for response
                            "classifications": classifications
                        })
                    else:
                        print(f"Unexpected result format. Type: {type(all_scores)}, Content: {all_scores}")
                        # If it's a nested structure, try to extract the inner list
                        if isinstance(all_scores, list) and len(all_scores) > 0:
                            inner_result = all_scores[0]
                            if isinstance(inner_result, list):
                                print(f"Found nested list, processing inner list with {len(inner_result)} items")
                                sorted_scores = sorted(inner_result, key=lambda x: x['score'], reverse=True)
                                classifications = []
                                for category in sorted_scores:
                                    classifications.append({
                                        "label": category["label"],
                                        "confidence_score": category["score"],
                                        "confidence_percentage": f"{(category['score'] * 100):.2f}%"
                                    })
                                results.append({
                                    "text": text[:100],
                                    "classifications": classifications
                                })
                            else:
                                results.append({
                                    "text": text[:100],
                                    "classifications": [{"label": "UNEXPECTED_FORMAT", "confidence_score": 0.0, "confidence_percentage": "0.00%"}]
                                })
                        else:
                            results.append({
                                "text": text[:100],
                                "classifications": [{"label": "UNEXPECTED_FORMAT", "confidence_score": 0.0, "confidence_percentage": "0.00%"}]
                            })
                        
                except Exception as e:
                    print(f"Exception analyzing text '{text[:50]}...': {str(e)}")
                    import traceback
                    traceback.print_exc()
                    results.append({
                        "text": text[:100],
                        "classifications": [{"label": f"ERROR: {str(e)}", "confidence_score": 0.0, "confidence_percentage": "0.00%"}]
                    })
            else:
                print(f"Skipping empty text at index {i}")
        
        print(f"Returning {len(results)} results")
        return jsonify(results)
    
    except Exception as e:
        print(f"Error in analyze_texts: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "model_loaded": pipe is not None
    })

if __name__ == '__main__':
    print("Starting BloomIQ Analysis Server...")
    print("Server will run on: http://localhost:5001")
    print("Make sure to install dependencies: pip install flask flask-cors transformers torch")
    app.run(debug=True, port=5001, host='0.0.0.0')
