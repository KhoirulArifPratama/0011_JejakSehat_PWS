// Integrasi LLM opsional (OpenAI-compatible chat completions).
// Hanya dipakai untuk pertanyaan umum yang tidak dikenali mesin aturan.
// Jika env belum diisi atau request gagal, chatbot otomatis memakai jawaban rule-based.

function isEnabled() {
  return Boolean(process.env.CHAT_LLM_API_KEY && process.env.CHAT_LLM_API_URL);
}

async function askLlm({ message, user = null }) {
  if (!isEnabled()) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  const systemPrompt = [
    "Kamu adalah JejakSehat Assistant, asisten kesehatan berbahasa Indonesia untuk aplikasi rekam medis keluarga JejakSehat.",
    "Jawab singkat, ramah, dan terstruktur (maksimal 120 kata) memakai poin-poin bila perlu.",
    "Berikan informasi edukasi umum, bukan diagnosis atau resep obat.",
    "Selalu ingatkan pengguna untuk berkonsultasi ke dokter/faskes bila keluhan berat atau berlanjut.",
    "Untuk kondisi darurat (nyeri dada, sesak berat, perdarahan hebat, pingsan), sarankan segera hubungi 119/IGD.",
    "Jangan pernah mengarang data pribadi pengguna; data pengguna hanya berasal dari sistem JejakSehat."
  ].join(" ");

  const userContext = user
    ? `Pengguna sedang login sebagai ${user.nama || "pengguna"} dengan role ${user.role || "PASIEN"}.`
    : "Pengguna belum login (tamu).";

  try {
    const response = await fetch(process.env.CHAT_LLM_API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CHAT_LLM_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.CHAT_LLM_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: `${systemPrompt} ${userContext}` },
          { role: "user", content: message }
        ],
        temperature: 0.4,
        max_tokens: 350
      })
    });

    if (!response.ok) return null;

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;

    if (typeof content !== "string" || !content.trim()) return null;

    return content.trim();
  } catch (error) {
    console.warn("LLM chatbot gagal, memakai jawaban rule-based:", error.message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  isEnabled,
  askLlm
};
