const express = require("express");
const Application = require("../models/Application");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const allowedStatuses = [
  "Applied",
  "Interview",
  "Selected",
  "Rejected",
];

// ADD APPLICATION
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      jobId,
      title,
      company,
      location,
      description,
      applicationUrl,
      source,
      appliedAt,
    } = req.body;

    if (!jobId || !title || !company) {
      return res.status(400).json({
        success: false,
        message: "Job ID, title, and company are required.",
      });
    }

    const existingApplication = await Application.findOne({
      userId: req.userId,
      jobId: String(jobId),
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "This job is already in your applications.",
      });
    }

    const application = await Application.create({
      userId: req.userId,
      jobId: String(jobId),
      title,
      company,
      location: location || "",
      description: description || "",
      applicationUrl: applicationUrl || "",
      source: source || "",
      applicationStatus: "Applied",
      appliedAt: appliedAt || new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Application added successfully.",
      application,
    });
  } catch (error) {
    console.error("Add Application Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This job is already in your applications.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to add application.",
    });
  }
});

// GET ALL APPLICATIONS
router.get("/", authMiddleware, async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");

    const applications = await Application.find({
      userId: req.userId,
    }).sort({ appliedAt: -1 });

    return res.status(200).json({
      success: true,
      applications,
    });
  } catch (error) {
    console.error("Fetch Applications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch applications.",
    });
  }
});

// UPDATE APPLICATION STATUS
router.put("/:jobId", authMiddleware, async (req, res) => {
  try {
    const { applicationStatus } = req.body;

    if (!allowedStatuses.includes(applicationStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status.",
      });
    }

    const application = await Application.findOneAndUpdate(
      {
        userId: req.userId,
        jobId: req.params.jobId,
      },
      {
        applicationStatus,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Application status updated.",
      application,
    });
  } catch (error) {
    console.error("Update Application Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update application status.",
    });
  }
});

// DELETE APPLICATION
router.delete("/:jobId", authMiddleware, async (req, res) => {
  try {
    const application = await Application.findOneAndDelete({
      userId: req.userId,
      jobId: req.params.jobId,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Application removed successfully.",
    });
  } catch (error) {
    console.error("Delete Application Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove application.",
    });
  }
});

module.exports = router;