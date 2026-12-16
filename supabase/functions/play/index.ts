
import { createClient } from "npm:@supabase/supabase-js@2";

// ==========================================
// EAGLE GROUP - CHRISTMAS 2026
// Supabase Edge Function: PLAY
// ==========================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

// ==========================================
// MAIN FUNCTION
// ==========================================

Deno.serve(async (req: Request) => {
  // Handle browser CORS request
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({
      success: false,
      message: "Method not allowed",
    }, 405);
  }

  try {
    // Load Supabase environment variables
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Supabase configuration is missing");
    }

    // Create secure server-side Supabase client
    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Find currently active game round
    const { data: round, error: roundError } =
      await supabase
        .from("game_rounds")
        .select("id, max_players, issued_count, status")
        .eq("status", "open")
        .maybeSingle();

    if (roundError) {
      throw roundError;
    }

    if (!round) {
      return jsonResponse({
        success: false,
        message: "ขณะนี้ยังไม่มีรอบเกมที่เปิดรับผู้เล่น",
        code: "NO_ACTIVE_ROUND",
      }, 404);
    }

    // Request a game card from the database
    // The database locks the round to prevent over-issuing.
    const { data: result, error: claimError } =
      await supabase.rpc("claim_game_card", {
        p_round_id: round.id,
      });

    if (claimError) {
      throw claimError;
    }

    if (!result || !result.success) {
      return jsonResponse({
        success: false,
        message: result?.message || "ไม่สามารถรับการ์ดได้",
        code: "CARD_UNAVAILABLE",
      }, 409);
    }

    // Return the player's card result
    return jsonResponse({
      success: true,
      card_number: result.card_number,
      is_winner: result.is_winner,
      prize_number: result.prize_number,
      round_complete: result.round_complete,
      message: result.message || "God bless You!",
    });

  } catch (error) {
    console.error("CHRISTMAS GAME ERROR:", error);

    return jsonResponse({
      success: false,
      message: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
      code: "SERVER_ERROR",
    }, 500);
  }
});
