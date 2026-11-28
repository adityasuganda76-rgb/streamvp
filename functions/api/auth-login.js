export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const db = env.DB;
    const { username, password } = await request.json();

    if (!username || !password) {
      return new Response(JSON.stringify({ error: "Username dan Password wajib diisi!" }), { status: 400 });
    }

    // Ambil data user dari D1
    const user = await db.prepare("SELECT username, password, subscription_until FROM users WHERE username = ?")
                         .bind(username)
                         .first();

    if (!user || user.password !== password) {
      return new Response(JSON.stringify({ error: "Username atau Password salah!" }), { status: 401 });
    }

    // 🔥 ANTI-SHARING: Generate Token Sesi Unik Baru menggunakan Crypto API Cloudflare
    const uuid = crypto.randomUUID(); 
    const sessionToken = `STRM-SESI-${uuid}`;

    // Simpan token baru ini ke database D1 (Menimpa token sesi perangkat lama jika ada)
    await db.prepare("UPDATE users SET session_token = ? WHERE username = ?")
              .bind(sessionToken, username)
              .run();

    return new Response(JSON.stringify({
      message: "Login Berhasil!",
      user: {
        username: user.username,
        subscription_until: user.subscription_until,
        session_token: sessionToken // Kirim token ini agar disimpan di browser user
      }
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
