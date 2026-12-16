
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
   SOUND ENGINE
========================================== */

function prepareAudio() {
    if (!soundEnabled) return;

    try {
        if (!audioContext) {
            const AudioClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioClass) {
                console.warn("Browser does not support Web Audio");
                return;
            }

            audioContext = new AudioClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(error => {
                console.warn("Audio resume failed:", error);
            });
        }

    } catch (error) {
        console.warn("Audio unavailable:", error);
    }
}


function playTone(frequency, delay, duration, volume, type = "sine") {
    if (!soundEnabled || !audioContext) return;
    if (audioContext.state !== "running") return;

    try {
        const start = audioContext.currentTime + delay;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(
            volume,
            start + 0.025
        );
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            start + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(start);
        oscillator.stop(start + duration + 0.04);

    } catch (error) {
        console.warn("Tone playback failed:", error);
    }
}


/* เสียงเริ่มเกม */

function playStartSound() {
    if (!soundEnabled) return;

    playTone(659, 0, 0.22, 0.045);
    playTone(784, 0.13, 0.25, 0.045);
    playTone(1046, 0.27, 0.35, 0.05);
}


/* เสียงลุ้นระหว่างรอ */

function startSuspenseSound() {
    stopSuspenseSound();

    if (!soundEnabled) return;

    suspenseStep = 0;

    const notes = [
        220, 247, 262, 294, 330,
        370, 392, 440, 494, 523
    ];

    const playBeat = () => {
        if (!soundEnabled) return;

        const note = notes[
            Math.min(suspenseStep, notes.length - 1)
        ];

        playTone(note, 0, 0.16, 0.035, "triangle");
        playTone(880 + suspenseStep * 25, 0.03, 0.07, 0.012);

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

    const notes = [
        523, 659, 784, 1046,
        784, 1046, 1318
    ];

    notes.forEach((note, index) => {
        playTone(note, index * 0.13, 0.32, 0.055);
    });
}


/* เสียงเมื่อไม่ได้รับรางวัล */

function playLoseSound() {
    if (!soundEnabled) return;

    playTone(392, 0, 0.35, 0.035);
    playTone(330, 0.22, 0.4, 0.03);
    playTone(262, 0.48, 0.55, 0.025);
}


/* ==========================================
   SOUND BUTTON
========================================== */

function createSoundButton() {
    const playButton = document.getElementById("play-button");

    if (!playButton) {
        console.warn("Play button not found");
        return;
    }

    let button = document.getElementById("sound-button");

    if (button) return;

    button = document.createElement("button");

    button.id = "sound-button";
    button.type = "button";
    button.textContent = soundEnabled
        ? "🔊 เสียงเปิด"
        : "🔇 ปิดเสียงแล้ว";

    button.style.cssText = `
        display: block;
        width: 100%;
        margin-top: 12px;
        padding: 14px;
        border: 1px solid rgba(255,255,255,0.35);
        border-radius: 12px;
        background: rgba(255,255,255,0.12);
        color: #ffe9a6;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
        position: relative;
        z-index: 10;
    `;

    button.addEventListener("click", () => {
        soundEnabled = !soundEnabled;

        if (soundEnabled) {
            prepareAudio();
            button.textContent = "🔊 เสียงเปิด";

            // ทดสอบเสียงทันทีจากการแตะปุ่ม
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

    if (!card || !playButton) {
        console.error("Game elements not found");
        return;
    }

    // เปิดระบบเสียงทันทีจากการแตะปุ่มเล่น
    prepareAudio();

    // เล่นเสียงเริ่มเกมทันที
    playStartSound();

    playButton.disabled = true;
    playButton.textContent = "กำลังสุ่มการ์ด...";

    const previousCardHTML = card.innerHTML;
    const previousCardClass = card.className;

    const startTime = Date.now();

    loadingInterval = showLoadingAnimation(card);

    if (message) {
        message.textContent = "";
    }

    try {
        // เริ่มเสียงลุ้น
        startSuspenseSound();

        // เรียก Supabase
        const playPromise = GAME_API.play();

        const result = await playPromise;

        // แสดงแอนิเมชันอย่างน้อย 5 วินาที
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
        console.error("Game error:", error);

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

        card.innerHTML = previousCardHTML;
        card.className = previousCardClass;

        if (message) {
            message.textContent = error.message;
        }

    } finally {
        stopSuspenseSound();

        if (loadingInterval !== null) {
            window.clearInterval(loadingInterval);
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


// รองรับทั้งกรณีโหลดหน้าเว็บแล้วและยังโหลดไม่เสร็จ

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeGame
    );
} else {
    initializeGame();
}
