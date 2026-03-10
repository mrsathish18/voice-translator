document.addEventListener('DOMContentLoaded', () => {
    const chatBox = document.getElementById("chat-box");
    const userInput = document.getElementById("user-input");
    const sendBtn = document.getElementById("send-btn");
    const micBtn = document.getElementById("mic-btn");
    const outputLangSelect = document.getElementById("output-lang");
    const voiceLangSelect = document.getElementById("voice-lang");

    // Speech Recognition Setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            recognition.lang = voiceLangSelect.value;
            micBtn.classList.add("listening");
            userInput.placeholder = "Listening in " + voiceLangSelect.options[voiceLangSelect.selectedIndex].text + "...";
        };

        recognition.onend = () => {
            micBtn.classList.remove("listening");
            userInput.placeholder = "Type or speak to translate...";
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            userInput.value = transcript;
            // Optionally auto-send after voice input
            // handleSend();
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error", event.error);
            micBtn.classList.remove("listening");
        };

    } else {
        micBtn.style.display = "none";
        voiceLangSelect.closest('.lang-group').style.display = "none";
        console.warn("Speech Recognition not supported in this browser.");
    }

    function addMessage(text, type, isHTML = false) {
        const wrapper = document.createElement("div");
        wrapper.className = `message-wrapper ${type}-wrapper`;

        const div = document.createElement("div");
        div.className = `message ${type}`;

        if (isHTML) {
            div.innerHTML = text;
        } else {
            const p = document.createElement("p");
            p.textContent = text;
            div.appendChild(p);
        }

        wrapper.appendChild(div);
        chatBox.appendChild(wrapper);
        chatBox.scrollTop = chatBox.scrollHeight;
        return div;
    }

    async function handleSend() {
        const text = userInput.value.trim();
        const outputLang = outputLangSelect.value;
        if (!text) return;

        // Add user message
        addMessage(text, "user");
        userInput.value = "";

        // Add loading indicator
        const loadingMsg = addMessage(`
            <div class="loading-dots">
                <span></span><span></span><span></span>
            </div>
        `, "ai", true);

        try {
            const res = await fetch("/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text: text,
                    output_lang: outputLang
                })
            });

            if (!res.ok) throw new Error("Translation failed");

            const data = await res.json();

            // Remove loading and show translation
            loadingMsg.parentElement.remove();
            addMessage(data.translation, "ai");

        } catch (e) {
            console.error(e);
            loadingMsg.parentElement.remove();
            addMessage("Translation failed. Please check your internet connection and try again.", "ai");
        }
    }

    // Event Listeners
    sendBtn.onclick = handleSend;

    userInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") handleSend();
    });

    // Audio Feedback (Synthesized Beep)
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    function playBeep(frequency = 440, duration = 0.1) {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);

        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start();
        oscillator.stop(audioCtx.currentTime + duration);
    }

    micBtn.onclick = () => {
        if (recognition) {
            try {
                playBeep(660, 0.1); // High beep on start
                recognition.start();
            } catch (e) {
                playBeep(440, 0.1); // Lower beep on stop
                recognition.stop();
            }
        }
    };
});
