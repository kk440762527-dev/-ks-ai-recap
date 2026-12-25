export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }

  try {
    const { text } = req.body || {};

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "စာသားမရှိပါ" });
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
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: `You are a professional English-to-Burmese dubbing translator.
Translate the provided subtitle text into natural, fluent spoken Burmese.
This is direct dubbing, NOT a recap or narration.
Preserve every block number, timestamp, line order, and formatting exactly.
Never omit, merge, summarize, or invent any dialogue.
Keep character names consistent.
Translate dialogue in the original speaker's first-person viewpoint.
Return only the translated subtitle text.`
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
        error: data.error?.message || "Groq API error"
      });
    }

    return res.status(200).json({
      translatedText: data.choices?.[0]?.message?.content || ""
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
