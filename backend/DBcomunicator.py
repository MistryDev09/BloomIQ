import json

from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, OperationFailure
from typing import Dict, Any, Optional, List, Union
import uuid
import re
from bson import ObjectId
from datetime import datetime

'''Text Manager'''
from backend.text_Manager import text_Manager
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
            document_id (str): Optional custom document ID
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

                one_question = {
                    "_id": self.generate_question_id(),
                    "text": text,
                    "clean_text": clean_text,
                    "mark": mark,
                    "flag": 0, # -1 = unclassified, 0 = classified, 1 = reviewed
                    "label": None,  # To be populated by classification service
                    "classifications": []  # To be populated by classification service
                }
                questions.append(one_question)

            # Create the document structure
            document = {
                "_id": document_id,
                "documentId": document_id,
                "documentName": document_name,
                "numQuestions": len(questions),
                "averageConfidence": 0.0,
                "questions": questions,
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            }

            result = collection.insert_one(document)
            print(f"Created Bloom classification document: {document_id}")
            return document_id

        except Exception as e:
            print(f"Error creating Bloom document: {e}")
            raise

    def update_question_classifications(self,
                                        document_id: str,
                                        question_id: str,
                                        list_of_classifications: List[Dict[Any, Any]],
                                        collection_name: str = "bloom_classifications") -> bool:
        """
        Update the classifications for a specific question.

        Args:
            document_id (str): Document ID
            question_id (str): Question ID within the document
            list_of_classifications (List[Dict]): List of classification results
            collection_name (str): Collection name

        Returns:
            bool: True if successful, False otherwise

        """
        try:
            collection = self.db[collection_name]

            sorted_results = sorted(list_of_classifications[0], key=lambda x: x['score'], reverse=True)
            new_label = sorted_results[0]['label']

            # Update the specific question's classifications
            result = collection.update_one(
                {
                    "_id": document_id,
                    "questions._id": question_id
                },
                {
                    "$set": {
                        "questions.$.label": new_label,
                        "questions.$.classifications": sorted_results,
                        "updated_at": datetime.now()
                    }
                }
            )

            if result.modified_count > 0:
                # Recalculate average confidence
                self._recalculate_average_confidence(document_id, collection_name)
                return True

            return False

        except Exception as e:
            print(f"Error updating question classifications: {e}")
            return False

    def update_question_text(self,
                             document_id: str,
                             question_id: str,
                             new_text: str,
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

            # Extract mark and clean text
            clean_text, mark = text_manager.extract_mark_from_text(new_text)

            # Update the specific question
            result = collection.update_one(
                {
                    "_id": document_id,
                    "questions._id": question_id
                },
                {
                    "$set": {
                        "questions.$.text": new_text,
                        "questions.$.clean_text": clean_text,
                        "questions.$.mark": mark,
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
                                 list_of_classifications: List[Dict[Any, Any]] = None,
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
            sorted_results = sorted(list_of_classifications[0], key=lambda x: x['score'], reverse=True)
            new_label = sorted_results[0]['label']

            new_question = {
                "_id": question_id,
                "text": question_text,
                "clean_text": clean_text,
                "mark": mark,
                "flag": -1,  # -1 = unclassified, 0 = classified, 1 = reviewed
                "label": new_label,  # To be populated by classification service
                "classifications": list_of_classifications  # To be populated by classification service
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


    def recalculate_average_confidence(self, document_id: str, collection_name: str):
        """Recalculate and update the average confidence for a document."""
        try:
            collection = self.db[collection_name]
            document = collection.find_one({"_id": document_id})

            if not document or not document.get("questions"):
                return

            total_confidence = 0
            classified_questions = 0

            for question in document["questions"]:
                classifications = question.get("classifications", [])
                if classifications:
                    # Get the highest confidence score (first classification)
                    max_confidence = max(cls.get("confidence_score", 0) for cls in classifications)
                    total_confidence += max_confidence
                    classified_questions += 1

            # Calculate average
            avg_confidence = total_confidence / classified_questions if classified_questions > 0 else 0

            # Update document
            collection.update_one(
                {"_id": document_id},
                {"$set": {"averageConfidence": round(avg_confidence, 6)}}
            )

        except Exception as e:
            print(f"Error recalculating average confidence: {e}")

    def get_bloom_document(self, document_id: str, collection_name: str = "bloom_classifications") -> Optional[
        Dict[str, Any]]:
        """
        Retrieve a Bloom classification document by ID.

        Args:
            document_id (str): Document ID
            collection_name (str): Collection name

        Returns:
            Optional[Dict[str, Any]]: Document data or None if not found
        """
        try:
            collection = self.db[collection_name]
            document = collection.find_one({"_id": document_id})
            return document
        except Exception as e:
            print(f"Error retrieving Bloom document: {e}")
            return None

    def get_question_by_id(self, document_id: str, question_id: str, collection_name: str = "bloom_classifications") -> \
    Optional[Dict[str, Any]]:
        """
        Get a specific question from a document by question ID.

        Args:
            document_id (str): Document ID
            question_id (str): Question ID
            collection_name (str): Collection name

        Returns:
            Optional[Dict[str, Any]]: Question data or None if not found
        """
        try:
            collection = self.db[collection_name]
            document = collection.find_one(
                {"_id": document_id},
                {"questions": {"$elemMatch": {"_id": question_id}}}
            )

            if document and document.get("questions"):
                return document["questions"][0]
            return None

        except Exception as e:
            print(f"Error retrieving question by ID: {e}")
            return None

    def list_bloom_documents(self, collection_name: str = "bloom_classifications") -> List[Dict[str, Any]]:
        """
        List all Bloom classification documents with basic info.

        Args:
            collection_name (str): Collection name

        Returns:
            List[Dict[str, Any]]: List of document summaries
        """
        try:
            collection = self.db[collection_name]
            documents = collection.find(
                {},
                {
                    "documentId": 1,
                    "documentName": 1,
                    "numQuestions": 1,
                    "avgConf": 1,
                    "created_at": 1,
                    "updated_at": 1
                }
            )
            return list(documents)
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


# Example usage
if __name__ == "__main__":
    try:
        # Initialize the database communicator
        db = dbCommunicator()

        # Example question texts with various mark formats
        question_texts = [
            "Build a Flask API that classifies Bloom levels for each question.  [7]",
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
            document_name="Test Document 2",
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

        # Example: Update classifications for the first question
        first_question_id = document['questions'][0]['_id']
        sample_classifications = [
            {"label": "Apply", "confidence_score": 0.82, "confidence_percentage": "82.00%"},
            {"label": "Analyze", "confidence_score": 0.12, "confidence_percentage": "12.00%"},
            {"label": "Understand", "confidence_score": 0.06, "confidence_percentage": "6.00%"}
        ]

        success = db.update_question_classifications(doc_id, first_question_id, sample_classifications)
        print(f"Updated classifications: {success}")

        # Example: Update question text
        success = db.update_question_text(doc_id, first_question_id, "Mark: 85 | Updated question text here.")
        print(f"Updated question text: {success}")

        # Example: Add a new question
        new_question_id = db.add_question_to_document(doc_id, "New question with Mark: 90")
        print(f"Added new question with ID: {new_question_id}")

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
        print(f"An error occurred: {e}")