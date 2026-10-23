import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import GroupShuffleSplit, GroupKFold
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.linear_model import Ridge, LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# ============================================================
# PATHS
# ============================================================

APP_ROOT = Path(__file__).resolve().parents[2]
DATASETS_DIR = APP_ROOT / "storage" / "datasets"
OUTPUT_MODELS_DIR = APP_ROOT / "storage" / "models"
OUTPUT_MODELS_DIR.mkdir(parents=True, exist_ok=True)

DATASET_PATH = DATASETS_DIR / "webis-argquality20.csv"
TOPICS_PATH = DATASETS_DIR / "webis-argquality20-topics.csv"
TOPIC_MAPPING_PATH = DATASETS_DIR / "topic_mapping.json"


# ============================================================
# LOAD DATASETS
# ============================================================

df = pd.read_csv(DATASET_PATH)

print("Argument dataset loaded!")
print("Records:", len(df))

# ============================================================
# CREATE TOPIC MAPPING
# ============================================================

if TOPICS_PATH.exists():
    topics_df = pd.read_csv(TOPICS_PATH)
    print("\nTopic dataset loaded!")
    print("Topics:", len(topics_df))
    topic_mapping = dict(zip(topics_df["Topic ID"], topics_df["Long Query"]))
    df["Topic"] = df["Topic ID"].map(topic_mapping)
elif TOPIC_MAPPING_PATH.exists():
    with open(TOPIC_MAPPING_PATH, "r", encoding="utf-8") as f:
        topic_mapping = json.load(f)
    df["Topic"] = df["Topic ID"].astype(str).map(topic_mapping)
    print("\nTopic mapping loaded from JSON!")

print("\nMissing topic mappings:", df["Topic"].isna().sum())


# ============================================================
# CLEAN TEXT
# ============================================================

df["Premise"] = df["Premise"].fillna("").astype(str)
df["Topic"] = df["Topic"].fillna("").astype(str)

df = df[
    (df["Premise"].str.strip() != "")
    & (df["Topic"].str.strip() != "")
].copy()

df["premise_word_count"] = df["Premise"].str.split().str.len()

print("\nArgument length statistics:")
print(
    df["premise_word_count"].describe(
        percentiles=[0.25, 0.50, 0.75, 0.90]
    )
)

print("\nRecords after cleaning:", len(df))


# ============================================================
# CREATE TOPIC + PREMISE INPUT
# Keep input format compatible with the current API.
# ============================================================

df["model_input"] = (
    "Topic: "
    + df["Topic"]
    + " Argument: "
    + df["Premise"]
)

print("\nExample model input:")
print(df["model_input"].iloc[0])


# ============================================================
# TARGETS
# ============================================================

targets = {
    "rhetorical_quality": "Rhetorical Quality",
    "logical_quality": "Logical Quality",
    "dialectical_quality": "Dialectical Quality",
    "combined_quality": "Combined Quality",
}


# ============================================================
# GROUPED TRAIN / TEST SPLIT
# Discussion IDs are kept separate between splits.
# ============================================================

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42,
)

train_idx, test_idx = next(
    splitter.split(df, groups=df["Discussion ID"])
)

train_df = df.iloc[train_idx].copy()
test_df = df.iloc[test_idx].copy()

print("\nTraining records:", len(train_df))
print("Testing records :", len(test_df))


# ============================================================
# GROUPED VALIDATION SPLIT INSIDE TRAINING DATA
# Used only to select the model.
# The final test set remains untouched until evaluation.
# ============================================================

validation_splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=123,
)

fit_idx, val_idx = next(
    validation_splitter.split(
        train_df,
        groups=train_df["Discussion ID"],
    )
)

fit_df = train_df.iloc[fit_idx].copy()
val_df = train_df.iloc[val_idx].copy()

print("\nModel-fitting records:", len(fit_df))
print("Validation records   :", len(val_df))


# ============================================================
# MODEL BUILDERS
# ============================================================

def build_word_model():
    return Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                max_features=10000,
                ngram_range=(1, 2),
                min_df=2,
                sublinear_tf=True,
                stop_words="english",
            ),
        ),
        ("model", Ridge(alpha=2.0)),
    ])


def build_word_char_model():
    combined_features = FeatureUnion([
        (
            "word_tfidf",
            TfidfVectorizer(
                max_features=10000,
                ngram_range=(1, 2),
                min_df=2,
                sublinear_tf=True,
                stop_words="english",
            ),
        ),
        (
            "char_tfidf",
            TfidfVectorizer(
                analyzer="char_wb",
                ngram_range=(3, 5),
                max_features=20000,
                min_df=2,
                sublinear_tf=True,
            ),
        ),
    ])

    return Pipeline([
        ("features", combined_features),
        ("model", Ridge(alpha=2.0)),
    ])


candidates = {
    "word_only": build_word_model,
    "word_plus_char": build_word_char_model,
}


# ============================================================
# SAVE TARGET STATISTICS
# Use the training partition, not validation/test labels.
# ============================================================

content_target_stats = {}

for model_name, target_column in targets.items():
    target_std = float(train_df[target_column].std())

    if target_std <= 0:
        raise ValueError(
            f"Invalid target standard deviation: {target_column}"
        )

    content_target_stats[model_name] = {
        "mean": float(train_df[target_column].mean()),
        "std": target_std,
    }

stats_path = OUTPUT_MODELS_DIR / "content_target_stats.json"

with open(stats_path, "w", encoding="utf-8") as file:
    json.dump(content_target_stats, file, indent=4)

print("\nContent target statistics saved:")
print(stats_path)


# ============================================================
# TRAIN, SELECT, CALIBRATE, AND EVALUATE EACH TARGET
# ============================================================

for model_name, target_column in targets.items():

    print("\n" + "=" * 65)
    print(f"MODEL COMPARISON: {model_name.upper()}")
    print("=" * 65)

    y_fit = fit_df[target_column]
    y_val = val_df[target_column]

    validation_results = {}

    # --------------------------------------------------------
    # 1. Select model using validation MAE
    # --------------------------------------------------------

    for candidate_name, builder in candidates.items():
        candidate = builder()
        candidate.fit(fit_df["model_input"], y_fit)

        val_predictions = candidate.predict(val_df["model_input"])

        val_mae = mean_absolute_error(y_val, val_predictions)
        val_rmse = mean_squared_error(y_val, val_predictions) ** 0.5
        val_r2 = r2_score(y_val, val_predictions)

        validation_results[candidate_name] = {
            "mae": val_mae,
            "rmse": val_rmse,
            "r2": val_r2,
        }

        print(
            f"{candidate_name:16s} | "
            f"MAE: {val_mae:.4f} | "
            f"RMSE: {val_rmse:.4f} | "
            f"R2: {val_r2:.4f}"
        )

    selected_name = min(
        validation_results,
        key=lambda name: validation_results[name]["mae"],
    )

    print("\nSelected model:", selected_name)

    # --------------------------------------------------------
    # 2. Fit calibrator using grouped out-of-fold predictions
    #    from the complete training partition.
    #    Each row is predicted by a model that did not train
    #    on that row or its Discussion ID group.
    # --------------------------------------------------------

    unique_groups = train_df["Discussion ID"].nunique()
    n_splits = min(5, unique_groups)

    if n_splits < 2:
        raise ValueError(
            "At least two distinct Discussion ID groups are required "
            "for grouped out-of-fold calibration."
        )

    oof_predictions = np.empty(len(train_df), dtype=float)
    group_kfold = GroupKFold(n_splits=n_splits)

    for oof_train_idx, oof_val_idx in group_kfold.split(
        train_df,
        train_df[target_column],
        groups=train_df["Discussion ID"],
    ):
        oof_model = candidates[selected_name]()

        oof_model.fit(
            train_df.iloc[oof_train_idx]["model_input"],
            train_df.iloc[oof_train_idx][target_column],
        )

        fold_predictions = oof_model.predict(
            train_df.iloc[oof_val_idx]["model_input"]
        )

        oof_predictions[oof_val_idx] = fold_predictions

    calibrator = LinearRegression()
    calibrator.fit(
        oof_predictions.reshape(-1, 1),
        train_df[target_column].to_numpy(),
    )

    calibrator_path = OUTPUT_MODELS_DIR / f"{model_name}_calibrator.pkl"
    joblib.dump(calibrator, calibrator_path)
    print("Saved OOF calibrator:", calibrator_path)

    # --------------------------------------------------------
    # 3. Fit selected model on the complete training partition
    # --------------------------------------------------------

    selected_model = candidates[selected_name]()
    selected_model.fit(
        train_df["model_input"],
        train_df[target_column],
    )

    # --------------------------------------------------------
    # 4. Evaluate on the untouched held-out test partition
    # --------------------------------------------------------

    predictions = selected_model.predict(test_df["model_input"])
    actual = test_df[target_column].to_numpy()

    calibrated_predictions = calibrator.predict(
        predictions.reshape(-1, 1)
    )

    raw_mae = mean_absolute_error(actual, predictions)
    raw_rmse = mean_squared_error(actual, predictions) ** 0.5
    raw_r2 = r2_score(actual, predictions)
    raw_correlation = pd.Series(predictions).corr(
        pd.Series(actual)
    )

    calibrated_mae = mean_absolute_error(
        actual,
        calibrated_predictions,
    )
    calibrated_rmse = (
        mean_squared_error(actual, calibrated_predictions) ** 0.5
    )
    calibrated_r2 = r2_score(actual, calibrated_predictions)
    calibrated_correlation = pd.Series(calibrated_predictions).corr(
        pd.Series(actual)
    )

    print("\n--- HELD-OUT TEST RESULTS: RAW ---")
    print(f"MAE                   : {raw_mae:.4f}")
    print(f"RMSE                  : {raw_rmse:.4f}")
    print(f"R2                    : {raw_r2:.4f}")
    print(f"Prediction correlation: {raw_correlation:.4f}")
    print(f"Actual score std      : {np.std(actual, ddof=1):.4f}")
    print(f"Predicted score std   : {np.std(predictions, ddof=1):.4f}")

    print("\n--- HELD-OUT TEST RESULTS: CALIBRATED ---")
    print(f"MAE                   : {calibrated_mae:.4f}")
    print(f"RMSE                  : {calibrated_rmse:.4f}")
    print(f"R2                    : {calibrated_r2:.4f}")
    print(f"Prediction correlation: {calibrated_correlation:.4f}")
    print(
        "Calibrated prediction std:",
        f"{np.std(calibrated_predictions, ddof=1):.4f}",
    )

    print("\nCalibration comparison:")
    if calibrated_mae < raw_mae:
        print("Calibration has lower test MAE on this split.")
    elif calibrated_mae > raw_mae:
        print("Calibration has higher test MAE on this split.")
    else:
        print("Raw and calibrated test MAE are equal on this split.")

    # Display examples for the raw model predictions.
    comparison = pd.DataFrame({
        "actual": actual,
        "predicted": predictions,
    })
    comparison["absolute_error"] = (
        comparison["actual"] - comparison["predicted"]
    ).abs()

    print("\nLowest predicted examples (raw model):")
    print(
        comparison.sort_values("predicted")
        .head(5)
        .round(3)
        .to_string(index=False)
    )

    print("\nHighest predicted examples (raw model):")
    print(
        comparison.sort_values("predicted", ascending=False)
        .head(5)
        .round(3)
        .to_string(index=False)
    )

    # --------------------------------------------------------
    # 5. Save model under the filename expected by api.py
    # --------------------------------------------------------

    model_path = OUTPUT_MODELS_DIR / f"{model_name}_model.pkl"
    joblib.dump(selected_model, model_path)

    print("\nSaved model:", model_path)


# ============================================================
# DONE
# ============================================================

print("\n" + "=" * 65)
print("ALL CONTENT MODELS TRAINED AND EVALUATED!")
print("=" * 65)

print("\nGenerated files:")
print("- rhetorical_quality_model.pkl")
print("- logical_quality_model.pkl")
print("- dialectical_quality_model.pkl")
print("- combined_quality_model.pkl")
print("- rhetorical_quality_calibrator.pkl")
print("- logical_quality_calibrator.pkl")
print("- dialectical_quality_calibrator.pkl")
print("- combined_quality_calibrator.pkl")
print("- content_target_stats.json")
