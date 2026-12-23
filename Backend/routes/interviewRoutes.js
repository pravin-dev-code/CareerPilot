const express = require("express");
const Groq = require("groq-sdk");

const router = express.Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ==========================================
// 1. Generate Interview Questions
// ==========================================

router.post("/questions", async (req, res) => {
  try {
    const { role, category, difficulty } = req.body;

    if (!role || !category || !difficulty) {
      return res.status(400).json({
        success: false,
        message: "Role, category and difficulty are required.",
      });
    }

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0.7,

      messages: [
        {
          role: "system",
          content:
            "You are an expert technical interviewer. Generate relevant and realistic interview questions.",
        },
        {
          role: "user",
          content: `Generate exactly 5 interview questions for the following details:

          Job Role: ${role}
          Category: ${category}
          Difficulty: ${difficulty}

          Questions should be relevant to the selected role and difficulty.`,
        },
      ],

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "interview_questions",
          strict: true,
          schema: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    topic: { type: "string" },
                    difficulty: { type: "string" },
                  },
                  required: ["question", "topic", "difficulty"],
                  additionalProperties: false,
                },
              },
            },
            required: ["questions"],
            additionalProperties: false,
          },
        },
      },
    });

    const result = JSON.parse(
      completion.choices[0].message.content
    );

    res.status(200).json({
      success: true,
      message: "Interview questions generated successfully.",
      role,
      category,
      questions: result.questions,
    });
  } catch (error) {
    console.error("Interview Question Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to generate interview questions.",
    });
  }
});

// ==========================================
// 2. Evaluate Interview Answer
// ==========================================

router.post("/evaluate", async (req, res) => {
  try {
    const { role, question, answer } = req.body;

    if (
      !role ||
      !question ||
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Role, question and answer are required.",
      });
    }

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0.3,

      messages: [
        {
          role: "system",
          content:
            "You are an experienced interviewer. Evaluate candidate answers fairly and provide constructive feedback. Do not give high scores to incomplete or incorrect answers.",
        },
        {
          role: "user",
          content: `Evaluate this interview answer.

          Job Role: ${role}
          Interview Question: ${question}
          Candidate Answer: ${answer}

          Give a score out of 10 based on correctness, relevance, clarity and completeness.
          Provide strengths, improvements and an ideal answer.`,
        },
      ],

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "answer_evaluation",
          strict: true,
          schema: {
            type: "object",
            properties: {
              score: {
                type: "integer",
              },
              strengths: {
                type: "array",
                items: { type: "string" },
              },
              improvements: {
                type: "array",
                items: { type: "string" },
              },
              idealAnswer: {
                type: "string",
              },
              feedback: {
                type: "string",
              },
            },
            required: [
              "score",
              "strengths",
              "improvements",
              "idealAnswer",
              "feedback",
            ],
            additionalProperties: false,
          },
        },
      },
    });

    const evaluation = JSON.parse(
      completion.choices[0].message.content
    );

    res.status(200).json({
      success: true,
      message: "Answer evaluated successfully.",
      evaluation,
    });
  } catch (error) {
    console.error("Answer Evaluation Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to evaluate answer.",
    });
  }
});

module.exports = router;