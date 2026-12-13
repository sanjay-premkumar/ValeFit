"""Compile the weekly coach for offline use, or query it through FastAPI."""
import json
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Week(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    metric: Literal["Steps", "Water", "Sleep"]
    recorded: int = Field(ge=0, le=7)
    met: int = Field(ge=0, le=7)

    @model_validator(mode="after")
    def check_counts(self):
        if self.met > self.recorded:
            raise ValueError("More goals met than days recorded")
        return self


TIPS = {
    "Steps": {
        "start": "Check step access in Profile and carry your iPhone on your next walk.",
        "plan": "Pick a familiar route and choose a time that fits your day.",
        "repeat": "Think back to a day you met your goal. Which part of that routine could you repeat?",
    },
    "Water": {
        "start": "Log a drink after your next meal to start your water history.",
        "plan": "Try logging drinks as you go. A missing entry can make a day look low.",
        "repeat": "Keep the logging cue that worked best this week, like finishing lunch.",
    },
    "Sleep": {
        "start": "Review your last sleep window in Log and adjust it before saving.",
        "plan": "Compare bedtime and wake time on two nights. Pick one part of your routine to keep consistent.",
        "repeat": "Look at a night you rated highly. What helped you wind down?",
    },
}


def insight(week: Week):
    if not week.recorded:
        state = "start"
    elif week.recorded < 3:
        state = "building"
    elif week.met == week.recorded:
        state = "steady"
    elif week.met * 2 >= week.recorded:
        state = "repeat"
    else:
        state = "plan"
    common = {
        "building": "Collect at least three days before comparing your routine.",
        "steady": "You reached your target on every recorded day. Keep it if it still suits you.",
    }
    return {"state": state, "tip": {**common, **TIPS[week.metric]}[state]}


def compile_rules():
    return {
        metric: [[insight(Week(metric=metric, recorded=n, met=m))
                  for m in range(n + 1)] for n in range(8)]
        for metric in TIPS
    }


OUTPUT = Path(__file__).resolve().parents[1] / "mobile/src/coach.json"
if __name__ == "__main__":
    OUTPUT.write_text(json.dumps(compile_rules(), indent=2) + "\n")
