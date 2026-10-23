import pandas as pd
import json
from pathlib import Path


APP_ROOT = Path(__file__).resolve().parents[2]
DATASETS_DIR = APP_ROOT / "storage" / "datasets"

TOPICS_PATH = DATASETS_DIR / "webis-argquality20-topics.csv"
OUTPUT_PATH = DATASETS_DIR / "topic_mapping.json"


# Load topic dataset
df = pd.read_csv(TOPICS_PATH)

print("Topics dataset loaded successfully!")
print("Records:", len(df))
print("Columns:", df.columns.tolist())


# Create Topic ID -> Long Query mapping
topic_mapping = {}

for _, row in df.iterrows():

    topic_id = str(int(row["Topic ID"]))

    topic_text = str(
        row["Long Query"]
    ).strip()

    topic_mapping[topic_id] = topic_text


# Save mapping
with open(
    OUTPUT_PATH,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        topic_mapping,
        f,
        indent=4,
        ensure_ascii=False
    )


print("\nTopics found:", len(topic_mapping))

print("\nTopic mapping:")

for topic_id, topic in topic_mapping.items():

    print(
        f"{topic_id} -> {topic}"
    )


print("\nSaved successfully:")
print(OUTPUT_PATH)