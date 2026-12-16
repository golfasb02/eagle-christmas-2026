
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    if (req.method !== "POST") {
        return Response.json(
            { error: "Method not allowed" },
            { status: 405, headers: corsHeaders }
        );
    }

    try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

        if (!supabaseUrl || !serviceKey) {
            throw new Error("Supabase environment variables are missing");
        }

        const supabase = createClient(supabaseUrl, serviceKey);

        const body = await req.json();
        const { action } = body;

        if (action === "create_round") {
            const maxPlayers = Number(body.max_players);
            const winnerCount = Number(body.winner_count);
            const roundName = String(body.round_name || "CHRISTMAS 2026");

            if (
                !Number.isInteger(maxPlayers) ||
                !Number.isInteger(winnerCount) ||
                maxPlayers < 1 ||
                winnerCount < 0 ||
                winnerCount > maxPlayers
            ) {
                return Response.json(
                    { error: "Invalid game settings" },
                    { status: 400, headers: corsHeaders }
                );
            }

            const { data, error } = await supabase.rpc(
                "admin_create_round",
                {
                    p_max_players: maxPlayers,
                    p_winner_count: winnerCount,
                    p_round_name: roundName
                }
            );

            if (error) throw error;

            return Response.json(
                { success: true, round: data },
                { headers: corsHeaders }
            );
        }

        if (action === "get_status") {
            const { data, error } = await supabase
                .from("game_rounds")
                .select("*")
                .eq("status", "open")
                .maybeSingle();

            if (error) throw error;

            return Response.json(
                { success: true, round: data },
                { headers: corsHeaders }
            );
        }

        return Response.json(
            { error: "Unknown action" },
            { status: 400, headers: corsHeaders }
        );

    } catch (error) {
        console.error("Admin function error:", error);

        return Response.json(
            { error: error.message || "Internal server error" },
            { status: 500, headers: corsHeaders }
        );
    }
});
