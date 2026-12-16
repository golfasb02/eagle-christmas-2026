
const adminForm = document.getElementById("create-round");
const refreshButton = document.getElementById("refresh-status");
const statusElement = document.getElementById("round-status");
const issuedElement = document.getElementById("issued-count");
const totalElement = document.getElementById("total-count");

async function callAdminFunction(action, payload = {}) {
    if (!SUPABASE_CONFIG.URL || !SUPABASE_CONFIG.ANON_KEY) {
        throw new Error("กรุณาตั้งค่า Supabase ในไฟล์ config.js ก่อน");
    }

    const response = await fetch(
        `${SUPABASE_CONFIG.URL}/functions/v1/admin`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_CONFIG.ANON_KEY
            },
            body: JSON.stringify({
                action,
                ...payload
            })
        }
    );

    const result = await response.json();

    if (!response.ok || result.error) {
        throw new Error(result.error || "ไม่สามารถดำเนินการได้");
    }

    return result;
}

function showMessage(message, isError = false) {
    statusElement.textContent = message;
    statusElement.style.color = isError ? "#ff9999" : "#ffe9a6";
}

async function createRound(event) {
    event.preventDefault();

    const roundName =
        document.getElementById("round-name").value.trim();

    const maxPlayers = Number(
        document.getElementById("max-players").value
    );

    const winnerCount = Number(
        document.getElementById("winner-count").value
    );

    if (
        !Number.isInteger(maxPlayers) ||
        !Number.isInteger(winnerCount) ||
        maxPlayers < 1 ||
        winnerCount < 0 ||
        winnerCount > maxPlayers
    ) {
        showMessage("กรุณาตรวจสอบจำนวนการ์ดและจำนวนรางวัล", true);
        return;
    }

    const button = adminForm.querySelector("button");
    button.disabled = true;
    showMessage("กำลังสร้างรอบเกม...");

    try {
        await callAdminFunction("create_round", {
            round_name: roundName,
            max_players: maxPlayers,
            winner_count: winnerCount
        });

        showMessage("สร้างรอบเกมเรียบร้อยแล้ว 🎄");
        await refreshStatus();
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
}

async function refreshStatus() {
    refreshButton.disabled = true;
    showMessage("กำลังตรวจสอบสถานะ...");

    try {
        const result = await callAdminFunction("get_status");

        if (!result.round) {
            statusElement.textContent = "ยังไม่มีรอบเกมที่เปิดอยู่";
            issuedElement.textContent = "0";
            totalElement.textContent = "0";
            return;
        }

        statusElement.textContent =
            result.round.status === "open"
                ? "กำลังเปิดรับการ์ด"
                : "ปิดรอบแล้ว";

        issuedElement.textContent =
            result.round.issued_count ?? 0;

        totalElement.textContent =
            result.round.max_players ?? 0;

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        refreshButton.disabled = false;
    }
}

if (adminForm) {
    adminForm.addEventListener("submit", createRound);
}

if (refreshButton) {
    refreshButton.addEventListener("click", refreshStatus);
}

refreshStatus();
