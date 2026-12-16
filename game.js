
/* ==========================================
   EAGLE GROUP - CHRISTMAS 2026
   GAME ENGINE + SOUND SYSTEM
========================================== */

let isPlaying = false;
let currentCard = null;

let audioContext = null;
let soundEnabled = true;
let suspenseInterval = null;
let suspenseStep = 0;


/* ==========================================
   GAME API - SUPABASE
========================================== */

const GAME_API = {
    getUrl() {
        return `${SUPABASE_CONFIG.URL}/functions/v1/${SUPABASE_CONFIG.FUNCTION_NAME}`;
    },

    async play() {
        if (isPlaying) return null;

        if (!SUPABASE_CONFIG.URL || !SUPABASE_CONFIG.ANON_KEY) {
            throw new Error("ระบบเกมยังไม่ได้ตั้งค่า Supabase");
        }

        isPlaying = true;

        try {
            const response = await fetch(this.getUrl(), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_CONFIG.ANON_KEY
                },
                body: JSON.stringify({})
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "ไม่สามารถรับการ์ดได้");
            }

            currentCard = result;
            return result;

        } finally {
            isPlaying = false;
        }
    }
};


/* ==========================================
   SOUND ENGINE
========================================== */

async function prepareAudio() {
    if (!soundEnabled) return;

    try {
        if (!audioContext) {
            const AudioClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioClass) return;

            audioContext = new AudioClass();
        }

        if (audioContext.state === "suspended") {
            await audioContext.resume();
        }

    } catch (error) {
        console.warn("Audio unavailable:", error);
    }
}


function playTone(frequency, delay, duration, volume, type = "sine") {
    if (!soundEnabled || !audioContext) return;
    if (audioContext.state !== "running") return;

    const start = audioContext.currentTime + delay;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
}


/* เสียงเริ่มเกม */

function playStartSound() {
    if (!soundEnabled) return;

    playTone(659, 0, 0.22, 0.045, "sine");
    playTone(784, 0.13, 0.25, 0.045, "sine");
    playTone(1046, 0.27, 0.35, 0.05, "sine");
}


/* เสียงลุ้นระหว่างรอ */

function startSuspenseSound() {
    stopSuspenseSound();

    if (!soundEnabled) return;

    suspenseStep = 0;

    const notes = [220, 247, 262, 294, 330, 370, 392, 440, 494, 523];

    const playBeat = () => {
        if (!soundEnabled) return;

        const note = notes[Math.min(suspenseStep, notes.length - 1)];

        playTone(note, 0, 0.16, 0.035, "triangle");
        playTone(880 + suspenseStep * 25, 0.03, 0.07, 0.012, "sine");

        suspenseStep++;
    };

    playBeat();

    suspenseInterval = window.setInterval(playBeat, 420);
}


function stopSuspenseSound() {
    if (suspenseInterval !== null) {
        window.clearInterval(suspenseInterval);
        suspenseInterval = null;
    }
}


/* เสียงเมื่อได้รับรางวัล */

function playWinSound() {
    if (!soundEnabled) return;

    const notes = [523, 659, 784, 1046, 784, 1046, 1318];

    notes.forEach((note, index) => {
        playTone(note, index * 0.13, 0.32, 0.055, "sine");
    });
}


/* เสียงเมื่อไม่ได้รับรางวัล */

function playLoseSound() {
    if (!soundEnabled) return;

    playTone(392, 0, 0.35, 0.035, "sine");
    playTone(330, 0.22, 0.4, 0.03, "sine");
    playTone(262, 0.48, 0.55, 0.025, "sine");
}


/* ==========================================
   SOUND BUTTON
========================================== */

function createSoundButton() {
    const playButton = document.getElementById("play-button");

    if (!playButton || document.getElementById("sound-button")) return;

    const button = document.createElement("button");

    button.id = "sound-button";
    button.type = "button";
    button.textContent = "🔊 เสียงเปิด";

    button.style.cssText = `
        width: 100%;
        margin-top: 12px;
        padding: 12px;
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 12px;
        background: rgba(255,255,255,0.12);
        color: #ffe9a6;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
    `;

    button.addEventListener("click", async () => {
        soundEnabled = !soundEnabled;

        if (soundEnabled) {
            await prepareAudio();
            button.textContent = "🔊 เสียงเปิด";
            playStartSound();
        } else {
            stopSuspenseSound();
            button.textContent = "🔇 ปิดเสียงแล้ว";
        }
    });

    playButton.insertAdjacentElement("afterend", button);
}


/* ==========================================
   CHRISTMAS LOADING ANIMATION
========================================== */

function showLoadingAnimation(card) {
    const icons = [
        "🎄", "🎁", "⭐", "🔔",
        "❄️", "🎅", "🦌", "🕯️"
    ];

    card.classList.remove("winner", "empty");

    card.innerHTML = `
        <div class="christmas-loading">
            <div class="christmas-loading-icon">🎄</div>
            <div class="christmas-loading-text">
                กรุณารอสักครู่...
            </div>
        </div>
    `;

    const iconElement = card.querySelector(
        ".christmas-loading-icon"
    );

    let index = 0;

    return window.setInterval(() => {
        if (!iconElement || !card.contains(iconElement)) return;

        index = (index + 1) % icons.length;
        iconElement.textContent = icons[index];

    }, 250);
}


/* ==========================================
   DISPLAY GAME RESULT
========================================== */

function displayGameResult(result) {
    const card = document.getElementById("scratch-card");
    const message = document.getElementById("game-message");

    if (!card || !message) {
        console.error("Game display elements not found");
        return;
    }

    card.classList.remove("winner", "empty");

    if (result.is_winner) {
        card.classList.add("winner");

        card.innerHTML = `
            <div class="result-content">
                <div class="result-title">🎉 ยินดีด้วย! 🎉</div>
                <div class="prize-number">
                    ${result.prize_number}
                </div>
                <div class="result-description">
                    คุณได้รับรางวัล
                </div>
            </div>
        `;

    } else {
        card.classList.add("empty");

        card.innerHTML = `
            <div class="result-content">
                <div class="empty-icon">🎄</div>
                <div class="empty-title">ขอบคุณที่ร่วมสนุก</div>
            </div>
        `;
    }

    message.textContent = "God bless You!";
}


/* ==========================================
   START GAME
========================================== */

async function startGame() {
    const playButton = document.getElementById("play-button");
    const message = document.getElementById("game-message");
    const card = document.getElementById("scratch-card");

    if (isPlaying) return;

    if (playButton) {
        playButton.disabled = true;
        playButton.textContent = "กำลังสุ่มการ์ด...";
    }

    const previousCardHTML = card ? card.innerHTML : "";
    const previousCardClass = card ? card.className : "";

    let loadingInterval = null;

    const startTime = Date.now();

    if (card) {
        loadingInterval = showLoadingAnimation(card);
    }

    if (message) {
        message.textContent = "";
    }

    try {
        // เริ่มปลดล็อกเสียงจากการกดปุ่ม
        const audioReady = prepareAudio();

        // เรียก API ทันที
        const playPromise = GAME_API.play();

        await audioReady;

        if (soundEnabled) {
            playStartSound();
            startSuspenseSound();
        }

        // รอผล API
        const result = await playPromise;

        // รออย่างน้อย 5 วินาที
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 5000 - elapsed);

        await new Promise(resolve => {
            window.setTimeout(resolve, remaining);
        });

        stopSuspenseSound();

        if (loadingInterval !== null) {
            window.clearInterval(loadingInterval);
            loadingInterval = null;
        }

        if (result) {
            displayGameResult(result);

            if (result.is_winner) {
                playWinSound();
            } else {
                playLoseSound();
            }
        }

    } catch (error) {
        console.error(error);

        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 5000 - elapsed);

        await new Promise(resolve => {
            window.setTimeout(resolve, remaining);
        });

        stopSuspenseSound();

        if (card) {
            card.innerHTML = previousCardHTML;
            card.className = previousCardClass;
        }

        if (message) {
            message.textContent = error.message;
        }

    } finally {
        stopSuspenseSound();

        if (loadingInterval !== null) {
            window.clearInterval(loadingInterval);
        }

        if (playButton) {
            playButton.disabled = false;
            playButton.textContent = "เล่นเกมอีกครั้ง";
        }
    }
}


/* ==========================================
   INITIALIZE GAME
========================================== */

document.addEventListener("DOMContentLoaded", () => {
    const playButton = document.getElementById("play-button");

    createSoundButton();

    if (playButton) {
        playButton.addEventListener("click", startGame);
    }
});
