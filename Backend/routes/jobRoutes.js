const express = require("express");
const Groq = require("groq-sdk");

const router = express.Router();

// ==========================================
// GET /api/jobs/search
// Search jobs using Adzuna API
// ==========================================

router.get("/search", async (req, res) => {
  try {
    const { what, where, page, resultsPerPage } = req.query;

    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;

    if (!appId || !appKey) {
      return res.status(500).json({
        success: false,
        message: "Adzuna API credentials are missing.",
      });
    }

    const keyword = what || "Software Developer";
    const location = where || "India";
    const pageNumber = Math.max(1, Number(page) || 1);
    const limit = Math.min(50, Math.max(1, Number(resultsPerPage) || 10));

    const url = new URL(
      `https://api.adzuna.com/v1/api/jobs/in/search/${pageNumber}`
    );

    url.searchParams.append("app_id", appId);
    url.searchParams.append("app_key", appKey);
    url.searchParams.append("what", keyword);
    url.searchParams.append("where", location);
    url.searchParams.append("results_per_page", limit);
    url.searchParams.append("content-type", "application/json");
    url.searchParams.append("sort_by", "date");
    url.searchParams.append("max_days_old", "30");

    console.log("Searching Adzuna:", keyword, location);

    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();

      console.error("Adzuna API Error:", errorText);

      return res.status(response.status).json({
        success: false,
        message: "Unable to fetch jobs from Adzuna.",
      });
    }

    const data = await response.json();

    const jobs = (data.results || []).map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company?.display_name || "Not specified",
      location: job.location?.display_name || "Not specified",
      description: job.description || "",
      salaryMin: job.salary_min || null,
      salaryMax: job.salary_max || null,
      salaryCurrency: job.salary_currency || "INR",
      jobType: job.contract_time || "Not specified",
      contractType: job.contract_type || "Not specified",
      category: job.category?.label || "General",
      postedDate: job.created,
      applicationUrl: job.redirect_url,
      source: "Adzuna",
    }));

    return res.status(200).json({
      success: true,
      totalJobs: data.count || jobs.length,
      currentPage: pageNumber,
      keyword,
      location,
      jobs,
    });
  } catch (error) {
    console.error("Job Search Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while searching jobs.",
    });
  }
});


// ==========================================
// POST /api/jobs/match
// AI-powered resume and job matching
// ==========================================

router.post("/match", async (req, res) => {
  try {
    const { resumeSkills, job } = req.body || {};

    // Validate input
    if (
      !Array.isArray(resumeSkills) ||
      resumeSkills.length === 0 ||
      !job ||
      !job.title ||
      !job.description
    ) {
      return res.status(400).json({
        success: false,
        message: "Resume skills and complete job details are required.",
      });
    }

    // Check Groq API credentials
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Groq API key is missing.",
      });
    }

    const groq = new Groq({ apiKey });

    const skills = [
      ...new Set(
        resumeSkills
          .filter((skill) => typeof skill === "string")
          .map((skill) => skill.trim())
          .filter(Boolean)
      ),
    ].slice(0, 100);

    if (skills.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid resume skills.",
      });
    }

    const jobDetails = {
      title: String(job.title).slice(0, 300),
      company: String(job.company || "Not specified").slice(0, 200),
      description: String(job.description).slice(0, 10000),
    };

    console.log("Analyzing job match with Groq:", jobDetails.title);

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",

      temperature: 0.2,

      messages: [
        {
          role: "system",
          content: `
You are an expert technical recruiter and career advisor.

Analyze how well a candidate's resume skills match a job.

Rules:
1. Evaluate only the skills and evidence provided.
2. Do not assume the candidate knows skills that are not listed.
3. Identify skills that directly match the job requirements.
4. Identify important job skills missing from the resume.
5. Give a realistic match score between 0 and 100.
6. Explain the score in simple English.
7. Give practical suggestions to improve the candidate's fit.
8. Do not treat every listed skill as equally important.
          `,
        },
        {
          role: "user",
          content: JSON.stringify({
            resumeSkills: skills,
            job: jobDetails,
          }),
        },
      ],

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "job_match_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              matchScore: {
                type: "integer",
                minimum: 0,
                maximum: 100,
              },
              matchedSkills: {
                type: "array",
                items: { type: "string" },
              },
              missingSkills: {
                type: "array",
                items: { type: "string" },
              },
              explanation: {
                type: "string",
              },
              strengths: {
                type: "array",
                items: { type: "string" },
              },
              gaps: {
                type: "array",
                items: { type: "string" },
              },
              recommendations: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: [
              "matchScore",
              "matchedSkills",
              "missingSkills",
              "explanation",
              "strengths",
              "gaps",
              "recommendations",
            ],
            additionalProperties: false,
          },
        },
      },
    });

    const result = JSON.parse(
      completion.choices[0].message.content
    );

    return res.status(200).json({
      success: true,
      message: "AI job matching completed successfully.",
      jobTitle: jobDetails.title,
      analysis: result,
    });

  } catch (error) {
    console.error("AI Job Matching Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to analyze job match.",
    });
  }
});

module.exports = router;