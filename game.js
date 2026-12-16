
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
   DISPLAY GAME RESULT
========================================== */

function displayGameResult(result) {
    const card = document.getElementById("scratch-card");
    const message = document.getElementById("game-message");
    const playButton = document.getElementById("play-button");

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

        message.textContent = "คุณได้รับรางวัล CHRISTMAS 2026!";
    } else {
        card.classList.add("empty");

        card.innerHTML = `
            <div class="result-content">
                <div class="empty-icon">🎄</div>
                <div class="empty-title">ขอบคุณที่ร่วมสนุก</div>
            </div>
        `;

        message.textContent = "ขอให้มีความสุขในเทศกาลคริสต์มาส";
    }

    if (playButton) {
        playButton.disabled = false;
    }
}


/* ==========================================
   START GAME
========================================== */

async function startGame() {
    const playButton = document.getElementById("play-button");
    const message = document.getElementById("game-message");

    if (isPlaying) return;

    if (playButton) {
        playButton.disabled = true;
        playButton.textContent = "กำลังสุ่มการ์ด...";
    }

    if (message) {
        message.textContent = "กรุณารอสักครู่...";
    }

    try {
        const result = await GAME_API.play();

        if (result) {
            displayGameResult(result);
        }

    } catch (error) {
        console.error(error);

        if (message) {
            message.textContent = error.message;
        }

    } finally {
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
