export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env.DB;

  // Ambil data username & token yang dikirim oleh dashboard via Headers atau Query
  const userClient = request.headers.get("X-Auth-User") || url.searchParams.get("user");
  const tokenClient = request.headers.get("X-Auth-Token") || url.searchParams.get("token");

  if (!userClient || !tokenClient) {
    return new Response(JSON.stringify({ error: "Sesi tidak valid, silakan login ulang." }), { 
      status: 401, 
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    // 🔥 ANTI-SHARING: Ambil token valid terakhir yang tersimpan di database D1
    const userDb = await db.prepare("SELECT session_token FROM users WHERE username = ?").bind(userClient).first();

    if (!userDb || userDb.session_token !== tokenClient) {
      // Jika token di browser berbeda dengan token terakhir di D1, artinya akun sudah login di HP lain!
      return new Response(JSON.stringify({ error: "KICK_USER", message: "Akun Anda terdeteksi sedang digunakan di perangkat lain!" }), { 
        status: 403, 
        headers: { "Content-Type": "application/json" }
      });
    }

    // ---- KODE ASLI RESPONS VIDEO BUNNY.NET KAMU ----
    // (Ganti bagian di bawah ini dengan kodingan fetch API Bunny.net asli milikmu jika berbeda)
    const LIBRARY_ID = "680881";
    const API_KEY = "48419cf5-bb26-4444-bc97b767ef26-95f2-4e94"; // Contoh key lama kamu
    
    const bunnyResponse = await fetch(`https://video.bunnycdn.com/library/${LIBRARY_ID}/videos?page=1&itemsPerPage=100&orderBy=date`, {
      method: "GET",
      headers: { "accept": "application/json", "AccessKey": API_KEY }
    });

    const data = await bunnyResponse.json();
    return new Response(JSON.stringify(data.items || []), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
