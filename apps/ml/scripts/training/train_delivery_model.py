from pathlib import Path
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# =========================
# 1. Load dataset
# =========================

APP_ROOT = Path(__file__).resolve().parents[2]
DATASET_PATH = APP_ROOT / "storage" / "datasets" / "delivery_dataset.csv"
OUTPUT_MODELS_DIR = APP_ROOT / "storage" / "models"
OUTPUT_MODELS_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATASET_PATH)

features = [
    "speech_rate_wpm",
    "filler_count",
    "energy_stability",
    "pitch_variation"
]

X = df[features]

y_fluency = df["fluency"]
y_prosodic = df["prosodic"]


# =========================
# 2. Train/Test Split
# =========================

X_train, X_test, y_fluency_train, y_fluency_test = train_test_split(
    X,
    y_fluency,
    test_size=0.2,
    random_state=42
)

_, _, y_prosodic_train, y_prosodic_test = train_test_split(
    X,
    y_prosodic,
    test_size=0.2,
    random_state=42
)


print("Training records:", len(X_train))
print("Testing records:", len(X_test))


# =========================
# 3. Train Fluency Model
# =========================

fluency_model = RandomForestRegressor(
    n_estimators=200,
    random_state=42
)

fluency_model.fit(X_train, y_fluency_train)


# =========================
# 4. Train Prosodic Model
# =========================

prosodic_model = RandomForestRegressor(
    n_estimators=200,
    random_state=42
)

prosodic_model.fit(X_train, y_prosodic_train)


# =========================
# 5. Predictions
# =========================

fluency_pred = fluency_model.predict(X_test)
prosodic_pred = prosodic_model.predict(X_test)


# =========================
# 6. Evaluation
# =========================

print("\nFLUENCY MODEL")

print(
    "MAE  :",
    round(mean_absolute_error(y_fluency_test, fluency_pred), 4)
)

print(
    "RMSE :",
    round(mean_squared_error(y_fluency_test, fluency_pred) ** 0.5, 4)
)

print(
    "R2   :",
    round(r2_score(y_fluency_test, fluency_pred), 4)
)


print("\nPROSODIC MODEL")

print(
    "MAE  :",
    round(mean_absolute_error(y_prosodic_test, prosodic_pred), 4)
)

print(
    "RMSE :",
    round(mean_squared_error(y_prosodic_test, prosodic_pred) ** 0.5, 4)
)

print(
    "R2   :",
    round(r2_score(y_prosodic_test, prosodic_pred), 4)
)


# =========================
# 7. Feature Importance
# =========================

print("\nFLUENCY FEATURE IMPORTANCE")

for feature, importance in zip(
    features,
    fluency_model.feature_importances_
):
    print(f"{feature}: {importance:.4f}")


print("\nPROSODIC FEATURE IMPORTANCE")

for feature, importance in zip(
    features,
    prosodic_model.feature_importances_
):
    print(f"{feature}: {importance:.4f}")


# =========================
# 8. Save Models
# =========================

joblib.dump(
    fluency_model,
    OUTPUT_MODELS_DIR / "fluency_model.pkl"
)

joblib.dump(
    prosodic_model,
    OUTPUT_MODELS_DIR / "prosodic_model.pkl"
)

print("\nModels saved successfully!")
print(OUTPUT_MODELS_DIR / "fluency_model.pkl")
print(OUTPUT_MODELS_DIR / "prosodic_model.pkl")