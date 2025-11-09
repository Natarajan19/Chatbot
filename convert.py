import pandas as pd
import json
from pathlib import Path
import sys


def main():
    csv_path = Path(r"c:/placement-chatbot/clean_general_aptitude_dataset.csv")

    if not csv_path.exists():
        print(f"Error: CSV file not found at {csv_path}")
        sys.exit(1)

    # Try the default parser first, then fall back to a tolerant parser that skips bad lines.
    try:
        df = pd.read_csv(csv_path)
    except pd.errors.ParserError as e:
        print("Warning: default CSV parser failed with a ParserError:")
        print(f"  {e}")
        print("Retrying with engine='python' and skipping malformed lines (this will drop bad rows)...")
        try:
            df = pd.read_csv(csv_path, engine="python", on_bad_lines="skip")
        except Exception as e2:
            print("Failed to read CSV with fallback parser:")
            print(f"  {e2}")
            sys.exit(2)
    except Exception as e:
        print("Failed to read CSV:")
        print(f"  {e}")
        sys.exit(3)

    if df.empty:
        print("No data was read from the CSV file. Nothing to convert.")
        sys.exit(0)

    # Convert to JSON format
    questions_list = df.to_dict(orient="records")

    # Save as JSON next to this script
    out_path = Path(__file__).with_name("questions.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(questions_list, f, indent=4, ensure_ascii=False)

    print(f"JSON file created successfully at: {out_path} ({len(questions_list)} records)")


if __name__ == "__main__":
    main()
