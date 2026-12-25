export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST method required" });
  }

  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "GROQ_API_KEY မတွေ့ပါ။ Vercel Environment Variables ကိုစစ်ပါ။"
      });
    }

    const { text } = req.body || {};

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Subtitle စာသားမရှိပါ။" });
    }

    if (text.length > 45000) {
      return res.status(400).json({ error: "စာသားရှည်လွန်းပါတယ်။ အပိုင်းခွဲပါ။" });
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey.trim()
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            {
              role: "system",
              content: `You are a professional English-to-Burmese subtitle dubbing translator.
Translate all dialogue into natural spoken Burmese.
This is direct dubbing, not recap narration.
Preserve every subtitle number, timestamp, order and formatting.
Never omit, merge, summarize or invent any dialogue.
Keep character names consistent.
Use the original speaker's point of view.
Return only the translated subtitles.`
            },
            {
              role: "user",
              content: text
            }
          ],
          temperature: 0.3
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Groq API request failed"
      });
    }

    const translatedText =
      data.choices?.[0]?.message?.content;

    if (!translatedText) {
      return res.status(502).json({
        error: "Groq က ဘာသာပြန်စာသား ပြန်မပေးပါ။"
      });
    }

    return res.status(200).json({ translatedText });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Server error"
    });
  }
}
