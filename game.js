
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
   CHRISTMAS LOADING ANIMATION
========================================== */

function showLoadingAnimation(card) {
    const icons = ["🎄", "🎁", "⭐", "🔔", "❄️", "🎅", "🦌", "🕯️"];

    card.classList.remove("winner", "empty");

    card.innerHTML = `
        <div class="christmas-loading">
            <div class="christmas-loading-icon">🎄</div>
            <div class="christmas-loading-text">
                กรุณารอสักครู่...
            </div>
        </div>
    `;

    const iconElement = card.querySelector(".christmas-loading-icon");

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

    if (card) {
        loadingInterval = showLoadingAnimation(card);
    }

    if (message) {
        message.textContent = "";
    }

    const startTime = Date.now();

    try {
        const result = await GAME_API.play();

        // รอให้ครบอย่างน้อย 5 วินาที
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 5000 - elapsed);

        await new Promise(resolve => {
            window.setTimeout(resolve, remaining);
        });

        if (loadingInterval !== null) {
            window.clearInterval(loadingInterval);
            loadingInterval = null;
        }

        if (result) {
            displayGameResult(result);
        }

    } catch (error) {
        console.error(error);

        // หากเกิดข้อผิดพลาด ก็ให้แสดงเอฟเฟกต์ครบ 5 วินาที
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 5000 - elapsed);

        await new Promise(resolve => {
            window.setTimeout(resolve, remaining);
        });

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
