import asyncio
import sys

from app.services.gemini_vision_service import analyze_report
from app.services.image_prep import prepare_image

path = sys.argv[1] if len(sys.argv) > 1 else "sample_report.jpg"

with open(path, "rb") as f:
    raw = f.read()

small = prepare_image(raw)
print(f"Original: {len(raw) / 1_000_000:.2f} MB")
print(f"Sent to Gemini: {len(small) / 1_000_000:.2f} MB")

result = asyncio.run(analyze_report(raw, "en"))
print(result)