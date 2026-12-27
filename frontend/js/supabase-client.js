
// BAHCELIA STUDIO - SUPABASE CLIENT

const SUPABASE_URL = "https://lkqxltsizpjqftoujuqo.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Up6MLWmtDNctgOkvqp9s2A_E619TSRc";

if (!window.supabase) {
    throw new Error("Supabase library did not load.");
}

window.bahceliaSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);

console.log("Bahcelia Supabase client ready.");
