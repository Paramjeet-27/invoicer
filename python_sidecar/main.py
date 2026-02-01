import sys
import json
import os
import queue
import sounddevice as sd
import vosk
import sqlite3
import re
import difflib

# Configuration
script_dir = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(script_dir, "model")
DB_PATH = os.path.join(os.path.dirname(script_dir), "database.sqlite")
SAMPLE_RATE = 16000

q = queue.Queue()

# Simple Number Mapping
NUMBER_MAP = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10
}

def get_products():
    """Fetch active products and their aliases from the DB."""
    products = []
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, aliases FROM products WHERE is_active = 1")
        rows = cursor.fetchall()
        for row in rows:
            aliases = json.loads(row[2]) if row[2] else []
            products.append({
                "id": row[0],
                "name": row[1].lower(),
                "aliases": [a.lower() for a in aliases]
            })
        conn.close()
    except Exception as e:
        print(f"DB Error: {e}", file=sys.stderr)
    return products

def parse_intent(text, products):
    """Refined matching: Strict word boundary detection."""
    text = text.lower()
    
    # 1. Identify Action
    action = "UNKNOWN"
    if re.search(r"\b(add|plus|put|include|eight|had|at)\b", text): action = "ADD"
    elif re.search(r"\b(remove|delete|minus|cancel|no|reject)\b", text): action = "REMOVE"
    elif re.search(r"\b(clear|wipe|reset|empty)\b", text): action = "CLEAR"
    elif re.search(r"\b(save|print|finalize|finish|safe)\b", text): action = "SAVE"

    # 2. Identify Quantity
    qty = 1
    for word in text.split():
        if word.isdigit():
            qty = int(word)
            break
        if word in NUMBER_MAP:
            qty = NUMBER_MAP[word]
            break

    # 3. Identify Product
    best_match = None
    highest_score = 0
    
    for p in products:
        p_name = p["name"]
        
        # Word boundary match (Strongest)
        if re.search(r"\b" + re.escape(p_name) + r"\b", text):
            score = 1.0
        else:
            score = 0
            for alias in p["aliases"]:
                if re.search(r"\b" + re.escape(alias) + r"\b", text):
                    score = 0.95
                    break
            
            # Fuzzy fallback ONLY for very high similarity (dish watch -> dishwash)
            if score == 0:
                for word in text.split():
                    if len(word) < 4: continue 
                    s = difflib.SequenceMatcher(None, p_name, word).ratio()
                    if s > 0.8: # Very strict threshold
                        score = s

        if score > highest_score:
            highest_score = score
            best_match = p

    # Threshold: If it's not a 80% match or a direct word match, ignore it.
    if highest_score < 0.8:
        best_match = None

    return {
        "action": action,
        "product": best_match["name"] if best_match else None,
        "product_id": best_match["id"] if best_match else None,
        "quantity": qty,
        "confidence": round(highest_score, 2),
        "raw_text": text
    }

def callback(indata, frames, time, status):
    if status:
        print(status, file=sys.stderr)
    q.put(bytes(indata))

def main():
    vosk.SetLogLevel(-1)

    if not os.path.exists(MODEL_PATH):
        print(json.dumps({"error": "Model not found. Run download_model.py"}))
        return

    print("\n" + "="*40)
    print("      INVOICER VOICE BRAIN READY")
    print("="*40)
    
    products = get_products()
    
    # --- NEW: Build Grammar List ---
    # This forces the AI to only 'hear' our specific vocabulary
    vocab = {"add", "remove", "clear", "save", "print", "invoice", "bill", "the", "items", "liquid"}
    vocab.update(NUMBER_MAP.keys())
    for i in range(1, 21): vocab.add(str(i)) # Numbers 1-20
    
    for p in products:
        # Add every word from the product name and aliases to the allowed vocabulary
        words = re.findall(r'\w+', p["name"].lower())
        vocab.update(words)
        for alias in p["aliases"]:
            vocab.update(re.findall(r'\w+', alias.lower()))
    
    # Add common mishearings to grammar so they are recognized but we can map them
    vocab.update(["noise", "safe", "hand", "wash", "soap", "later", "liter"])
    
    grammar_list = sorted(list(vocab))
    grammar_json = json.dumps(grammar_list)
    # -------------------------------

    print(f"STATUS: Loading HIGH-ACCURACY Model (1.6GB)...")
    print("        (This takes about 20-30 seconds, please wait)")
    print("-" * 40)

    try:
        model = vosk.Model(MODEL_PATH)
        rec = vosk.KaldiRecognizer(model, SAMPLE_RATE)
        
        with sd.RawInputStream(samplerate=SAMPLE_RATE, blocksize=4000, device=None, dtype='int16',
                               channels=1, callback=callback):
            
            print("\n>>> SUCCESS: AI IS READY!")
            print(">>> MICROPHONE ACTIVE: Start speaking now...")
            
            while True:
                data = q.get()
                if rec.AcceptWaveform(data):
                    res = json.loads(rec.Result())
                    raw_text = res.get('text', '')
                    
                    if raw_text:
                        print(f"\r[FINAL] \"{raw_text}\"")
                        print("-" * 30)
                        
                        # Background intent parsing (silent)
                        intent = parse_intent(raw_text, products)
                        
                        # Output JSON for application
                        sys.stdout.write(json.dumps(intent) + "\n")
                        sys.stdout.flush()
                else:
                    # Partial result (shows words as you speak)
                    partial = json.loads(rec.PartialResult())
                    p_text = partial.get('partial', '')
                    if p_text:
                        print(f"\r[HEARING...] {p_text}", end='', flush=True)

    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)

if __name__ == "__main__":
    main()
