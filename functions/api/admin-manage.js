// Ganti dengan kredensial Supabase asli milikmu
const SUPABASE_URL = "https://zwtgqzbjvbyunmxtvmsa.supabase.co"; 
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp3dGdsemJqdmJ5dW5teHR2bXNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDAwMDAwMDAsImV4cCI6MjA1MDAwMDAwMH0.xxxx"; // Pakai anon key milikmu

// PIN rahasia untuk masuk ke halaman admin kamu
const ADMIN_PIN_RAHASIA = "123456"; 

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  
  // Ambil PIN dari header atau parameter untuk validasi admin
  const inputPin = request.headers.get("X-Admin-PIN") || url.searchParams.get("pin");
  
  if (inputPin !== ADMIN_PIN_RAHASIA) {
    return new Response(JSON.stringify({ error: "Akses ditolak! PIN Admin salah atau tidak menyertakan identitas." }), {
      status: 403,
      headers: { "Content-Type": "application/json" }
    });
  }

  // --- OPSI 1: JIKA MENERIMA REQUEST GET (AMBIL SEMUA USER) ---
  if (request.method === "GET") {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/users?select=*&order=created_at.desc`, {
        method: "GET",
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${SUPABASE_KEY}`
        }
      });

      const data = await response.json();
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), { status: 500 });
    }
  }

  // --- OPSI 2: JIKA MENERIMA REQUEST POST (UPDATE MASA AKTIF USER) ---
  if (request.method === "POST") {
    try {
      const body = await request.json();
      const { username, new_sub_until } = body;

      if (!username || !new_sub_until) {
        return new Response(JSON.stringify({ error: "Data kurang lengkap." }), { status: 400 });
      }

      // Update kolom subUntil di database Supabase berdasarkan username
      const response = await fetch(`${SUPABASE_URL}/rest/v1/users?username=eq.${username}`, {
        method: "PATCH",
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          "Prefer": "return=representation"
        },
        body: JSON.stringify({ subUntil: new_sub_until })
      });

      if (!response.ok) throw new Error("Gagal memperbarui database Supabase");

      return new Response(JSON.stringify({ success: true, message: `Masa aktif ${username} berhasil diperbarui!` }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), { status: 500 });
    }
  }

  return new Response("Method not allowed", { status: 405 });
}
