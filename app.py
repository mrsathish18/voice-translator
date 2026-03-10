from flask import Flask, render_template, request, jsonify
from deep_translator import GoogleTranslator
import os

# Flask application setup
app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json()
    text = data.get("text")
    output_lang = data.get("output_lang")
    
    if not text:
        return jsonify({"error": "No text provided"}), 400

    try:
        # Use deep-translator (No API Key required)
        # Always use source='auto' to detect language (Tamil, English, etc.)
        translation = GoogleTranslator(source='auto', target=output_lang).translate(text)
        
        if not translation:
             return jsonify({"translation": "Error: Could not translate the text."}), 500
             
        return jsonify({"translation": translation})
    except Exception as e:
        return jsonify({"translation": f"Translation Error: {str(e)}"}), 500

if __name__ == "__main__":
    # Ensure port 5005 is used for reliability
    app.run(debug=True, port=5005)
