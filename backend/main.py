from fastapi import FastAPI

app = FastAPI(title="ValeFit", version="0.1.0")


@app.get("/health")
def health():
    return {"service": "valefit", "status": "ok"}
