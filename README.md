# TransPhonic AI

A simple web app that translates text into another language (Hindi, English, Japanese, Korean, Spanish, French, German) and plays back the pronunciation as audio.

## Features
- Translate text between supported languages
- Listen to the translated text via text-to-speech
- Voice input (speak instead of type) using the browser's Web Speech API — always listens in English, then translates to your chosen target language
- No strict word/character limit — handles full sentences
- Clean web UI (HTML/CSS/JS) backed by a Python (Flask) server

## Project structure
```
transphonic/
├── app.py                 # Flask backend (translation + TTS API)
├── requirements.txt        # Python dependencies
├── templates/
│   └── index.html          # Main page
├── static/
│   ├── style.css            # Styling
│   └── script.js              # Frontend logic
└── audio/                  # Generated audio files (auto-created)
```

## Setup

1. **Create a virtual environment (recommended)**
   ```bash
   python -m venv venv
   source venv/bin/activate      # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the app**
   ```bash
   python app.py
   ```

4. **Open in your browser**
   ```
   http://127.0.0.1:5000
   ```

## How it works
1. You type text — or tap the 🗣️ mic button and speak — and pick a target language.
2. If using voice, the browser's Web Speech API transcribes your speech (always in English) live into the text box; recognition auto-restarts in the background if the browser's speech engine times out, so the mic keeps listening until you press Stop.
3. The frontend sends the text to `/api/translate` via `fetch()`.
4. The Flask backend translates the text using `deep-translator` (Google Translate engine).
5. The backend generates an MP3 of the translated text using `gTTS`.
6. The frontend displays the translated text and lets you play the audio.

## Notes / Possible extensions
- Add more languages by extending the `LANGUAGES` dict in `app.py`.
- Add a "Detect Language" indicator for the input text.
- Cache or clean up old audio files in the `audio/` folder periodically.
- Add a dark mode toggle or language swap button.
- Deploy to a service like Render, Railway, or PythonAnywhere for a live demo.

## Requirements
- Python 3.8+
- Internet connection (translation and TTS both call external services)
- Voice input works in Chrome and Edge only (Web Speech API support); it also needs internet access, since the browser sends audio to Google's speech recognition servers
