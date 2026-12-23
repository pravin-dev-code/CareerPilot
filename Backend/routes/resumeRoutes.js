const express = require("express");
const multer = require("multer");
const Groq = require("groq-sdk");

const router = express.Router();

let groqClient;

function getGroqClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing from .env");
  }

  if (!groqClient) {
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }

  return groqClient;
}

// Store PDF temporarily in memory
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed."));
    }
  },
});

// AI Resume Analysis using Groq Structured Outputs
async function analyzeResumeWithGroq(resumeText, targetRole) {
  const groq = getGroqClient();

  const prompt = `
You are an expert technical recruiter and resume evaluator.

Analyze the following resume for the target job role: ${targetRole}.

RESUME TEXT:
${resumeText}

Instructions:
1. Evaluate only information supported by the resume.
2. Do not invent qualifications, skills, or experience.
3. Give an ATS score between 0 and 100.
4. Give a role match score between 0 and 100.
5. Identify technical and soft skills.
6. Identify skills that match the target role.
7. Identify important missing skills for the target role.
8. Give practical resume improvement suggestions.
9. Keep the candidate summary concise.
10. Return all required fields in the specified structure.
`;

  const attempts = 3;
  let response;

  for (let i = 1; i <= attempts; i++) {
    try {
      console.log(`Groq API attempt ${i}/${attempts}`);

      response = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",

        messages: [
          {
            role: "system",
            content:
              "You are an expert technical recruiter. Analyze resumes accurately and return the requested structured data.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],

        response_format: {
          type: "json_schema",
          json_schema: {
            name: "resume_analysis",
            strict: true,
            schema: {
              type: "object",

              properties: {
                atsScore: {
                  type: "integer",
                },

                candidateSummary: {
                  type: "string",
                },

                strengths: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                skills: {
                  type: "object",
                  properties: {
                    technical: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },
                    soft: {
                      type: "array",
                      items: {
                        type: "string",
                      },
                    },
                  },
                  required: ["technical", "soft"],
                  additionalProperties: false,
                },

                matchedSkills: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                missingSkills: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },

                improvements: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: {
                        type: "string",
                      },
                      description: {
                        type: "string",
                      },
                    },
                    required: ["title", "description"],
                    additionalProperties: false,
                  },
                },

                roleMatch: {
                  type: "object",
                  properties: {
                    score: {
                      type: "integer",
                    },
                    explanation: {
                      type: "string",
                    },
                  },
                  required: ["score", "explanation"],
                  additionalProperties: false,
                },
              },

              required: [
                "atsScore",
                "candidateSummary",
                "strengths",
                "skills",
                "matchedSkills",
                "missingSkills",
                "improvements",
                "roleMatch",
              ],

              additionalProperties: false,
            },
          },
        },

        temperature: 0.2,
        max_completion_tokens: 3000,
      });

      break;
    } catch (error) {
      const status = error.status;

      console.error("Groq API error:", error.message);

      if ((status === 429 || status >= 500) && i < attempts) {
        console.log("Groq temporarily unavailable. Retrying...");

        await new Promise((resolve) =>
          setTimeout(resolve, 3000 * i)
        );
      } else {
        throw error;
      }
    }
  }

  if (!response) {
    throw new Error("Groq API failed after multiple attempts.");
  }

  const choice = response.choices?.[0];

  if (!choice) {
    throw new Error("Groq did not return an analysis choice.");
  }

  if (choice.finish_reason === "length") {
    throw new Error("Groq response was incomplete. Please try again.");
  }

  const content = choice.message?.content;

  if (!content) {
    throw new Error("Groq returned an empty analysis.");
  }

  let analysis;

  try {
    analysis = JSON.parse(content);
  } catch (error) {
    console.error("Invalid JSON received from Groq:", content);
    throw new Error("Groq returned invalid JSON. Please try again.");
  }

  // Validate scores
  if (
    !Number.isInteger(analysis.atsScore) ||
    analysis.atsScore < 0 ||
    analysis.atsScore > 100
  ) {
    throw new Error("Invalid ATS score received from Groq.");
  }

  if (
    !Number.isInteger(analysis.roleMatch?.score) ||
    analysis.roleMatch.score < 0 ||
    analysis.roleMatch.score > 100
  ) {
    throw new Error("Invalid role match score received from Groq.");
  }

  return analysis;
}

// Resume OCR API
router.post("/analyze", upload.single("resume"), async (req, res) => {
  let worker;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF resume.",
      });
    }

    console.log("Resume received:", req.file.originalname);

    // Import required libraries
    const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const { createCanvas } = await import("@napi-rs/canvas");
    const { createWorker } = await import("tesseract.js");

    // Load PDF
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(req.file.buffer),
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;

    console.log("Total PDF pages:", pdf.numPages);

    // Limit processing to 5 pages
    if (pdf.numPages > 5) {
      return res.status(400).json({
        success: false,
        message: "Please upload a resume with a maximum of 5 pages.",
      });
    }

    // Start OCR worker
    worker = await createWorker("eng");

    let extractedText = "";

    // Process every page
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      console.log(`Processing page ${pageNumber}...`);

      const page = await pdf.getPage(pageNumber);

      // Render PDF page into an image
      const viewport = page.getViewport({ scale: 2.5 });

      const canvas = createCanvas(
        Math.ceil(viewport.width),
        Math.ceil(viewport.height)
      );

      const context = canvas.getContext("2d");

      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      // Convert image to PNG
      const imageBuffer = canvas.toBuffer("image/png");

      // Recognize text using OCR
      const result = await worker.recognize(imageBuffer);

      extractedText += `\n${result.data.text}`;

      console.log(`Page ${pageNumber} OCR completed.`);
    }

    extractedText = extractedText.trim();

    console.log("OCR extraction completed.");

    if (!extractedText) {
      return res.status(400).json({
        success: false,
        message: "OCR could not recognize text in this PDF.",
      });
    }

    // Generate AI resume analysis using Groq
    console.log("Sending resume to Groq AI...");

    const targetRole = req.body.targetRole || "Software Developer";

    const analysis = await analyzeResumeWithGroq(
      extractedText,
      targetRole
    );

    console.log("Groq analysis completed successfully!");

    return res.status(200).json({
      success: true,
      message: "Resume analyzed successfully!",
      filename: req.file.originalname,
      targetRole,
      extractionMethod: "OCR",
      extractedText,
      analysis,
    });

  } catch (error) {
    console.error("Resume Analysis Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process resume.",
      error: error.message,
    });

  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
});

module.exports = router;