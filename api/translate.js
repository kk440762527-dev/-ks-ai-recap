export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST method only" });
  }

  const key = process.env.GROQ_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "GROQ_API_KEY မတွေ့ပါ။ Vercel Environment Variables ကိုစစ်ပါ။" });
  }

  try {
    const { text, sourceLanguage = "Auto Detect", targetLanguage = "မြန်မာ" } = req.body || {};
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Subtitle စာသားမရှိပါ။" });
    }
    if (text.length > 45000) {
      return res.status(413).json({ error: "စာသားအရမ်းရှည်နေပါတယ်။ Subtitle ကို အပိုင်းခွဲပြီး စမ်းပါ။" });
    }
    if (typeof targetLanguage !== "string" || !targetLanguage.trim()) {
      return res.status(400).json({ error: "ဘာသာပြန်မယ့် ဘာသာစကားကို ရွေးပါ။" });
    }

    const sourceInstruction = sourceLanguage === "Auto Detect"
      ? "Detect the source language automatically from the subtitle content."
      : `The source language is ${sourceLanguage}.`;

    const system = `You are a professional multilingual subtitle and dialogue dubbing translator.
Translate the supplied subtitle into ${targetLanguage}.
${sourceInstruction}

CRITICAL RULES:
- Translate every subtitle block faithfully into natural, fluent spoken ${targetLanguage}.
- This is direct character dialogue dubbing, NOT recap narration. Preserve the speaker's point of view, including first-person wording.
- Keep every subtitle block, its exact block number, and exact timestamp line unchanged.
- Do not omit, merge, split, reorder, or invent any blocks.
- Keep character names and terms consistent. Do not translate character names unless the target language convention requires it.
- Translate only dialogue text. Preserve numbering, timestamps, formatting, and blank lines.
- Do not add explanations, speaker labels, summaries, or commentary.
- Return ONLY the complete translated subtitle text.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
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
    if (!translation) {
      return res.status(502).json({ error: "AI က စာသားမပြန်ပေးပါ။" });
    }
    return res.status(200).json({ translation });
  } catch (err) {
    return res.status(500).json({ error: "Server error: " + (err.message || "unknown") });
  }
}
