import pandas as pd
import numpy as np
import pickle
import json
import os
import random
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

# --- Configuration ---
DATASET_DIR = "datasets"
MODEL_DIR = "models"
SMS_FILE = os.path.join(DATASET_DIR, "SMSSpamCollection")
PHONE_DB_FILE = os.path.join(MODEL_DIR, "phone_db.json")

if not os.path.exists(MODEL_DIR):
    os.makedirs(MODEL_DIR)

# --- 1. Train SMS Module ---
print(">>> Training SMS Module...")
try:
    # Load UCI SMS Data
    df = pd.read_csv(SMS_FILE, sep='\t', names=['label', 'message'])
    df['label_num'] = df.label.map({'ham': 0, 'spam': 1})

    X = df.message
    y = df.label_num

    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42)

    # Create a pipeline: Vectorizer -> Classifier
    sms_pipeline = Pipeline([
        ('vectorizer', CountVectorizer()),
        ('classifier', MultinomialNB())
    ])

    sms_pipeline.fit(X_train, y_train)
    
    # Save the model
    with open(os.path.join(MODEL_DIR, 'sms_model.pkl'), 'wb') as f:
        pickle.dump(sms_pipeline, f)
    print(" [✓] SMS Model Trained and Saved.")

except Exception as e:
    print(f" [!] Error training SMS model: {e}")
    print("     Ensure 'SMSSpamCollection' is in the 'datasets' folder.")

# --- 2. Train Email Module (Simplified for Demo) ---
# Note: For the full SpamAssassin corpus, you would parse separate files.
# Here we train on a combined synthetic + subset logic for demonstration.
print(">>> Training Email Module...")
email_data = [
    ("Win a free lottery now click here", 1),
    ("Meeting minutes attached for review", 0),
    ("Your account has been compromised update password", 1),
    ("Hi, let's grab lunch tomorrow", 0),
    ("Cheap meds and viagra for sale", 1),
    ("Project deadline extended", 0),
    ("Claim your inheritance from the prince", 1),
    ("See you at the conference", 0)
]
# If you have real email data in CSV, load it here instead.
df_email = pd.DataFrame(email_data, columns=['text', 'spam'])

email_pipeline = Pipeline([
    ('vectorizer', CountVectorizer()),
    ('classifier', MultinomialNB())
])
email_pipeline.fit(df_email['text'], df_email['spam'])

with open(os.path.join(MODEL_DIR, 'email_model.pkl'), 'wb') as f:
    pickle.dump(email_pipeline, f)
print(" [✓] Email Model Trained (Demo Version) and Saved.")

# --- 3. Generate Mock Phone Database ---
print(">>> Generating Phone Intelligence DB...")
phone_db = {
    "blacklist": [
        "1234567890", "+1555000999", "9988776655", "8001234567","8111111111","1111111111","0123456789","8555550111","8665550188",
        "7700900123","491570006","9999900000","0000090909","9009009000","8888888888","7777777777","6666666666","5555555555","4444444444",
        "3333333333","2222222222","1231231234","3213214321","7894561230","6543217890","9876543210","5550005555","4440004444","3330003333","2220002222","1110001111",
        "0000000000","9999999999","8880008888","7770007777","6660006666","5550005555","4440004444","3330003333","2220002222","1110001111"
    ],
    "suspicious_prefixes": ["+234", "+881", "900","+143","+1555","+1666","+1777","+1888","+1999"],
    "country_codes": {
        "+1": "USA/Canada", "+91": "India", "+44": "UK", "+234": "Nigeria","USA" : "+1"
    }
}
# Generate some random spam numbers for effect
for _ in range(50):
    phone_db["blacklist"].append(str(random.randint(7000000000, 9999999999)))

with open(PHONE_DB_FILE, 'w') as f:
    json.dump(phone_db, f)
print(" [✓] Phone Database Generated.")

print("\nAll systems ready. You can now run app.py")