
/* ==========================================
   EAGLE GROUP - CHRISTMAS 2026
   GAME ENGINE
========================================== */

let isPlaying = false;
let currentCard = null;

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
                throw new Error(
                    result.message || "ไม่สามารถรับการ์ดได้"
                );
            }

            currentCard = result;
            return result;

        } finally {
            isPlaying = false;
        }
    }
};


/* ==========================================
   CHRISTMAS LOADING ANIMATION
========================================== */

function showLoadingAnimation(card) {

    // เพิ่ม CSS สำหรับเอฟเฟกต์เพียงครั้งเดียว
    if (!document.getElementById("christmas-loading-style")) {
        const style = document.createElement("style");

        style.id = "christmas-loading-style";
        style.textContent = `
            .christmas-loading {
                width: 100%;
                min-height: 210px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                gap: 10px;
            }

            .christmas-loading-icon {
                font-size: clamp(64px, 18vw, 100px);
                line-height: 1.2;
                animation: christmasIconPulse 0.65s ease-in-out infinite;
            }

            .christmas-loading-text {
                font-size: 13px;
                font-weight: 500;
                opacity: 0.8;
            }

            @keyframes christmasIconPulse {
                0%, 100% {
                    transform: scale(0.92) rotate(-5deg);
                }
                50% {
                    transform: scale(1.08) rotate(5deg);
                }
            }
        `;

        document.head.appendChild(style);
    }

    const christmasIcons = [
        "🎄", "🎁", "⭐", "🔔",
        "❄️", "🎅", "🦌", "🕯️"
    ];

    card.classList.remove("winner", "empty");

    card.innerHTML = `
        <div class="christmas-loading">
            <div
                class="christmas-loading-icon"
                id="christmas-loading-icon"
            >🎄</div>

            <div class="christmas-loading-text">
                กรุณารอสักครู่...
            </div>
        </div>
    `;

    let index = 0;

    return window.setInterval(() => {
        const icon = document.getElementById(
            "christmas-loading-icon"
        );

        if (!icon) return;

        index = (index + 1) % christmasIcons.length;
        icon.textContent = christmasIcons[index];

    }, 130);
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

    let loadingInterval = null;

    // เก็บหน้าการ์ดเดิมไว้ เผื่อเกิดข้อผิดพลาด
    const previousCardHTML = card ? card.innerHTML : "";
    const previousCardClass = card ? card.className : "";

    if (card) {
        loadingInterval = showLoadingAnimation(card);
    }

    if (message) {
        message.textContent = "";
    }

    // กำหนดเวลาขั้นต่ำ 5 วินาที
    const minimumWait = new Promise(resolve => {
        window.setTimeout(resolve, 5000);
    });

    try {
        // เรียก Supabase และนับเวลา 5 วินาทีพร้อมกัน
        const playPromise = GAME_API.play();

        let result;

        try {
            [result] = await Promise.all([
                playPromise,
                minimumWait
            ]);
        } catch (error) {
            await minimumWait;
            throw error;
        }

        // หยุดเอฟเฟกต์ก่อนแสดงผลจริง
        if (loadingInterval !== null) {
            window.clearInterval(loadingInterval);
            loadingInterval = null;
        }

        if (result) {
            displayGameResult(result);
        }

    } catch (error) {
        console.error(error);

        if (card) {
            card.innerHTML = previousCardHTML;
            card.className = previousCardClass;
        }

        if (message) {
            message.textContent = error.message;
        }

    } finally {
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

    if (playButton) {
        playButton.addEventListener("click", startGame);
    }
});
