from transformers import pipeline



class ModelManager:
    """
        A singleton-like class that manages the Bloom's taxonomy classification model.

    """

    # shared instance of the model
    model = None

    def __init__(self):
        # Only load the model once for the entire class
        if ModelManager.model is None:
            print("Loading model...")
            # Load the model from huggingface
            ModelManager.model = pipeline("text-classification", model="uw-vta/bloominzer-0.1", top_k=None)
            print("Model loaded...")

    def compute_question(self, question):
        """
            Classify a question according to Bloom's taxonomy levels.

            :param:
                question (str): The question text to be classified

            :returns:
                list: A list of dictionaries sorted by confidence score (highest first).
                      Each dictionary contains:
                      - 'label': The Bloom's taxonomy label
                      - 'score': Confidence score between 0 and 1
        """
        model_results = ModelManager.model(question)
        #sort results by score in descending order
        sorted_results = sorted(model_results[0], key=lambda x: x['score'], reverse=True)
        return sorted_results