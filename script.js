/* ══════════════════════════════════════════
   TransPhonic AI – script.js
   Auto-translate + Voice Input + Clear
   ══════════════════════════════════════════ */

const inputText          = document.getElementById("inputText");
const targetLang         = document.getElementById("targetLang");
const outputText         = document.getElementById("outputText");
const errorMsg           = document.getElementById("errorMsg");
const playBtn            = document.getElementById("playBtn");
const audioPlayer        = document.getElementById("audioPlayer");
const micBtn             = document.getElementById("micBtn");
const micStatus          = document.getElementById("micStatus");
const clearInputBtn      = document.getElementById("clearInputBtn");
const clearOutputBtn     = document.getElementById("clearOutputBtn");
const translatingEl      = document.getElementById("translatingIndicator");

let debounceTimer = null;
let lastTranslated = "";          // avoid duplicate requests

/* ─────────────────────────────────────────
   RESET OUTPUT
───────────────────────────────────────── */
function resetOutput() {
  outputText.innerHTML = '<span class="placeholder">Translation appears here automatically...</span>';
  playBtn.disabled = true;
  audioPlayer.src  = "";
  clearOutputBtn.style.display = "none";
  translatingEl.style.display  = "none";
}

/* ─────────────────────────────────────────
   TRANSLATE (called automatically)
───────────────────────────────────────── */
async function doTranslate() {
  const text = inputText.value.trim();
  const lang = targetLang.value;

  // skip if nothing changed or empty
  if (!text) { resetOutput(); lastTranslated = ""; return; }
  if (text === lastTranslated) return;
  lastTranslated = text;

  errorMsg.textContent = "";
  translatingEl.style.display = "flex";
  outputText.innerHTML = '<span class="placeholder">Translating...</span>';
  playBtn.disabled = true;
  clearOutputBtn.style.display = "none";

  try {
    const res  = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, target_lang: lang }),
    });
    const data = await res.json();
    translatingEl.style.display = "none";

    if (!res.ok) {
      errorMsg.textContent = data.error || "Translation failed.";
      resetOutput(); return;
    }

    outputText.textContent = data.translated_text;
    clearOutputBtn.style.display = "inline-block";

    if (data.audio_url) {
      audioPlayer.src = data.audio_url;
      playBtn.disabled = false;
    } else {
      if (data.warning) errorMsg.textContent = data.warning;
    }
  } catch (err) {
    translatingEl.style.display = "none";
    errorMsg.textContent = "Cannot reach server. Is Flask running?";
    resetOutput();
  }
}

/* ─────────────────────────────────────────
   AUTO-TRANSLATE: fires 700ms after user
   stops typing — just like Google Translate
───────────────────────────────────────── */
function scheduleTranslate() {
  clearTimeout(debounceTimer);
  // reset output immediately so old text vanishes as user types
  if (inputText.value.trim() !== lastTranslated) {
    outputText.innerHTML = '<span class="placeholder">Translation appears here automatically...</span>';
    playBtn.disabled = true;
    clearOutputBtn.style.display = "none";
  }
  debounceTimer = setTimeout(doTranslate, 700);
}

inputText.addEventListener("input",  scheduleTranslate);
targetLang.addEventListener("change", () => {
  lastTranslated = "";          // force re-translate when language changes
  scheduleTranslate();
});

/* ─────────────────────────────────────────
   CLEAR BUTTONS
───────────────────────────────────────── */
clearInputBtn.addEventListener("click", () => {
  clearTimeout(debounceTimer);
  inputText.value = "";
  lastTranslated  = "";
  resetOutput();
  errorMsg.textContent = "";
  inputText.focus();
});

clearOutputBtn.addEventListener("click", resetOutput);

/* ─────────────────────────────────────────
   PLAY AUDIO
───────────────────────────────────────── */
playBtn.addEventListener("click", () => {
  if (audioPlayer.src) {
    audioPlayer.currentTime = 0;
    audioPlayer.play();
  }
});

/* ─────────────────────────────────────────
   VOICE INPUT  — Web Speech API
   continuous + interimResults = true means
   words appear LIVE in the textarea as you
   speak, exactly like a live transcription.
   Works in Chrome & Edge only.
───────────────────────────────────────── */
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  micBtn.disabled = true;
  micStatus.textContent = "Voice input requires Chrome or Edge browser.";
} else {
  const recog          = new SpeechRecognition();
  recog.continuous     = true;          // keep mic open until Stop pressed
  recog.interimResults = true;          // show words live while speaking

  // Always listen in English, no matter what the target language is.
  // Since you're a beginner in the other languages, this makes sure the
  // recognizer isn't trying (and failing) to parse Hindi/Japanese/etc.
  // audio — you always speak English, and it gets translated after.
  recog.lang            = "en-US";
  recog.maxAlternatives = 1;

  let isListening      = false;  // mic is actively capturing right now
  let wantsListening    = false;  // user hasn't pressed Stop yet (drives auto-restart)
  let confirmedText    = "";     // locked-in words from completed phrases
  let restartTimer      = null;

  /* ── Toggle button ── */
  micBtn.addEventListener("click", () => {
    if (isListening || wantsListening) {
      wantsListening = false;
      clearTimeout(restartTimer);
      recog.stop();
    } else {
      // start fresh – preserve any existing typed text
      confirmedText   = inputText.value.trim()
                         ? inputText.value.trim() + " "
                         : "";
      lastTranslated  = "";
      errorMsg.textContent = "";
      wantsListening = true;
      try { recog.start(); } catch (e) { /* already running */ }
    }
  });

  /* ── Live word display ── */
  recog.onresult = (e) => {
    let interim = "";

    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) {
        confirmedText += t + " ";     // lock in this phrase
      } else {
        interim += t;                 // show live (not yet confirmed)
      }
    }

    // Write confirmed + live interim into textarea
    inputText.value = confirmedText + interim;

    // Auto-translate live as words come in (debounced)
    scheduleTranslate();
  };

  /* ── Started ── */
  recog.onstart = () => {
    isListening = true;
    micBtn.classList.add("listening");
    micBtn.textContent = "⏹ Stop Speaking";
    micStatus.textContent = "Listening… speak clearly in English";
    micStatus.classList.add("recording");
  };

  /* ── Stopped ──
     Chrome's speech engine ends the session on its own after a short
     pause or ~60s, even with continuous = true. If the user hasn't
     pressed Stop, we quietly restart it so the mic keeps listening
     instead of silently going dead. */
  recog.onend = () => {
    isListening = false;
    micBtn.classList.remove("listening");
    micStatus.classList.remove("recording");

    if (wantsListening) {
      micBtn.textContent = "🗣️ Start Speaking";
      restartTimer = setTimeout(() => {
        if (wantsListening) {
          try { recog.start(); } catch (e) { /* ignore double-start */ }
        }
      }, 250);
    } else {
      micBtn.textContent = "🗣️ Start Speaking";
      micStatus.textContent = inputText.value.trim()
        ? "Done! Translation is ready."
        : "";
    }
  };

  /* ── Errors ── */
  recog.onerror = (e) => {
    // "no-speech" just means a silent gap — keep the session alive
    // instead of treating it as a hard failure.
    if (e.error === "no-speech" && wantsListening) {
      micStatus.textContent = "Didn't catch that — still listening…";
      return;
    }

    isListening = false;
    wantsListening = false;
    clearTimeout(restartTimer);
    micBtn.classList.remove("listening");
    micBtn.textContent = "🗣️ Start Speaking";
    micStatus.classList.remove("recording");

    const map = {
      "audio-capture": "No microphone found — check it's connected.",
      "not-allowed":   "Microphone blocked — allow it in your browser's site settings.",
      "network":       "Network error — voice recognition needs an internet connection.",
      "aborted":       "",
    };
    micStatus.textContent = map[e.error] !== undefined
      ? map[e.error]
      : "Error: " + e.error;
  };
}
