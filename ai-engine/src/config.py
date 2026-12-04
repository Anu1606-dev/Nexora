import os
from pathlib import Path

from dotenv import load_dotenv

AI_ENGINE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = AI_ENGINE_DIR.parent

load_dotenv(PROJECT_ROOT / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
