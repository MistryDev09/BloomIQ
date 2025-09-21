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

        pattern = r'\s*\[(\d+)\]\s*$'
        match = re.search(pattern, text)

        if match:
            mark = int(match.group(1))
            clean_text = re.sub(pattern, '', text).strip()
            return clean_text, mark
        else:
            return text.strip(), None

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

