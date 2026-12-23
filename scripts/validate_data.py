"""Validate tw-market-hub JSON files without external dependencies."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED = {
    "data/morning/latest.json": [
        "schemaVersion", "type", "date", "displayDate", "updatedAt", "updatedLabel",
        "headline", "focusPoints", "markets", "usTwLinks", "omittedStocks",
        "news", "economicCalendar", "calendarNote", "disclaimer",
    ],
    "data/after-hours/latest.json": [
        "schemaVersion", "type", "date", "displayDate", "updatedAt", "updatedLabel",
        "headline", "kpis", "institutional", "futuresChips", "heavyweights", "sectorRotation",
    ],
    "data/analysts/latest.json": [
        "schemaVersion", "type", "date", "displayDate", "updatedAt",
        "isPlaceholder", "consensus", "channels",
    ],
    "data/radar/latest.json": [
        "schemaVersion", "type", "date", "displayDate", "updatedAt", "updatedLabel",
        "marketOutlook", "strongSectors", "weakeningSectors", "roundLevels", "intradaySignals",
    ],
    "data/manifest.json": ["siteName", "schemaVersion", "generatedAt", "sections"],
}


def main() -> int:
    errors = []
    for rel, keys in REQUIRED.items():
        path = ROOT / rel
        if not path.exists():
            errors.append(f"MISSING: {rel}")
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"INVALID JSON ({rel}): {exc}")
            continue
        missing = [k for k in keys if k not in data]
        if missing:
            errors.append(f"MISSING KEYS ({rel}): {', '.join(missing)}")
        if rel == "data/analysts/latest.json":
            for idx, ch in enumerate(data.get("channels", [])):
                if ch.get("stance") not in ("bullish", "neutral", "bearish"):
                    errors.append(f"INVALID stance in channels[{idx}]: {ch.get('stance')}")

    if errors:
        print("VALIDATION FAILED:")
        for e in errors:
            print(f"  - {e}")
        return 1

    print("ALL JSON FILES VALID")
    return 0


if __name__ == "__main__":
    sys.exit(main())
