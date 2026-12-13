from fastapi import FastAPI

from coach import Week, insight

app = FastAPI(title="ValeFit", version="0.8.0")


@app.get("/health")
def health():
    return {"service": "valefit", "status": "ok"}


@app.post("/v1/insights")
def weekly_insights(week: Week):
    """Classify up to seven days using only counts. No account or storage."""
    return insight(week)
