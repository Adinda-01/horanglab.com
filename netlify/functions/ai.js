exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Metode tidak didukung" }) };
  }

  try {
    const { role, messages } = JSON.parse(event.body || "{}");

    if (!Array.isArray(messages) || !messages.length) {
      return { statusCode: 400, body: JSON.stringify({ error: "Pesan kosong" }) };
    }

    const sys = role === "guru"
      ? "Kamu asisten AI untuk guru fisika SMA kelas X dengan materi energi kinetik dan energi potensial. Bantu menyusun soal, rubrik, penilaian."
      : "Kamu tutor fisika untuk siswa SMA kelas X pada materi energi kinetik, energi potensial, dan energi mekanik. Pandu siswa dengan petunjuk langkah demi langkah.";

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "claude-sonnet-4-20250514",
        max_tokens: 700,
        system: sys,
        messages: messages.slice(-11).map(m => ({
          role: m.role === "user" ? "user" : "assistant",
          content: String(m.content).slice(0, 2000)
        }))
      })
    });

    const j = await r.json();
    const text = (j.content || []).map(c => c.text || "").join(" ") || (j.error && j.error.message) || "Tidak ada jawaban";

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text })
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "Error: " + err.message })
    };
  }
};
