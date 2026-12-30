from fastapi import FastAPI
from pydantic import BaseModel
import pandas as pd
import joblib
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware


ml_model = {}
@asynccontextmanager

async def lifespan(app:FastAPI):
    ml_model['model']= joblib.load('credit_risk_model.pkl')
    ml_model['threshold']=joblib.load('best_threshold.pkl')
    yield
    ml_model.clear()
app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
BASE = Path(__file__).parent
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")

class LoanApplication(BaseModel):
    person_age: int
    person_income: float
    person_home_ownership: str
    person_emp_length: str
    loan_intent: str
    loan_grade: str
    loan_amnt: float
    loan_int_rate: float
    loan_percent_income: float
    cb_person_default_on_file: str
    cb_person_cred_hist_length: int

@app.get("/")
def home():
    return FileResponse(BASE / "static" / "index.html")

@app.post("/predict")
def predict(data:LoanApplication):
    # Placeholder for prediction logic
    # In a real scenario, you would load your trained model and make predictions here
    input_df=pd.DataFrame([data.dict()])
    probability = float(ml_model['model'].predict_proba(input_df)[:, 1][0])
    threshold = float(ml_model["threshold"])
    prediction = int(probability >= threshold)
    return {"Default_probability": probability,
            "Default_prediction": prediction,
            "Threshold": threshold,
            "Result": "High risk" if prediction == 1 else "Low risk"}

    