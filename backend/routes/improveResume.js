const express = require("express");
const OpenAI = require("openai");

const router = express.Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const DEFAULT_OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-3.5-turbo";

router.post("/", async (req, res) => {
  try {
    const { resumeText } = req.body;

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({ error: "Resume text is required." });
    }

    const prompt = `
You are a professional resume writer.

Improve the following resume:
- Rewrite bullet points with strong action verbs
- Make it ATS friendly
- Make it impactful and concise

Resume:
${resumeText}
`;

    const response = await openai.chat.completions.create({
      model: DEFAULT_OPENAI_MODEL,
      messages: [{ role: "user", content: prompt }],
    });

    const improved =
      response.choices?.[0]?.message?.content || response.choices?.[0]?.text || "";

    res.json({ improved });
  } catch (err) {
    console.error("Improve resume error:", err);
    const errorMessage =
      err.response?.data?.error?.message || err.message || "Failed to improve resume";
    const statusCode = err.response?.status || 500;
    res.status(statusCode).json({ error: errorMessage });
  }
});

module.exports = router;
