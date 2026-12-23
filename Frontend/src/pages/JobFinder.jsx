import { useState, useEffect, useCallback } from "react";
import { addNotification } from "../utils/notificationUtils";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get logged-in user's ID
const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));
    return user?._id || user?.id || user?.userId || null;
  } catch {
    return null;
  }
};

// User-specific storage keys
const getUserStorageKey = (key) => {
  const userId = getCurrentUserId();
  return userId ? `careerPilot:${userId}:${key}` : null;
};

const getSavedArray = (key) => {
  if (!key) return [];

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const JobFinder = () => {
  const [userId] = useState(() => getCurrentUserId());

  const savedJobsStorageKey = userId
    ? `careerPilot:${userId}:savedJobs`
    : null;

  const appliedJobsStorageKey = userId
    ? `careerPilot:${userId}:applications`
    : null;

  const resumeStorageKey = userId
    ? `careerPilot:${userId}:resumeAnalysis`
    : null;

  const [keyword, setKeyword] = useState("Java Developer");
  const [location, setLocation] = useState("India");
  const [opportunityType, setOpportunityType] = useState("jobs");
  const [workMode, setWorkMode] = useState("all");
  const [experienceLevel, setExperienceLevel] = useState("all");
  const [jobType, setJobType] = useState("all");

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);
  const resultsPerPage = 10;

  const [savedJobs, setSavedJobs] = useState([]);
  const [savingJobId, setSavingJobId] = useState(null);
  const [saveError, setSaveError] = useState("");

  const [appliedJobs, setAppliedJobs] = useState(() =>
    getSavedArray(appliedJobsStorageKey)
  );

  const [applyingJobId, setApplyingJobId] = useState(null);

  // Load this user's saved jobs from MongoDB
  useEffect(() => {
    const fetchSavedJobs = async () => {
      const token = localStorage.getItem("careerPilotToken");

      if (!token || !userId) {
        setSavedJobs([]);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/saved-jobs`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load saved jobs.");
        }

        const normalizedJobs = (data.savedJobs || []).map((job) => ({
          ...job,
          id: String(job.jobId),
        }));

        setSavedJobs(normalizedJobs);

        if (savedJobsStorageKey) {
          localStorage.setItem(
            savedJobsStorageKey,
            JSON.stringify(normalizedJobs)
          );
        }

        window.dispatchEvent(new Event("savedJobsUpdated"));
      } catch (err) {
        console.error("Fetch saved jobs error:", err);
        setSaveError(err.message || "Unable to load saved jobs.");
      }
    };

    fetchSavedJobs();
  }, [userId, savedJobsStorageKey]);

  // Load applications from MongoDB
  const fetchAppliedJobs = useCallback(async () => {
    const token = localStorage.getItem("careerPilotToken");

    if (!token || !userId) {
      setAppliedJobs([]);
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/applications?t=${Date.now()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load applications.");
      }

      const normalizedApplications = (data.applications || []).map(
        (application) => ({
          ...application,
          id: String(application.jobId),
          jobId: String(application.jobId),
        })
      );

      setAppliedJobs(normalizedApplications);

      if (appliedJobsStorageKey) {
        localStorage.setItem(
          appliedJobsStorageKey,
          JSON.stringify(normalizedApplications)
        );
      }
    } catch (err) {
      console.error("Fetch applications error:", err);
    }
  }, [userId, appliedJobsStorageKey]);

  // Fetch applications on page load and when another component updates them
  useEffect(() => {
    fetchAppliedJobs();

    window.addEventListener("applicationsUpdated", fetchAppliedJobs);

    return () => {
      window.removeEventListener("applicationsUpdated", fetchAppliedJobs);
    };
  }, [fetchAppliedJobs]);

  // AI job-match analysis state
  const [aiAnalyses, setAiAnalyses] = useState({});
  const [aiLoadingJobId, setAiLoadingJobId] = useState(null);
  const [aiErrors, setAiErrors] = useState({});

  // Mark job as applied using MongoDB
  const markAsApplied = async (job) => {
    const token = localStorage.getItem("careerPilotToken");

    if (!token || !userId) {
      alert("Please log in to track your applications.");
      return;
    }

    const jobId = String(job.id);

    const alreadyApplied = appliedJobs.some(
      (appliedJob) =>
        String(appliedJob.jobId ?? appliedJob.id) === jobId
    );

    if (alreadyApplied) {
      alert("You have already added this job to your applications.");
      return;
    }

    try {
      setApplyingJobId(jobId);

      const response = await fetch(`${API_URL}/api/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobId,
          title: job.title,
          company: job.company,
          location: job.location,
          applicationUrl: job.applicationUrl,
          appliedAt: new Date().toISOString(),
        }),
      });

      const data = await response.json();

      if (response.status === 409) {
        await fetchAppliedJobs();
        alert("This job is already in your applications.");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add application.");
      }

      const newApplication = {
        ...data.application,
        id: String(data.application.jobId),
        jobId: String(data.application.jobId),
      };

      const updatedJobs = [...appliedJobs, newApplication];

      setAppliedJobs(updatedJobs);

      if (appliedJobsStorageKey) {
        localStorage.setItem(
          appliedJobsStorageKey,
          JSON.stringify(updatedJobs)
        );
      }

      // Synchronize Application Tracker and Dashboard
      window.dispatchEvent(new Event("applicationsUpdated"));

      addNotification({
        title: "Application Added",
        message: `Your application for ${job.title} at ${job.company} has been added to your Application Tracker.`,
        type: "application",
      });

      alert("Job successfully added to your Application Tracker!");
    } catch (err) {
      console.error("Mark as applied error:", err);
      alert(err.message || "Unable to add application.");
    } finally {
      setApplyingJobId(null);
    }
  };

  // Save or remove a job in MongoDB
  const toggleSaveJob = async (job) => {
    const token = localStorage.getItem("careerPilotToken");

    if (!token || !userId) {
      setSaveError("Please login to save jobs.");
      return;
    }

    const jobId = String(job.id);

    const alreadySaved = savedJobs.some(
      (savedJob) => String(savedJob.jobId ?? savedJob.id) === jobId
    );

    try {
      setSavingJobId(jobId);
      setSaveError("");

      let updatedJobs;

      if (alreadySaved) {
        const response = await fetch(
          `${API_URL}/api/saved-jobs/${encodeURIComponent(jobId)}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to remove saved job.");
        }

        updatedJobs = savedJobs.filter(
          (savedJob) => String(savedJob.jobId ?? savedJob.id) !== jobId
        );

        alert("Job removed from Saved Jobs.");
      } else {
        const response = await fetch(`${API_URL}/api/saved-jobs`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            jobId,
            title: job.title,
            company: job.company,
            location: job.location,
            description: job.description,
            applicationUrl: job.applicationUrl,
            postedDate: job.postedDate,
            source: job.source || "Adzuna",
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to save job.");
        }

        updatedJobs = [
          ...savedJobs,
          { ...job, id: jobId, jobId },
        ];

        addNotification({
          title: "Job Saved Successfully",
          message: `${job.title} at ${job.company} has been added to your Saved Jobs.`,
          type: "job",
        });

        alert("Job successfully saved!");
      }

      setSavedJobs(updatedJobs);

      if (savedJobsStorageKey) {
        localStorage.setItem(
          savedJobsStorageKey,
          JSON.stringify(updatedJobs)
        );
      }

      window.dispatchEvent(new Event("savedJobsUpdated"));
    } catch (err) {
      console.error("Save job error:", err);
      setSaveError(err.message || "Something went wrong.");
    } finally {
      setSavingJobId(null);
    }
  };

  // Get this user's resume analysis
  const [resumeData] = useState(() => {
    if (!resumeStorageKey) return null;

    try {
      return JSON.parse(localStorage.getItem(resumeStorageKey));
    } catch {
      return null;
    }
  });

  const analysis = resumeData?.analysis;

  // Collect skills from uploaded resume
  const resumeSkills = [
    ...(analysis?.skills?.technical || []),
    ...(analysis?.skills?.soft || []),
    ...(analysis?.matchedSkills || []),
  ].filter(
    (skill, index, self) =>
      skill &&
      self.findIndex((item) => item.toLowerCase() === skill.toLowerCase()) ===
        index
  );

  // Calculate resume skill match
  const calculateJobMatch = (job) => {
    if (resumeSkills.length === 0) {
      return {
        percentage: null,
        matchedSkills: [],
      };
    }

    const jobText = `${job.title || ""} ${job.description || ""}`.toLowerCase();

    const matchedSkills = resumeSkills.filter((skill) => {
      const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const pattern = new RegExp(
        `(^|[^a-z0-9+#])${escapedSkill}(?=$|[^a-z0-9+#])`,
        "i"
      );

      return pattern.test(jobText);
    });

    const percentage = Math.round(
      (matchedSkills.length / resumeSkills.length) * 100
    );

    return {
      percentage,
      matchedSkills,
    };
  };

  // AI-powered job matching
  const analyzeJobWithAI = async (job) => {
    if (resumeSkills.length === 0) {
      setAiErrors((previous) => ({
        ...previous,
        [job.id]: "Analyze your resume first to use AI job matching.",
      }));
      return;
    }

    try {
      setAiLoadingJobId(job.id);

      setAiErrors((previous) => ({
        ...previous,
        [job.id]: "",
      }));

      const response = await fetch(`${API_URL}/api/jobs/match`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeSkills,
          job: {
            title: job.title,
            company: job.company,
            description: job.description,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.analysis) {
        throw new Error(data.message || "Unable to analyze this job.");
      }

      setAiAnalyses((previous) => ({
        ...previous,
        [job.id]: data.analysis,
      }));
    } catch (err) {
      setAiErrors((previous) => ({
        ...previous,
        [job.id]: err.message || "AI job analysis failed. Please try again.",
      }));
    } finally {
      setAiLoadingJobId(null);
    }
  };

  // Identify experience level
  const getExperienceCategory = (job) => {
    const text = `${job.title || ""} ${job.description || ""}`.toLowerCase();

    if (/\b(intern|internship|apprentice)\b/i.test(text)) {
      return "internship";
    }

    if (
      /\b(fresher|freshers|no experience required|zero experience|campus hiring|recent graduate|new graduate)\b/i.test(
        text
      ) ||
      /\b0\s*(?:to|-)\s*1\s*years?\b/i.test(text)
    ) {
      return "fresher";
    }

    if (
      /\b(senior|sr\.?|lead|manager|principal|architect|director|experienced professional)\b/i.test(
        text
      ) ||
      /\b(?:3|4|5|6|7|8|9|10)\+?\s*years?\s*(?:of\s*)?(?:experience|exp)\b/i.test(
        text
      )
    ) {
      return "experienced";
    }

    if (
      /\b(entry[- ]level|junior|jr\.?|graduate trainee|associate|entry level)\b/i.test(
        text
      ) ||
      /\b1\s*(?:to|-)\s*2\s*years?\b/i.test(text) ||
      /\b0\s*(?:to|-)\s*2\s*years?\b/i.test(text)
    ) {
      return "entry";
    }

    return "unknown";
  };

  // Search jobs with pagination
  const searchJobs = async (e, requestedPage = 1) => {
    if (e) e.preventDefault();

    if (!keyword.trim() || !location.trim()) {
      setError("Please enter both job role and location.");
      return;
    }

    const pageToFetch = Math.max(1, requestedPage);

    try {
      setLoading(true);
      setError("");
      setSearched(true);
      setCurrentPage(pageToFetch);
      setJobs([]);

      const searchKeyword =
        opportunityType === "internships"
          ? `${keyword.trim()} internship`
          : keyword.trim();

      const params = new URLSearchParams({
        what: searchKeyword,
        where: location.trim(),
        page: String(pageToFetch),
        resultsPerPage: String(resultsPerPage),
      });

      const response = await fetch(
        `${API_URL}/api/jobs/search?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch jobs.");
      }

      const todayUTC = new Date().toISOString().slice(0, 10);

      const validJobs = (data.jobs || []).filter((job) => {
        if (!job.postedDate) return false;

        const postedDate = new Date(job.postedDate);

        if (isNaN(postedDate.getTime())) return false;

        const postedDateUTC = job.postedDate.slice(0, 10);

        if (postedDateUTC > todayUTC) return false;

        if (opportunityType === "internships") {
          const isInternship = /\b(intern|internship|apprentice)\b/i.test(
            job.title || ""
          );

          if (!isInternship) return false;
        }

        return true;
      });

      setJobs(validJobs);

      const total = Number(data.totalJobs ?? data.count ?? data.total ?? 0);

      setTotalJobs(total);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setJobs([]);
      setTotalJobs(0);
    } finally {
      setLoading(false);
    }
  };

  // Filter jobs
  const filteredJobs = jobs.filter((job) => {
    const jobText = `${job.title || ""} ${job.description || ""}`.toLowerCase();

    if (workMode === "remote") {
      if (!/\b(remote|work from home|wfh|work remotely)\b/i.test(jobText)) {
        return false;
      }
    }

    if (workMode === "hybrid") {
      if (!/\bhybrid\b/i.test(jobText)) {
        return false;
      }
    }

    if (workMode === "onsite") {
      if (
        !/\b(on[- ]?site|in[- ]office|office[- ]based|work from office)\b/i.test(
          jobText
        )
      ) {
        return false;
      }
    }

    if (experienceLevel !== "all") {
      const category = getExperienceCategory(job);

      if (category !== experienceLevel) {
        return false;
      }
    }

    if (jobType !== "all") {
      const contractTime = (job.jobType || "").toLowerCase();
      const contractType = (job.contractType || "").toLowerCase();

      if (jobType === "full_time" && contractTime !== "full_time") {
        return false;
      }

      if (jobType === "part_time" && contractTime !== "part_time") {
        return false;
      }

      if (jobType === "permanent" && contractType !== "permanent") {
        return false;
      }

      if (jobType === "contract" && contractType !== "contract") {
        return false;
      }
    }

    return true;
  });

  // Sort by resume match percentage
  const sortedJobs = [...filteredJobs].sort((a, b) => {
    const matchA = calculateJobMatch(a).percentage ?? -1;
    const matchB = calculateJobMatch(b).percentage ?? -1;

    return matchB - matchA;
  });

  // Pagination calculations
  const totalPages = Math.ceil(totalJobs / resultsPerPage);

  const canGoPrevious = currentPage > 1;

  const canGoNext =
    totalPages > 0 ? currentPage < totalPages : jobs.length >= resultsPerPage;

  // Format posting date
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Find Jobs & Internships
        </h1>

        <p className="text-gray-500 mt-2">
          Discover opportunities that match your career goals.
        </p>
      </div>

      {/* Resume Status */}
      {!analysis ? (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <span className="text-amber-600 text-lg">⚠</span>

          <p className="text-sm text-amber-800">
            Upload your resume to activate personalized job matching.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 font-bold">✓</span>

            <p className="text-sm font-medium text-emerald-800">
              Resume successfully connected
            </p>
          </div>

          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-100">
            {resumeSkills.length} Skills Detected
          </span>
        </div>
      )}

      {/* Search Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <form
          onSubmit={(e) => searchJobs(e, 1)}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Role
            </label>

            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. Java Developer"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location
            </label>

            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. India"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Opportunity Type
            </label>

            <select
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="jobs">Full-Time Jobs</option>
              <option value="internships">Internships</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Work Mode
            </label>

            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">All Work Modes</option>
              <option value="remote">Remote</option>
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Experience Level
            </label>

            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">All Experience Levels</option>
              <option value="internship">Internship</option>
              <option value="fresher">Fresher</option>
              <option value="entry">Entry Level</option>
              <option value="experienced">Experienced</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Type
            </label>

            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">All Job Types</option>
              <option value="full_time">Full-Time</option>
              <option value="part_time">Part-Time</option>
              <option value="permanent">Permanent</option>
              <option value="contract">Contract</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg px-5 py-3 transition"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      {saveError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {saveError}
        </div>
      )}

      {/* Results */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">
            {opportunityType === "internships"
              ? "Internship Opportunities"
              : "Job Opportunities"}
          </h2>

          {searched && (
            <span className="text-sm text-gray-500">
              {filteredJobs.length} opportunities on this page
            </span>
          )}
        </div>

        {loading && (
          <div className="bg-white p-10 rounded-xl text-center border">
            <p className="text-gray-600">
              Finding the latest opportunities...
            </p>
          </div>
        )}

        {!loading && searched && filteredJobs.length === 0 && !error && (
          <div className="bg-white p-10 rounded-xl text-center border">
            <p className="text-gray-600">
              No opportunities found for these filters. Try changing your
              filters.
            </p>
          </div>
        )}

        {!loading &&
          sortedJobs.map((job) => {
            const match = calculateJobMatch(job);

            const isApplied = appliedJobs.some(
              (appliedJob) =>
                String(appliedJob.jobId ?? appliedJob.id) === String(job.id)
            );

            const isSaved = savedJobs.some(
              (savedJob) =>
                String(savedJob.jobId ?? savedJob.id) === String(job.id)
            );

            return (
              <div
                key={job.id}
                className="bg-white border border-gray-200 rounded-xl p-5 mb-4 hover:shadow-md transition"
              >
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900">
                      {job.title}
                    </h3>

                    <p className="text-blue-600 font-medium mt-1">
                      {job.company}
                    </p>

                    <div className="flex flex-wrap gap-3 mt-3 text-sm text-gray-500">
                      <span>📍 {job.location}</span>
                      <span>💼 {job.jobType || "Not specified"}</span>
                      <span>📅 {formatDate(job.postedDate)}</span>
                    </div>

                    {/* Resume Match */}
                    {match.percentage !== null && (
                      <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-semibold text-gray-800">
                            Resume Skill Match
                          </span>

                          <span className="text-lg font-bold text-blue-600">
                            {match.percentage}%
                          </span>
                        </div>

                        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${match.percentage}%` }}
                          />
                        </div>

                        <p className="text-xs text-gray-600 mt-3">
                          Matching skills:{" "}
                          {match.matchedSkills.length > 0
                            ? match.matchedSkills.join(", ")
                            : "No matching skills found"}
                        </p>
                      </div>
                    )}

                    {/* AI Job Match Analysis */}
                    {aiAnalyses[job.id] && (
                      <div className="mt-4 rounded-lg border border-purple-200 bg-purple-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-semibold text-purple-900">
                            AI Job Match Analysis
                          </h4>

                          <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-bold text-purple-700">
                            {aiAnalyses[job.id].matchScore}% Match
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-gray-700">
                          {aiAnalyses[job.id].explanation}
                        </p>

                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                              Matched Skills
                            </p>

                            <p className="mt-1 text-sm text-gray-700">
                              {aiAnalyses[job.id].matchedSkills.length
                                ? aiAnalyses[job.id].matchedSkills.join(", ")
                                : "No direct matches identified"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                              Missing Skills
                            </p>

                            <p className="mt-1 text-sm text-gray-700">
                              {aiAnalyses[job.id].missingSkills.length
                                ? aiAnalyses[job.id].missingSkills.join(", ")
                                : "No major missing skills identified"}
                            </p>
                          </div>
                        </div>

                        {aiAnalyses[job.id].strengths.length > 0 && (
                          <div className="mt-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-700">
                              Strengths
                            </p>

                            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                              {aiAnalyses[job.id].strengths.map(
                                (item, index) => (
                                  <li key={index}>{item}</li>
                                )
                              )}
                            </ul>
                          </div>
                        )}

                        {aiAnalyses[job.id].gaps.length > 0 && (
                          <div className="mt-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-700">
                              Skill Gaps
                            </p>

                            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                              {aiAnalyses[job.id].gaps.map((item, index) => (
                                <li key={index}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {aiAnalyses[job.id].recommendations.length > 0 && (
                          <div className="mt-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-700">
                              Recommendations
                            </p>

                            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                              {aiAnalyses[job.id].recommendations.map(
                                (item, index) => (
                                  <li key={index}>{item}</li>
                                )
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Salary */}
                    {(job.salaryMin || job.salaryMax) && (
                      <p className="text-sm text-green-700 font-medium mt-3">
                        Salary: {job.salaryMin || "Not specified"} -{" "}
                        {job.salaryMax || "Not specified"} {job.salaryCurrency}
                      </p>
                    )}

                    {/* Description */}
                    <p className="text-gray-600 text-sm mt-3 line-clamp-3">
                      {job.description}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-row md:flex-col items-start gap-3">
                    <a
                      href={job.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium text-sm whitespace-nowrap"
                    >
                      Apply Now →
                    </a>

                    <button
                      onClick={() => analyzeJobWithAI(job)}
                      disabled={
                        aiLoadingJobId === job.id || resumeSkills.length === 0
                      }
                      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all ${
                        aiLoadingJobId === job.id || resumeSkills.length === 0
                          ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-500"
                          : "border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100"
                      }`}
                    >
                      {aiLoadingJobId === job.id
                        ? "Analyzing..."
                        : aiAnalyses[job.id]
                          ? "Refresh AI Analysis"
                          : "✨ AI Match Analysis"}
                    </button>

                    <button
                      onClick={() => toggleSaveJob(job)}
                      disabled={savingJobId === String(job.id)}
                      className={`self-start h-fit w-fit inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSaved
                          ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100"
                      }`}
                    >
                      {savingJobId === String(job.id)
                        ? "Saving..."
                        : isSaved
                          ? "★ Saved"
                          : "☆ Save Job"}
                    </button>

                    <button
                      onClick={() => markAsApplied(job)}
                      disabled={isApplied || applyingJobId === String(job.id)}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all ${
                        isApplied
                          ? "border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed"
                          : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                      }`}
                    >
                      {applyingJobId === String(job.id)
                        ? "Adding..."
                        : isApplied
                          ? "✓ Applied"
                          : "Mark as Applied"}
                    </button>

                    {aiErrors[job.id] && (
                      <p className="max-w-xs text-xs text-red-600" role="alert">
                        {aiErrors[job.id]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

        {/* Pagination */}
        {!loading && searched && totalJobs > resultsPerPage && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => searchJobs(null, currentPage - 1)}
              disabled={!canGoPrevious}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>

            <span className="text-sm font-medium text-gray-700">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => searchJobs(null, currentPage + 1)}
              disabled={!canGoNext}
              className="rounded-lg border border-blue-300 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Attribution */}
      <p className="text-xs text-gray-400 text-center">
        Job listings powered by Adzuna. Work mode and experience level are
        inferred from listing descriptions and may not always be accurate.
        Resume matching is based on skill overlap. Verify details on the
        original job listing before applying.
      </p>
    </div>
  );
};

export default JobFinder;