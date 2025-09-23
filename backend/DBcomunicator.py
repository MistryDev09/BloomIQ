import json

from pymongo import MongoClient
from pymongo.errors import ConnectionFailure
from typing import Dict, Any, Optional, List
import uuid
from bson import ObjectId
from datetime import datetime

'''Text Manager'''
from text_Manager import text_Manager
text_manager = text_Manager()


class dbCommunicator:
    def __init__(self, connection_string: str = "mongodb://localhost:27017/",
                 database_name: str = "bloom_classification_db"):
        """
        Initialize the dbCommunicator with MongoDB connection.

        Args:
            connection_string (str): MongoDB connection string
            database_name (str): Name of the database to use
        """
        try:
            self.client = MongoClient(connection_string)
            # Test the connection
            self.client.admin.command('ping')
            self.db = self.client[database_name]
            self.database_name = database_name
            print(f"Successfully connected to MongoDB database: {database_name}")
        except ConnectionFailure as e:
            raise ConnectionError(f"Failed to connect to MongoDB: {e}")


    def generate_question_id(self) -> str:
        """Generate a MongoDB ObjectId as string for question ID."""
        return str(ObjectId())

    def generate_document_id(self) -> str:
        """Generate a UUID for document ID."""
        return str(uuid.uuid4())

    def create_bloom_document(self,
                              document_name: str,
                              question_texts: List[str],
                              document_id: str = None,
                              collection_name: str = "bloom_classifications") -> str:
        """
        Create a new Bloom classification document from question texts.

        Args:
            document_name (str): Name for the document
            question_texts (List[str]): List of question texts
            collection_name (str): Collection to store the document

        Returns:
            str: The document ID
        """
        try:
            collection = self.db[collection_name]

            if document_id is None:
                document_id = self.generate_document_id()

            # Process questions and extract marks
            questions = []
            for text in question_texts:

                clean_text, mark = text_Manager.extract_mark_from_text(text)
                sorted_classifications = text_manager.generate_classifications(clean_text)
                # Default label is the one with highest confidence
                default_label = sorted_classifications[0]['label']

                default_sensitivity = 0.85
                # Ensure flag is explicitly set based on confidence vs sensitivity
                confidence_score = float(sorted_classifications[0]['score'])
                if confidence_score >= default_sensitivity:
                    flag = 0  # confident classification
                else:
                    flag = -1  # low confidence, needs review


                one_question = {
                    "_id": self.generate_question_id(),
                    "text": text,
                    "clean_text": clean_text,
                    "mark": mark,
                    "flag": flag, # -1 = unclassified, 0 = classified, 1 = reviewed
                    "label": default_label,  # To be populated by classification service
                    "classifications": sorted_classifications  # To be populated by classification service
                }
                questions.append(one_question)

            # Create the document structure
            document = {
                "_id": document_id,
                "document_id": document_id,
                "documentName": document_name,
                "numQuestions": len(questions),
                "avgConf": 0.0,
                "questions": questions,
                "sensitivity": default_sensitivity,
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            }

            result = collection.insert_one(document)
            print(f"Created Bloom classification document: {document_id}")
            return document_id

        except Exception as e:
            print(f"Error creating Bloom document: {e}")
            raise


    def update_question(self,
                             document_id: str,
                             question_id: str,
                             new_label: str,
                             collection_name: str = "bloom_classifications") -> bool:
        """
        Update the text of a specific question.

        Args:
            document_id (str): Document ID
            question_id (str): Question ID within the document
            new_text (str): New question text
            collection_name (str): Collection name

        Returns:
            bool: True if successful, False otherwise
        """
        try:
            collection = self.db[collection_name]

            # Update the specific question
            result = collection.update_one(
                {
                    "_id": document_id,
                    "questions._id": question_id
                },
                {
                    "$set": {
                        "questions.$.label": new_label,
                        "questions.$.flag": 1,  # edited
                        "updated_at": datetime.utcnow()
                    }
                }
            )

            return result.modified_count > 0

        except Exception as e:
            print(f"Error updating question text: {e}")
            return False

    def add_question_to_document(self,
                                 document_id: str,
                                 question_text: str,
                                 collection_name: str = "bloom_classifications") -> Optional[str]:
        """
        Add a new question to an existing document.

        Args:
            document_id (str): Document ID
            question_text (str): Question text to add
            collection_name (str): Collection name
            list_of_classifications: List[Dict[Any, Any]]

        Returns:
            Optional[str]: Question ID if successful, None otherwise

        """
        try:
            collection = self.db[collection_name]

            # Create new question
            clean_text, mark = text_manager.extract_mark_from_text(question_text)
            question_id = self.generate_question_id()
            sorted_list_of_classifications = text_manager.generate_classifications(clean_text)
            new_label = sorted_list_of_classifications[0]['label']

            # Set flag based on confidence like in create_bloom_document
            default_sensitivity = 0.85
            confidence_score = float(sorted_list_of_classifications[0]['score'])
            if confidence_score >= default_sensitivity:
                flag = 0  # confident classification
            else:
                flag = -1  # low confidence, needs review

            new_question = {
                "_id": question_id,
                "text": question_text,
                "clean_text": clean_text,
                "mark": mark,
                "flag": flag,  # -1 = low confidence, 0 = confident, 1 = manually edited
                "label": new_label,
                "classifications": sorted_list_of_classifications
            }

            # Add question to document and increment numQuestions
            result = collection.update_one(
                {"_id": document_id},
                {
                    "$push": {"questions": new_question},
                    "$inc": {"numQuestions": 1},
                    "$set": {"updated_at": datetime.now()}
                }
            )

            if result.modified_count > 0:
                return question_id
            return None

        except Exception as e:
            print(f"Error adding question to document: {e}")
            return None

    def get_questions_from_document(self, document_id: str, collection_name: str = "bloom_classifications") -> Optional[
        List[Dict[str, Any]]]:
        """
        Retrieve all questions from a document by its ID.

        Args:
            document_id (str): Document ID
            collection_name (str): Collection name

        Returns:
            Optional[List[Dict[str, Any]]]: List of questions if successful, None if document not found
        """
        try:
            collection = self.db[collection_name]

            # Debug: Check what documents exist
            print(f"Looking for document with ID: {document_id}")

            # Try to find the document with either _id or document_id field
            document = collection.find_one({"_id": document_id})
            if not document:
                document = collection.find_one({"document_id": document_id})

            # Debug: Print what we found
            if document:
                print(f"Found document: {document.get('documentName', 'Unknown')}")
                print(f"Number of questions in document: {len(document.get('questions', []))}")
            else:
                print(f"No document found with ID: {document_id}")
                # Debug: Show available documents
                available_docs = list(collection.find({}, {"_id": 1, "document_id": 1, "documentName": 1}))
                print(f"Available documents: {available_docs}")
                return None

            if "questions" in document and document["questions"]:
                return document["questions"]
            else:
                print(f"Document found but has no questions")
                return []

        except Exception as e:
            print(f"Error retrieving questions from document: {e}")
            return None


    def recalculate_average_confidence(self, document_id: str, collection_name: str = "bloom_classifications"):
        """Recalculate and update the average confidence for a document."""
        try:
            collection = self.db[collection_name]
            document = collection.find_one({"_id": document_id})

            if not document or not document.get("questions"):
                return

            total_confidence = 0
            classified_questions = 0

            for question in document["questions"]:
                classifications = question.get("classifications")
                label = question.get("label")
                if classifications:
                    # Get the highest confidence score (first classification)
                    for classification in classifications:
                        if classification['label'] == label:
                            total_confidence += classification['score']
                            break
                    classified_questions += 1

            # Calculate average
            avg_confidence = total_confidence / classified_questions if classified_questions > 0 else 0

            # Update document
            collection.update_one(
                {"_id": document_id},
                {"$set": {"avgConf": round(avg_confidence, 6)}}
            )

        except Exception as e:
            print(f"Error recalculating average confidence: {e}")

    """Retrieve a Bloom document by its ID."""
    def get_bloom_document(self, document_id: str, collection_name: str = "bloom_classifications") -> Optional[
            Dict[str, Any]]:
        try:
            col = self.db[collection_name]
            document = col.find({"_id": document_id})
            return document
        except Exception as e:
            print(f"Error retrieving Bloom document: {e}")
            return None


    def list_bloom_documents(self, collection_name="bloom_classifications"):
        try:
            col = self.db[collection_name]
            return list(
                col.find(
                    {},
                    {"document_id": 1, "documentName": 1, "numQuestions": 1, "avgConf": 1, "created_at": 1,
                     "updated_at": 1}
                ).sort([("updated_at", -1), ("created_at", -1)])
            )
        except Exception as e:
            print(f"Error listing Bloom documents: {e}")
            return []

    def delete_bloom_document(self, document_id: str, collection_name: str = "bloom_classifications") -> bool:
        """
        Delete a Bloom classification document.

        Args:
            document_id (str): Document ID
            collection_name (str): Collection name

        Returns:
            bool: True if successful, False otherwise
        """
        try:
            collection = self.db[collection_name]
            result = collection.delete_one({"_id": document_id})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting Bloom document: {e}")
            return False

    def close_connection(self):
        """Close the MongoDB connection."""
        if hasattr(self, 'client'):
            self.client.close()
            print("MongoDB connection closed")

'''
# Example usage
if __name__ == "__main__":
    try:
    
        
        # Initialize the database communicator
        db = dbCommunicator()

        # Example question texts with various mark formats
        question_texts = [
            "Build a Flask API that classifies Bloom levels for each question.  [6]",
            "Critique the system architecture for scalability and fault tolerance. [3]",
            "Just a plain sentence with no explicit mark."
        ]

        payload = {"question_texts": question_texts}
        random = json.dumps(payload, indent=2)
        data = json.loads(random)
        q = data.get("question_texts")
        print(q)


        # Create a new Bloom classification document
        doc_id = db.create_bloom_document(
            document_name="Test Document 4",
            question_texts=q
        )
        print(f"Created document with ID: {doc_id}")

        # Get the document to see the structure
        document = db.get_bloom_document(doc_id)
        print(f"Created document structure:")
        print(f"- Document ID: {document['documentId']}")
        print(f"- Document Name: {document['documentName']}")
        print(f"- Number of Questions: {document['numQuestions']}")

        # Show question IDs for reference
        for i, question in enumerate(document['questions']):
            print(f"- Question {i + 1} ID: {question['_id']}")
            print(f"  Text: {question['text']}")
            print(f"  Clean Text: {question['clean_text']}")
            print(f"  Mark: {question['mark']}")


        # Example: Add a new question
        new_question_id = db.add_question_to_document(doc_id, "New question with [9]")
        print(f"Added new question with ID: {new_question_id}")

        # Example: Recalculate average confidence
        db.recalculate_average_confidence(doc_id)

        # List all documents
        documents = db.list_bloom_documents()
        print(documents)
        print(f"Total documents: {len(documents)}")

        # Close connection
        db.close_connection()

    except ConnectionError as e:
        print(f"Could not connect to MongoDB: {e}")
        print("Make sure MongoDB is installed and running locally on port 27017")
    except Exception as e:
        print(f"An error occurred: {e}")'''