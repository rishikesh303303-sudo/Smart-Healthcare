import httpx

from app.core.config import settings

HEADERS = {"Authorization": f"Bearer {settings.groq_api_key}"}

# 1. Available models ki list
models = httpx.get("https://api.groq.com/openai/v1/models", headers=HEADERS, timeout=15)
print("MODELS STATUS:", models.status_code)
if models.status_code == 200:
    for m in models.json().get("data", []):
        print("  -", m.get("id"))
else:
    print(models.text[:300])

print("-" * 40)

# 2. Current .env wale model se chat call
print("TESTING MODEL:", settings.groq_model)
r = httpx.post(
    "https://api.groq.com/openai/v1/chat/completions",
    headers=HEADERS,
    json={
        "model": settings.groq_model,
        "messages": [{"role": "user", "content": "say hi"}],
        "max_tokens": 10,
    },
    timeout=15,
)
print("CHAT STATUS:", r.status_code)
print(r.text[:300])