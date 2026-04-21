from flask import Flask, render_template, request, jsonify
import pickle
import os
import json
import re

app = Flask(__name__)

# Load Models
MODEL_DIR = "models"
try:
    with open(os.path.join(MODEL_DIR, 'sms_model.pkl'), 'rb') as f:
        sms_model = pickle.load(f)
    with open(os.path.join(MODEL_DIR, 'email_model.pkl'), 'rb') as f:
        email_model = pickle.load(f)
    with open(os.path.join(MODEL_DIR, 'phone_db.json'), 'r') as f:
        phone_db = json.load(f)
    print("Models loaded successfully.")
except Exception as e:
    print(f"Error loading models: {e}")
    print("Did you run train_models.py?")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict_sms', methods=['POST'])
def predict_sms():
    data = request.json
    message = data.get('message', '')
    prediction = sms_model.predict([message])[0]
    # Get probability
    proba = sms_model.predict_proba([message])[0][1] * 100
    
    result = "SPAM" if prediction == 1 else "HAM"
    return jsonify({'result': result, 'confidence': round(proba, 2)})

@app.route('/predict_email', methods=['POST'])
def predict_email():
    data = request.json
    content = data.get('content', '')
    # Simple heuristic: Check for HTML tags usually found in spam
    html_score = 0
    if "<br>" in content or "<html>" in content:
        html_score = 10
        
    prediction = email_model.predict([content])[0]
    proba = email_model.predict_proba([content])[0][1] * 100 + html_score
    proba = min(proba, 99.9) # Cap at 99.9
    
    result = "SPAM" if prediction == 1 else "HAM"
    return jsonify({'result': result, 'confidence': round(proba, 2)})

@app.route('/scan_phone', methods=['POST'])
def scan_phone():
    data = request.json
    raw = data.get('number', '').strip()
    
    # Clean number: keep only digits and +
    number = ''.join(c for c in raw if c.isdigit() or c == '+')
    
    status = "SAFE"
    reason = "No records found."
    risk_level = 10
    
    # FIXED: Use the correct key from your train_models.py
    blacklist = phone_db.get('blacklist', [])   # <-- changed from 'blacklist'
    
    if number in blacklist:
        status = "MALICIOUS"
        reason = "Number found in Global Blacklist."
        risk_level = 95
    else:
        for prefix in phone_db.get('suspicious_prefixes', []):
            if number.startswith(prefix):
                status = "DANGER"
                reason = f"Originates from high-risk region ({prefix})."
                risk_level = 75
                break
                
    return jsonify({
        'result': status,
        'reason': reason,
        'risk': risk_level
    })
if __name__ == '__main__':
    app.run(debug=True)
