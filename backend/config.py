"""Flask backend for ElectroBill Predictor."""
import os

class Config:
    """App configuration."""
    SECRET_KEY = os.environ.get('SECRET_KEY', 'electrobill-dev-key')
    DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
    MODELS_DIR = os.path.join(os.path.dirname(__file__), 'saved_models')
    DEBUG = True
