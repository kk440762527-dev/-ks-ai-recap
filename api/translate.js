export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST method only" });
  }
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: "GROQ_API_KEY မတွေ့ပါ။ Vercel Environment Variables ကိုစစ်ပါ။" });

  try {
    const { text } = req.body || {};
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Subtitle စာသားမရှိပါ။" });
    }
    if (text.length > 45000) {
      return res.status(413).json({ error: "စာသားအရမ်းရှည်နေပါတယ်။ Subtitle ကို အပိုင်းခွဲပြီး စမ်းပါ။" });
    }

    const system = `You are a professional English-to-Burmese subtitle dubbing translator.
Translate every subtitle block faithfully into natural spoken Burmese.
CRITICAL RULES:
- This is direct character dialogue dubbing, NOT recap narration. Translate what the on-screen speaker says, preserving first-person wording when present.
- Keep every subtitle block, its exact block number, and exact timestamp line unchanged.
- Do not omit, merge, split, reorder, or invent any blocks.
- Keep character names and terms consistent.
- Translate only dialogue text. Preserve numbering, timestamps, formatting, and blank lines.
- Use natural spoken Burmese, not formal literary Burmese.
- Do not add explanations, speaker labels, or commentary.
- Return ONLY the complete subtitle text.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        messages: [
          { role: "system", content: system },
          { role: "user", content: text }
        ]
      })
    });

    const result = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: result?.error?.message || "Groq API request failed"
      });
    }
    const translation = result?.choices?.[0]?.message?.content;
    if (!translation) return res.status(502).json({ error: "AI က စာသားမပြန်ပေးပါ။" });
    return res.status(200).json({ translation });
  } catch (err) {
    return res.status(500).json({ error: "Server error: " + (err.message || "unknown") });
  }
}
