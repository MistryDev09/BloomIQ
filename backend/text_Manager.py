import re
from Model_Manager import ModelManager


'''MODEL LOADING'''
model = ModelManager()

class text_Manager:

    def __init__(self):
        pass

    @staticmethod #prevents passing two arguments
    def extract_mark_from_text(text: str):
        """
        Extract mark from text and return clean text and mark value.
        Supports formats like: "Mark: 78 |", "[MARK=72]", "(Mark: 65)"

        Args:
            text (str): Original text that may contain mark information

        Returns:
            tuple[str, Optional[int]]: (clean_text, mark_value)
        """

        # Pattern to match question numbering at the beginning (e.g., "a)", "1.", "2)", "i.", etc.)
        question_number_pattern = r'^\s*[a-zA-Z0-9]+[.)]\s*'

        # Pattern to match mark at the end (e.g., "[1]", "[78]", etc.)
        mark_pattern = r'\s*\[(\d+)\]\s*$'

        # Extract mark
        mark_match = re.search(mark_pattern, text)
        mark = int(mark_match.group(1)) if mark_match else None

        # Remove mark from text
        clean_text = re.sub(mark_pattern, '', text)

        # Remove question numbering from the beginning
        clean_text = re.sub(question_number_pattern, '', clean_text)

        #return cleaned text without whitespace and mark
        return clean_text.strip(), mark

    @staticmethod
    def generate_classifications(clean_text: str):
        """
        Generate classifications for the given clean text using ModelManager.

        Args:
            clean_text (str): Text without mark information

        Returns:
            list[dict]: List of classification results
        """
        classifications = model.compute_question(clean_text)

        return classifications

