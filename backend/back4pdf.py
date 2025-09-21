from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import transformers
import torch
from transformers import pipeline
import logging
import re
from bson import ObjectId
import uuid
from datetime import datetime
from collections import Counter, defaultdict

#mongodb setup
client = MongoClient("mongodb://localhost:27017/")
db = client["bloomiq_db"]
collection = db["analysis_sessions"]  # Changed collection name to reflect sessions

#helper function
def extract_mark_and_clean_text(text):
    pattern = r'\s*\[(\d+)\]\s*$'
    match = re.search(pattern, text)

    if match:
        mark = int(match.group(1))
        clean_text = re.sub(pattern, '', text).strip()
        return clean_text, mark
    else:
        return text.strip(), None

#flask setup
app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

#load model
print("Loading BloomIQ model...")
try:
    pipe = pipeline("text-classification", model="uw-vta/bloominzer-0.1", top_k=None)
    print("Model loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")
    pipe = None

#analyze endpoint
@app.route('/api/analyze', methods=['POST'])
def analyze_texts():
    try:
        if pipe is None:
            return jsonify({"error": "Model not loaded"}), 500

        data = request.get_json()
        texts = data.get('texts', [])

        if not texts:
            return jsonify({"error": "No texts provided"}), 400

        # Generate a unique session ID
        session_id = str(uuid.uuid4())
        
        # Create the session document structure
        session_doc = {
            "session_id": session_id,
            "created_at": datetime.utcnow(),
            "total_texts": len(texts),
            "results": []
        }

        # Process each text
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

                    classifications = [
                        {
                            "label": cat["label"],
                            "confidence_score": cat["score"],
                            "confidence_percentage": f"{(cat['score'] * 100):.2f}%"
                        }
                        for cat in sorted_scores
                    ]

                    # Create the result for this text
                    text_result = {
                        "text_index": i,
                        "text": text,
                        "clean_text": clean_text,
                        "mark": mark,
                        "classifications": classifications,
                        "analyzed_at": datetime.utcnow()
                    }

                    # Add to session results
                    session_doc["results"].append(text_result)

                except Exception as e:
                    print(f"Exception analyzing text '{text[:50]}...': {str(e)}")
                    import traceback
                    traceback.print_exc()

                    # Add error result to session
                    error_result = {
                        "text_index": i,
                        "text": text,
                        "clean_text": clean_text if 'clean_text' in locals() else text,
                        "mark": mark if 'mark' in locals() else None,
                        "classifications": [{
                            "label": f"ERROR: {str(e)}",
                            "confidence_score": 0.0,
                            "confidence_percentage": "0.00%"
                        }],
                        "analyzed_at": datetime.utcnow(),
                        "error": True
                    }
                    session_doc["results"].append(error_result)
            else:
                print(f"Skipping empty text at index {i}")
                # Add placeholder for empty text
                empty_result = {
                    "text_index": i,
                    "text": text,
                    "clean_text": "",
                    "mark": None,
                    "classifications": [],
                    "analyzed_at": datetime.utcnow(),
                    "skipped": True,
                    "reason": "Empty text"
                }
                session_doc["results"].append(empty_result)

        # Insert the entire session into MongoDB
        insert_result = collection.insert_one(session_doc)
        print(f"Inserted session document with _id: {insert_result.inserted_id}")

        # Prepare response with MongoDB ID
        response_doc = session_doc.copy()
        response_doc["_id"] = str(insert_result.inserted_id)

        return jsonify(response_doc)

    except Exception as e:
        print(f"Error in analyze_texts: {e}")
        return jsonify({"error": str(e)}), 500

#get session endpoint
@app.route('/api/session/<session_id>', methods=['GET'])
def get_session(session_id):
    try:
        session = collection.find_one({"session_id": session_id})
        if session:
            session["_id"] = str(session["_id"])
            return jsonify(session)
        else:
            return jsonify({"error": "Session not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

#list sessions endpoint
@app.route('/api/sessions', methods=['GET'])
def list_sessions():
    try:
        print("=== LIST SESSIONS REQUEST ===")
        
        # Check database connection
        try:
            db.command('ping')
            print("MongoDB connection is healthy")
        except Exception as db_error:
            print(f"MongoDB connection error: {db_error}")
            return jsonify({"error": f"Database connection failed: {str(db_error)}"}), 500
        
        # Get query parameters for pagination
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
        skip = (page - 1) * limit
        
        print(f"Pagination: page={page}, limit={limit}, skip={skip}")

        # Get total count first
        total_count = collection.count_documents({})
        print(f"Total documents in collection: {total_count}")

        if total_count == 0:
            print("No sessions found in database")
            return jsonify({
                "sessions": [],
                "pagination": {
                    "current_page": page,
                    "total_pages": 0,
                    "total_sessions": 0,
                    "has_next": False,
                    "has_prev": False
                }
            })

        # Query sessions with pagination, sorted by creation date (newest first)
        sessions_cursor = collection.find(
            {},
            {"session_id": 1, "created_at": 1, "total_texts": 1, "_id": 1}
        ).sort("created_at", -1).skip(skip).limit(limit)

        # Convert to list and format _id
        session_list = []
        for session in sessions_cursor:
            session["_id"] = str(session["_id"])
            session_list.append(session)
            print(f"Found session: {session['session_id']} created at {session['created_at']}")

        print(f"Returning {len(session_list)} sessions")

        return jsonify({
            "sessions": session_list,
            "pagination": {
                "current_page": page,
                "total_pages": (total_count + limit - 1) // limit,
                "total_sessions": total_count,
                "has_next": skip + limit < total_count,
                "has_prev": page > 1
            }
        })
    except Exception as e:
        print(f"Error in list_sessions: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

# Pie chart data for marks per category
@app.route('/api/session/<session_id>/pie-chart', methods=['GET'])
def get_pie_chart_data(session_id):
    try:
        session = collection.find_one({"session_id": session_id})
        if not session:
            return jsonify({"error": "Session not found"}), 404

        # Dictionary to accumulate marks per category
        category_marks = defaultdict(int)
        
        # Process each result in the session
        for result in session.get("results", []):
            if result.get("error") or result.get("skipped") or not result.get("mark"):
                continue
                
            # Get the top predicted category (first in classifications list)
            classifications = result.get("classifications", [])
            if not classifications:
                continue
                
            top_category = classifications[0]["label"]
            mark = result["mark"]
            
            # Add the mark to this category's total
            category_marks[top_category] += mark

        # Convert to list format suitable for pie charts
        pie_data = []
        total_marks = sum(category_marks.values())
        
        for category, marks in category_marks.items():
            percentage = (marks / total_marks * 100) if total_marks > 0 else 0
            pie_data.append({
                "category": category,
                "marks": marks,
                "percentage": round(percentage, 2)
            })

        # Sort by marks (descending)
        pie_data.sort(key=lambda x: x["marks"], reverse=True)

        return jsonify({
            "session_id": session_id,
            "pie_chart_data": pie_data,
            "total_marks": total_marks,
            "categories_count": len(pie_data)
        })

    except Exception as e:
        print(f"Error in get_pie_chart_data: {e}")
        return jsonify({"error": str(e)}), 500

# General session statistics
@app.route('/api/session/<session_id>/statistics', methods=['GET'])
def get_session_statistics(session_id):
    try:
        session = collection.find_one({"session_id": session_id})
        if not session:
            return jsonify({"error": "Session not found"}), 404

        results = session.get("results", [])
        
        # Initialize counters and accumulators
        total_questions = len(results)
        valid_questions = 0
        errors = 0
        skipped = 0
        
        category_counts = Counter()
        confidence_scores = []
        marks = []
        mark_distribution = Counter()
        
        # Process each result
        for result in results:
            if result.get("error"):
                errors += 1
                continue
            elif result.get("skipped"):
                skipped += 1
                continue
            
            valid_questions += 1
            classifications = result.get("classifications", [])
            
            if classifications:
                # Top category and confidence
                top_classification = classifications[0]
                top_category = top_classification["label"]
                top_confidence = top_classification["confidence_score"]
                
                category_counts[top_category] += 1
                confidence_scores.append(top_confidence)
            
            # Mark analysis
            if result.get("mark") is not None:
                mark = result["mark"]
                marks.append(mark)
                mark_distribution[mark] += 1

        # Calculate statistics
        most_common_category = category_counts.most_common(1)[0] if category_counts else ("N/A", 0)
        
        avg_confidence = sum(confidence_scores) / len(confidence_scores) if confidence_scores else 0
        avg_mark = sum(marks) / len(marks) if marks else 0
        max_mark = max(marks) if marks else 0
        min_mark = min(marks) if marks else 0
        
        # Create mark range distribution
        mark_ranges = {
            "1-2": 0,
            "3-4": 0,
            "5-6": 0,
            "7-8": 0,
            "9-10": 0
        }
        
        for mark in marks:
            if 1 <= mark <= 2:
                mark_ranges["1-2"] += 1
            elif 3 <= mark <= 4:
                mark_ranges["3-4"] += 1
            elif 5 <= mark <= 6:
                mark_ranges["5-6"] += 1
            elif 7 <= mark <= 8:
                mark_ranges["7-8"] += 1
            elif 9 <= mark <= 10:
                mark_ranges["9-10"] += 1

        # Category distribution as percentages
        category_distribution = []
        for category, count in category_counts.most_common():
            percentage = (count / valid_questions * 100) if valid_questions > 0 else 0
            category_distribution.append({
                "category": category,
                "count": count,
                "percentage": round(percentage, 2)
            })

        statistics = {
            "session_id": session_id,
            "session_created": session.get("created_at"),
            "overview": {
                "total_questions": total_questions,
                "valid_questions": valid_questions,
                "errors": errors,
                "skipped": skipped,
                "success_rate": round((valid_questions / total_questions * 100), 2) if total_questions > 0 else 0
            },
            "bloom_taxonomy": {
                "most_common_category": {
                    "category": most_common_category[0],
                    "count": most_common_category[1],
                    "percentage": round((most_common_category[1] / valid_questions * 100), 2) if valid_questions > 0 else 0
                },
                "category_distribution": category_distribution,
                "total_categories_identified": len(category_counts)
            },
            "confidence_analysis": {
                "average_confidence": round(avg_confidence, 4),
                "high_confidence_questions": len([c for c in confidence_scores if c > 0.8]),
                "low_confidence_questions": len([c for c in confidence_scores if c < 0.5]),
                "confidence_distribution": {
                    "very_high (>0.9)": len([c for c in confidence_scores if c > 0.9]),
                    "high (0.8-0.9)": len([c for c in confidence_scores if 0.8 <= c <= 0.9]),
                    "medium (0.5-0.8)": len([c for c in confidence_scores if 0.5 <= c < 0.8]),
                    "low (<0.5)": len([c for c in confidence_scores if c < 0.5])
                }
            },
            "mark_analysis": {
                "total_questions_with_marks": len(marks),
                "average_mark": round(avg_mark, 2),
                "highest_mark": max_mark,
                "lowest_mark": min_mark,
                "total_marks": sum(marks),
                "mark_ranges": mark_ranges,
                "individual_mark_distribution": dict(mark_distribution)
            }
        }

        return jsonify(statistics)

    except Exception as e:
        print(f"Error in get_session_statistics: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

#health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "model_loaded": pipe is not None
    })

#start server
if __name__ == '__main__':
    print("Starting BloomIQ Analysis Server...")
    print("Server will run on: http://localhost:5001")
    print("Make sure to install dependencies: pip install flask flask-cors transformers torch pymongo")
    app.run(debug=True, port=5001, host='0.0.0.0')
