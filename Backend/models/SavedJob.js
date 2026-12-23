const mongoose = require("mongoose");

const savedJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    jobId: {
      type: String,
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    company: {
      type: String,
      default: "Not specified",
    },

    location: {
      type: String,
      default: "Not specified",
    },

    description: {
      type: String,
      default: "",
    },

    applicationUrl: {
      type: String,
      default: "",
    },

    postedDate: {
      type: String,
      default: "",
    },

    source: {
      type: String,
      default: "Adzuna",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent the same user from saving the same job twice
savedJobSchema.index(
  { userId: 1, jobId: 1 },
  { unique: true }
);

const SavedJob = mongoose.model("SavedJob", savedJobSchema);

module.exports = SavedJob;