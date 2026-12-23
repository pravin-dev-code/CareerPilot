const express = require("express");
const Groq = require("groq-sdk");

const router = express.Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Career Assistant Chat API
router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    if (!Array.isArray(history)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history.",
      });
    }

    const conversationHistory = history
      .filter(
        (item) =>
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
      )
      .slice(-10)
      .map((item) => ({
        role: item.role,
        content: item.content,
      }));

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",

      messages: [
        {
          role: "system",
          content: `
You are CareerPilot AI, a friendly and knowledgeable career assistant.

Your responsibilities:
1. Provide career guidance to students and professionals.
2. Explain programming concepts in beginner-friendly language.
3. Help users prepare for technical and HR interviews.
4. Suggest relevant skills, technologies, and learning resources.
5. Help users improve their resumes and job applications.
6. Guide users in finding jobs and internships.

Instructions:
- Give clear, practical, and accurate answers.
- Use simple English.
- Prefer short paragraphs and bullet points.
- Give examples when useful.
- For coding questions, explain the solution step by step.
- Do not invent job openings, company information, or application links.
- If you are unsure about something, say so honestly.
- Stay focused on career, education, programming, and professional development.
`,
        },
        ...conversationHistory,
        {
          role: "user",
          content: message.trim(),
        },
      ],

      temperature: 0.5,
      max_completion_tokens: 1500,
    });

    const reply = completion.choices[0]?.message?.content;

    if (!reply) {
      throw new Error("AI did not return a response.");
    }

    res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("Career Assistant Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to generate an AI response. Please try again.",
    });
  }
});

module.exports = router;