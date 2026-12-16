
/* ==========================================
   EAGLE GROUP - CHRISTMAS 2026
   GAME ENGINE + IPHONE SOUND SYSTEM
========================================== */

let isPlaying = false;
let currentCard = null;

let audioContext = null;
let soundEnabled = false;
let suspenseInterval = null;
let suspenseStep = 0;
let loadingInterval = null;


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
   AUDIO SYSTEM
========================================== */

function prepareAudio() {
    try {
        if (!audioContext) {
            const AudioClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioClass) {
                console.warn("Web Audio is not supported");
                return Promise.resolve(false);
            }

            audioContext = new AudioClass();
        }

        if (audioContext.state === "suspended") {
            return audioContext.resume().then(() => true);
        }

        return Promise.resolve(true);

    } catch (error) {
        console.error("Audio initialization error:", error);
        return Promise.resolve(false);
    }
}


function playTone(frequency, delay, duration, volume, type = "sine") {
    if (!soundEnabled || !audioContext) return;

    try {
        const start = audioContext.currentTime + delay;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(
            volume,
            start + 0.03
        );
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            start + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(start);
        oscillator.stop(start + duration + 0.05);

    } catch (error) {
        console.warn("Tone error:", error);
    }
}


/* เสียงทดสอบ */

function playTestSound() {
    if (!soundEnabled || !audioContext) return;

    playTone(880, 0, 0.35, 0.18, "sine");
    playTone(1174, 0.38, 0.35, 0.18, "sine");
    playTone(1396, 0.76, 0.5, 0.18, "sine");
}


/* เสียงเริ่มเกม */

function playStartSound() {
    if (!soundEnabled) return;

    playTone(659, 0, 0.22, 0.09);
    playTone(784, 0.15, 0.25, 0.09);
    playTone(1046, 0.30, 0.35, 0.10);
}


/* เสียงลุ้น */

function startSuspenseSound() {
    stopSuspenseSound();

    if (!soundEnabled) return;

    suspenseStep = 0;

    const notes = [
        220, 247, 262, 294, 330,
        370, 392, 440, 494, 523
    ];

    function playBeat() {
        if (!soundEnabled) return;

        const note = notes[
            Math.min(suspenseStep, notes.length - 1)
        ];

        playTone(note, 0, 0.20, 0.07, "triangle");
        playTone(880 + suspenseStep * 25, 0.04, 0.09, 0.025);

        suspenseStep++;
    }

    playBeat();

    suspenseInterval = window.setInterval(playBeat, 420);
}


function stopSuspenseSound() {
    if (suspenseInterval !== null) {
        clearInterval(suspenseInterval);
        suspenseInterval = null;
    }
}


/* เสียงผู้ชนะ */

function playWinSound() {
    if (!soundEnabled) return;

    const notes = [
        523, 659, 784, 1046,
        784, 1046, 1318
    ];

    notes.forEach((note, index) => {
        playTone(note, index * 0.15, 0.35, 0.11);
    });
}


/* เสียงไม่ได้รางวัล */

function playLoseSound() {
    if (!soundEnabled) return;

    playTone(392, 0, 0.35, 0.07);
    playTone(330, 0.25, 0.4, 0.06);
    playTone(262, 0.55, 0.55, 0.05);
}


/* ==========================================
   SOUND BUTTON
========================================== */

function createSoundButton() {
    const playButton = document.getElementById("play-button");

    if (!playButton) return;

    if (document.getElementById("sound-button")) return;

    const button = document.createElement("button");

    button.id = "sound-button";
    button.type = "button";
    button.textContent = "🔊 เปิดเสียง";

    button.style.cssText = `
        display: block;
        width: 100%;
        margin-top: 12px;
        padding: 14px;
        border: 1px solid rgba(255,255,255,0.4);
        border-radius: 12px;
        background: rgba(255,255,255,0.12);
        color: #ffe9a6;
        font-size: 17px;
        font-weight: bold;
        cursor: pointer;
        position: relative;
        z-index: 20;
    `;

    button.addEventListener("click", () => {

        if (!soundEnabled) {
            soundEnabled = true;
            button.textContent = "🔇 ปิดเสียง";

            // เรียก resume โดยตรงจากการแตะหน้าจอ
            prepareAudio().then(() => {
                playTestSound();
            });

        } else {
            soundEnabled = false;
            stopSuspenseSound();
            button.textContent = "🔊 เปิดเสียง";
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

    return setInterval(() => {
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

    if (!card || !message) return;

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

    if (isPlaying || !card || !playButton) return;

    // ป้องกันการกดซ้ำ
    playButton.disabled = true;
    playButton.textContent = "กำลังสุ่มการ์ด...";

    // ปลดล็อกเสียงจากการแตะปุ่มเล่น
    if (soundEnabled) {
        prepareAudio();
        playStartSound();
    }

    const previousCardHTML = card.innerHTML;
    const previousCardClass = card.className;

    const startTime = Date.now();

    if (loadingInterval !== null) {
        clearInterval(loadingInterval);
    }

    loadingInterval = showLoadingAnimation(card);

    if (message) {
        message.textContent = "";
    }

    try {
        if (soundEnabled) {
            startSuspenseSound();
        }

        const playPromise = GAME_API.play();

        const result = await playPromise;

        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 5000 - elapsed);

        await new Promise(resolve => {
            setTimeout(resolve, remaining);
        });

        stopSuspenseSound();

        if (loadingInterval !== null) {
            clearInterval(loadingInterval);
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
        console.error("Game error:", error);

        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 5000 - elapsed);

        await new Promise(resolve => {
            setTimeout(resolve, remaining);
        });

        stopSuspenseSound();

        if (loadingInterval !== null) {
            clearInterval(loadingInterval);
            loadingInterval = null;
        }

        card.innerHTML = previousCardHTML;
        card.className = previousCardClass;

        if (message) {
            message.textContent = error.message;
        }

    } finally {
        stopSuspenseSound();

        if (loadingInterval !== null) {
            clearInterval(loadingInterval);
            loadingInterval = null;
        }

        playButton.disabled = false;
        playButton.textContent = "เล่นเกมอีกครั้ง";
    }
}


/* ==========================================
   INITIALIZE GAME
========================================== */

function initializeGame() {
    createSoundButton();

    const playButton = document.getElementById("play-button");

    if (playButton && !playButton.dataset.gameInitialized) {
        playButton.dataset.gameInitialized = "true";
        playButton.addEventListener("click", startGame);
    }

    console.log("EAGLE CHRISTMAS GAME READY");
}


if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeGame);
} else {
    initializeGame();
}
