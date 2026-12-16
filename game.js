
/* ==========================================
   EAGLE GROUP - CHRISTMAS 2026
   CHRISTMAS GAME SHOW SOUND EDITION
   SAFARI AUDIO FIX
========================================== */

let isPlaying = false;
let currentCard = null;

let audioContext = null;
let masterGain = null;

let soundEnabled = false;
let suspenseTimer = null;
let loadingInterval = null;
let suspenseStartTime = 0;
let suspenseBeat = 0;

let activeOscillators = new Set();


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
   AUDIO ENGINE
========================================== */

// เตรียมระบบเสียง
function prepareAudio() {
    try {
        const AudioClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioClass) {
            console.error("AudioContext not supported");
            return Promise.resolve(false);
        }

        if (!audioContext || audioContext.state === "closed") {
            audioContext = new AudioClass();

            masterGain = audioContext.createGain();
            masterGain.gain.value = 1;
            masterGain.connect(audioContext.destination);
        }

        if (audioContext.state === "suspended") {
            return audioContext.resume().then(() => {
                return audioContext.state === "running";
            });
        }

        return Promise.resolve(audioContext.state === "running");

    } catch (error) {
        console.error("Audio initialization error:", error);
        return Promise.resolve(false);
    }
}


// หยุดเสียงทั้งหมดทันที
function stopAllAudio() {
    if (audioContext && masterGain) {
        try {
            const now = audioContext.currentTime;

            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setValueAtTime(0, now);

        } catch (error) {}
    }

    activeOscillators.forEach(oscillator => {
        try {
            oscillator.stop();
            oscillator.disconnect();
        } catch (error) {}
    });

    activeOscillators.clear();
}


// เล่นเสียง
function playTone(frequency, delay, duration, volume, type = "sine") {
    if (!soundEnabled || !audioContext || !masterGain) return;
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
            start + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            start + duration
        );

        oscillator.connect(gain);
        gain.connect(masterGain);

        activeOscillators.add(oscillator);

        oscillator.onended = () => {
            activeOscillators.delete(oscillator);

            try {
                oscillator.disconnect();
                gain.disconnect();
            } catch (error) {}
        };

        oscillator.start(start);
        oscillator.stop(start + duration + 0.04);

    } catch (error) {
        console.warn("Tone playback error:", error);
    }
}


/* ==========================================
   TEST SOUND
========================================== */

function playTestSound() {
    if (!soundEnabled) return;

    playTone(880, 0, 0.35, 0.18);
    playTone(1174, 0.38, 0.35, 0.18);
    playTone(1396, 0.76, 0.5, 0.18);
}


/* ==========================================
   CHRISTMAS CHIME
========================================== */

function playChristmasChime() {
    if (!soundEnabled) return;

    const notes = [
        [784, 0],
        [988, 0.16],
        [1174, 0.32],
        [1568, 0.52]
    ];

    notes.forEach(([note, delay]) => {
        playTone(note, delay, 0.55, 0.10);
    });
}


/* ==========================================
   GAME SHOW SUSPENSE
========================================== */

function playHeartbeat(intensity) {
    if (!soundEnabled) return;

    const volume = 0.035 + intensity * 0.045;

    playTone(85, 0, 0.12, volume);
    playTone(70, 0.13, 0.12, volume * 0.8);
}


function playSuspenseNote(intensity) {
    if (!soundEnabled) return;

    const scale = [
        220, 247, 262, 294,
        330, 370, 392, 440,
        494, 523, 587, 659
    ];

    const noteIndex = Math.min(
        suspenseBeat,
        scale.length - 1
    );

    const note = scale[noteIndex];

    playTone(
        note,
        0,
        0.16,
        0.035 + intensity * 0.045,
        "triangle"
    );

    if (suspenseBeat % 2 === 0) {
        playTone(
            note * 2,
            0.04,
            0.10,
            0.025 + intensity * 0.025
        );
    }
}


function stopSuspenseSound() {
    if (suspenseTimer !== null) {
        clearTimeout(suspenseTimer);
        suspenseTimer = null;
    }
}


function startSuspenseSound() {
    stopSuspenseSound();

    if (!soundEnabled) return;

    suspenseStartTime = Date.now();
    suspenseBeat = 0;

    function suspenseLoop() {
        if (!soundEnabled) return;

        const elapsed = Date.now() - suspenseStartTime;

        const intensity = Math.min(elapsed / 5000, 1);

        const interval = Math.max(
            150,
            520 - intensity * 340
        );

        if (suspenseBeat % 2 === 0) {
            playHeartbeat(intensity);
        }

        playSuspenseNote(intensity);

        suspenseBeat++;

        if (elapsed >= 3500) {
            playTone(
                1046 + (suspenseBeat % 3) * 130,
                0.02,
                0.09,
                0.045,
                "square"
            );
        }

        suspenseTimer = setTimeout(
            suspenseLoop,
            interval
        );
    }

    suspenseLoop();
}


/* ==========================================
   RESULT SOUNDS
========================================== */

function playWinSound() {
    if (!soundEnabled) return;

    const notes = [
        523, 659, 784, 1046,
        784, 1046, 1318, 1568
    ];

    notes.forEach((note, index) => {
        playTone(
            note,
            index * 0.15,
            0.38,
            0.11
        );
    });
}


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

        // เปิดเสียง
        if (!soundEnabled) {
            soundEnabled = true;
            button.textContent = "🔇 ปิดเสียง";

            // เรียกจากการกดปุ่มโดยตรง
            const readyPromise = prepareAudio();

            readyPromise.then(ready => {
                if (soundEnabled && ready) {
                    playTestSound();
                } else if (soundEnabled) {
                    console.error("Audio is not ready");
                }
            });

        } else {
            // ปิดเสียง
            soundEnabled = false;

            stopSuspenseSound();
            stopAllAudio();

            button.textContent = "🔊 เปิดเสียง";
        }
    });

    playButton.insertAdjacentElement("afterend", button);
}


/* ==========================================
   LOADING ANIMATION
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
   DISPLAY RESULT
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

    if (soundEnabled) {
        const ready = await prepareAudio();

        if (soundEnabled && ready) {
            playChristmasChime();
        }
    }

    playButton.disabled = true;
    playButton.textContent = "กำลังสุ่มการ์ด...";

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
        startSuspenseSound();

        const result = await GAME_API.play();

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
