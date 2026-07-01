from flask import Flask, render_template, request, jsonify, send_from_directory
from deep_translator import GoogleTranslator
from gtts import gTTS
import os
import uuid

app = Flask(__name__)

AUDIO_DIR = os.path.join(os.path.dirname(__file__), "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

LANGUAGES = {
    "Hindi":    {"translate": "hi", "tts": "hi"},
    "English":  {"translate": "en", "tts": "en"},
    "Japanese": {"translate": "ja", "tts": "ja"},
    "Korean":   {"translate": "ko", "tts": "ko"},
    "Spanish":  {"translate": "es", "tts": "es"},
    "French":   {"translate": "fr", "tts": "fr"},
    "German":   {"translate": "de", "tts": "de"},
}

LANG_NAMES = {
    "hi": "Hindi", "en": "English", "ja": "Japanese",
    "ko": "Korean", "es": "Spanish", "fr": "French",
    "de": "German", "zh-CN": "Chinese", "ar": "Arabic",
    "pt": "Portuguese", "ru": "Russian", "it": "Italian",
    "ta": "Tamil", "te": "Telugu", "mr": "Marathi",
    "bn": "Bengali", "ur": "Urdu",
}


@app.route("/")
def index():
    return render_template("index.html", languages=list(LANGUAGES.keys()))


@app.route("/api/translate", methods=["POST"])
def translate_text():
    data = request.get_json(force=True)
    text = (data.get("text") or "").strip()
    target_lang = data.get("target_lang")

    if not text:
        return jsonify({"error": "Please enter some text to translate."}), 400
    if target_lang not in LANGUAGES:
        return jsonify({"error": "Unsupported target language."}), 400

    lang_info = LANGUAGES[target_lang]

    try:
        translator = GoogleTranslator(source="auto", target=lang_info["translate"])
        translated = translator.translate(text)
        detected_code = translator.source     # detected source language code
        detected_name = LANG_NAMES.get(detected_code, detected_code.upper())
    except Exception as e:
        return jsonify({"error": f"Translation failed: {str(e)}"}), 500

    # Generate TTS audio
    audio_filename = f"{uuid.uuid4().hex}.mp3"
    audio_path = os.path.join(AUDIO_DIR, audio_filename)

    try:
        gTTS(text=translated, lang=lang_info["tts"]).save(audio_path)
    except Exception as e:
        return jsonify({
            "translated_text": translated,
            "detected_lang": detected_name,
            "audio_url": None,
            "warning": f"Audio generation failed: {str(e)}"
        })

    return jsonify({
        "translated_text": translated,
        "detected_lang": detected_name,
        "audio_url": f"/audio/{audio_filename}"
    })


@app.route("/audio/<filename>")
def get_audio(filename):
    return send_from_directory(AUDIO_DIR, filename)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
