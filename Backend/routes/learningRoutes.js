const express = require("express");
const Groq = require("groq-sdk");

const router = express.Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Generate Learning Roadmap
router.post("/generate", async (req, res) => {
  try {
    const { role, currentLevel, duration } = req.body;

    if (!role || !role.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a target job role.",
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Groq API key is not configured.",
      });
    }

    const prompt = `
You are an expert career mentor and technical learning planner.

Create a practical and structured learning roadmap.

Target Role: ${role}
Current Skill Level: ${currentLevel || "Beginner"}
Learning Duration: ${duration || 8} weeks

Requirements:
1. Create exactly ${duration || 8} weeks.
2. Start with fundamentals and gradually move to advanced topics.
3. Include practical topics for every week.
4. Include at least one hands-on task per week.
5. Include a weekly project or milestone.
6. Recommend useful learning resources.
7. Keep the roadmap realistic for a student.
8. Make the roadmap specific to the target role.
`;

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0.4,

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "learning_roadmap",
          strict: true,

          schema: {
            type: "object",
            properties: {
              role: {
                type: "string",
              },

              overview: {
                type: "string",
              },

              requiredSkills: {
                type: "array",
                items: {
                  type: "string",
                },
              },

              weeks: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    week: {
                      type: "integer",
                    },
                    title: {
                      type: "string",
                    },
                    description: {
                      type: "string",
                    },
                    topics: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },
                    tasks: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },
                    project: {
                      type: "string",
                    },
                    resources: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },
                  },
                  required: [
                    "week",
                    "title",
                    "description",
                    "topics",
                    "tasks",
                    "project",
                    "resources",
                  ],
                  additionalProperties: false,
                },
              },

              finalProject: {
                type: "string",
              },
            },

            required: [
              "role",
              "overview",
              "requiredSkills",
              "weeks",
              "finalProject",
            ],

            additionalProperties: false,
          },
        },
      },

      messages: [
        {
          role: "system",
          content: prompt,
        },
        {
          role: "user",
          content: "Generate my personalized learning roadmap.",
        },
      ],
    });

    const roadmap = JSON.parse(
      completion.choices[0].message.content
    );

    return res.status(200).json({
      success: true,
      message: "Learning roadmap generated successfully.",
      roadmap,
    });

  } catch (error) {
    console.error("Learning Roadmap Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate learning roadmap.",
    });
  }
});

module.exports = router;