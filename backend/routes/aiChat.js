const express = require("express");
const router = express.Router();
const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
const DEFAULT_OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-3.5-turbo";

router.post("/", async (req, res) => {
  try {
    const { message, resumeText, user } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required." });
    }

    const prompt = `
You are a career coach AI.

User name: ${user?.name || "User"}

Resume:
${resumeText || "No resume provided"}

User question:
${message}

Provide:
- Personalized career advice
- Suggested roles and a next-step roadmap
- Guidance to improve the user's job search and resume
`;

    const completion = await client.chat.completions.create({
      model: DEFAULT_OPENAI_MODEL,
      messages: [{ role: "user", content: prompt }],
    });

    res.json({
      reply: completion.choices?.[0]?.message?.content || completion.choices?.[0]?.text || "",
    });
  } catch (err) {
    console.error("AI Chat error:", err);
    const errorMessage = err.response?.data?.error?.message || err.message || "AI failed";
    const status = err.response?.status || 500;
    res.status(status).json({ error: errorMessage });
  }
});

module.exports = router;