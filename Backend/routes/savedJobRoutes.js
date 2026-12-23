const express = require("express");
const SavedJob = require("../models/SavedJob");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// SAVE A JOB
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      jobId,
      title,
      company,
      location,
      description,
      applicationUrl,
      postedDate,
      source,
    } = req.body;

    if (!jobId || !title) {
      return res.status(400).json({
        success: false,
        message: "Job ID and title are required.",
      });
    }

    const savedJob = await SavedJob.create({
      userId: req.userId,
      jobId,
      title,
      company,
      location,
      description,
      applicationUrl,
      postedDate,
      source,
    });

    res.status(201).json({
      success: true,
      message: "Job saved successfully!",
      savedJob,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This job is already saved.",
      });
    }

    console.error("Save Job Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to save job.",
    });
  }
});

// GET ALL SAVED JOBS
router.get("/", authMiddleware, async (req, res) => {
  try {
    res.set({
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      Expires: "0",
    });

    const savedJobs = await SavedJob.find({
      userId: req.userId,
    }).sort({ createdAt: -1 });

    console.log("Logged-in User ID:", req.userId);
    console.log("Saved Jobs Found:", savedJobs.length);

    res.status(200).json({
      success: true,
      totalJobs: savedJobs.length,
      savedJobs,
    });
  } catch (error) {
    console.error("Fetch Saved Jobs Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch saved jobs.",
    });
  }
});

// DELETE A SAVED JOB
router.delete("/:jobId", authMiddleware, async (req, res) => {
  try {
    const deletedJob = await SavedJob.findOneAndDelete({
      userId: req.userId,
      jobId: req.params.jobId,
    });

    if (!deletedJob) {
      return res.status(404).json({
        success: false,
        message: "Saved job not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Saved job removed successfully!",
    });
  } catch (error) {
    console.error("Delete Saved Job Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete saved job.",
    });
  }
});

module.exports = router;