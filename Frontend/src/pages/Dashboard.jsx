import {
  FileText,
  BriefcaseBusiness,
  CalendarCheck,
  Bookmark,
  ArrowUpRight,
  Sparkles,
  MapPin,
  Clock,
  TrendingUp,
  ChevronRight,
  CheckCircle,
  XCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get the logged-in user's ID.
const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("careerPilotUser")) || null;
  } catch {
    return null;
  }
};

const getCurrentUserId = () => {
  const user = getCurrentUser();

  return user?._id || user?.id || user?.userId || null;
};

// Generate user-specific localStorage keys.
const getUserStorageKey = (key) => {
  const userId = getCurrentUserId();

  return userId ? `careerPilot:${userId}:${key}` : null;
};

// Safely read user-specific localStorage data.
const getUserStorageData = (key, fallback = null) => {
  const storageKey = getUserStorageKey(key);

  if (!storageKey) return fallback;

  try {
    const data = localStorage.getItem(storageKey);

    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
};

const stats = [
  {
    title: "Resume Score",
    description: "Your profile strength",
    icon: FileText,
    color: "bg-indigo-100 text-indigo-600",
  },
  {
    title: "Jobs Applied",
    description: "Applications submitted",
    icon: BriefcaseBusiness,
    color: "bg-blue-100 text-blue-600",
  },
  {
    title: "Interviews",
    description: "Interview opportunities",
    icon: CalendarCheck,
    color: "bg-green-100 text-green-600",
  },
  {
    title: "Selected",
    description: "Successful applications",
    icon: CheckCircle,
    color: "bg-emerald-100 text-emerald-600",
  },
  {
    title: "Rejected",
    description: "Unsuccessful applications",
    icon: XCircle,
    color: "bg-red-100 text-red-600",
  },
  {
    title: "Saved Jobs",
    description: "Your saved opportunities",
    icon: Bookmark,
    color: "bg-purple-100 text-purple-600",
  },
];

const Dashboard = () => {
  const [user] = useState(() => getCurrentUser());

  // Resume analysis belonging to the logged-in user.
  const [resumeData, setResumeData] = useState(() =>
    getUserStorageData("resumeAnalysis")
  );

  // Applications belonging to the logged-in user.
  const [applications, setApplications] = useState(() =>
    getUserStorageData("applications", [])
  );

  // Saved jobs count.
  const [savedCount, setSavedCount] = useState(0);

  // Recommended jobs.
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] =
    useState(false);
  const [recommendationsError, setRecommendationsError] = useState("");

  // Fetch saved jobs from MongoDB for the logged-in user.
  useEffect(() => {
    let isMounted = true;

    const fetchSavedJobs = async () => {
      const token = localStorage.getItem("careerPilotToken");

      if (!token) {
        if (isMounted) setSavedCount(0);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/saved-jobs`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to fetch saved jobs.");
        }

        const savedJobs = data.savedJobs || [];

        if (isMounted) {
          setSavedCount(savedJobs.length);

          const storageKey = getUserStorageKey("savedJobs");

          if (storageKey) {
            localStorage.setItem(
              storageKey,
              JSON.stringify(
                savedJobs.map((job) => ({
                  ...job,
                  id: String(job.jobId),
                }))
              )
            );
          }
        }
      } catch (error) {
        console.error("Dashboard saved jobs error:", error);

        if (isMounted) {
          setSavedCount(0);
        }
      }
    };

    fetchSavedJobs();

    const handleSavedJobsUpdate = () => {
      fetchSavedJobs();
    };

    window.addEventListener(
      "savedJobsUpdated",
      handleSavedJobsUpdate
    );

    return () => {
      isMounted = false;

      window.removeEventListener(
        "savedJobsUpdated",
        handleSavedJobsUpdate
      );
    };
  }, []);

  // Update applications and resume data when they change.
  useEffect(() => {
    const updateApplications = () => {
      setApplications(getUserStorageData("applications", []));
    };

    const updateResumeData = () => {
      setResumeData(getUserStorageData("resumeAnalysis"));
    };

    const handleStorageChange = (event) => {
      const applicationsKey = getUserStorageKey("applications");
      const resumeKey = getUserStorageKey("resumeAnalysis");

      if (
        !event.key ||
        event.key === applicationsKey
      ) {
        updateApplications();
      }

      if (
        !event.key ||
        event.key === resumeKey
      ) {
        updateResumeData();
      }
    };

    window.addEventListener(
      "applicationsUpdated",
      updateApplications
    );

    window.addEventListener(
      "resumeAnalysisUpdated",
      updateResumeData
    );

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener(
        "applicationsUpdated",
        updateApplications
      );

      window.removeEventListener(
        "resumeAnalysisUpdated",
        updateResumeData
      );

      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Fetch recommended jobs using the analyzed resume's target role.
  useEffect(() => {
    let isMounted = true;

    const fetchRecommendedJobs = async () => {
      const targetRole = resumeData?.targetRole;

      if (!targetRole) {
        setRecommendedJobs([]);
        setRecommendationsError("");
        return;
      }

      try {
        setRecommendationsLoading(true);
        setRecommendationsError("");

        const params = new URLSearchParams({
          what: targetRole,
          where: "India",
        });

        const response = await fetch(
          `${API_URL}/api/jobs/search?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch jobs");
        }

        // Extract skills from this user's resume.
        const analysis = resumeData?.analysis;

        const resumeSkills = [
          ...(analysis?.skills?.technical || []),
          ...(analysis?.skills?.soft || []),
          ...(analysis?.matchedSkills || []),
        ]
          .filter(
            (skill) =>
              typeof skill === "string" && skill.trim()
          )
          .map((skill) => skill.trim())
          .filter(
            (skill, index, array) =>
              array.findIndex(
                (item) =>
                  item.toLowerCase() === skill.toLowerCase()
              ) === index
          );

        // Calculate keyword-based skill match for each job.
        const jobsWithMatch = (data.jobs || []).map((job) => {
          const jobText =
            `${job.title || ""} ${job.description || ""}`.toLowerCase();

          const matchedSkills = resumeSkills.filter((skill) => {
            const escapedSkill = skill.replace(
              /[.*+?^${}()|[\]\\]/g,
              "\\$&"
            );

            const pattern = new RegExp(
              `(^|[^a-z0-9+#])${escapedSkill}(?=$|[^a-z0-9+#])`,
              "i"
            );

            return pattern.test(jobText);
          });

          const matchPercentage =
            resumeSkills.length > 0
              ? Math.round(
                  (matchedSkills.length / resumeSkills.length) * 100
                )
              : null;

          return {
            ...job,
            matchPercentage,
            matchedSkills,
          };
        });

        // Rank jobs by resume skill match.
        const sortedJobs = jobsWithMatch.sort(
          (a, b) =>
            (b.matchPercentage ?? -1) -
            (a.matchPercentage ?? -1)
        );

        if (isMounted) {
          setRecommendedJobs(sortedJobs.slice(0, 3));
        }
      } catch (error) {
        console.error("Recommended jobs error:", error);

        if (isMounted) {
          setRecommendationsError(
            "Unable to load recommendations. Please try again later."
          );

          setRecommendedJobs([]);
        }
      } finally {
        if (isMounted) {
          setRecommendationsLoading(false);
        }
      }
    };

    fetchRecommendedJobs();

    return () => {
      isMounted = false;
    };
  }, [resumeData]);

  const analysis = resumeData?.analysis;

  const atsScore = analysis?.atsScore;
  const roleMatch = analysis?.roleMatch?.score;

  const technicalSkills = analysis?.skills?.technical || [];
  const matchedSkills = analysis?.matchedSkills || [];
  const missingSkills = analysis?.missingSkills || [];

  const totalRelevantSkills =
    matchedSkills.length + missingSkills.length;

  const skillMatchPercentage =
    totalRelevantSkills > 0
      ? Math.round(
          (matchedSkills.length / totalRelevantSkills) * 100
        )
      : 0;

  // Application statistics.
  const jobsApplied = applications.length;

  const interviewCount = applications.filter(
    (job) => job.applicationStatus === "Interview"
  ).length;

  const selectedCount = applications.filter(
    (job) => job.applicationStatus === "Selected"
  ).length;

  const rejectedCount = applications.filter(
    (job) => job.applicationStatus === "Rejected"
  ).length;

  // Dynamic activity data - last 6 months.
  const activityData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();

    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));

    const year = date.getFullYear();
    const month = date.getMonth();

    const monthlyApplications = applications.filter((job) => {
      if (!job.appliedAt) return false;

      const appliedDate = new Date(job.appliedAt);

      return (
        appliedDate.getFullYear() === year &&
        appliedDate.getMonth() === month
      );
    });

    return {
      month: date.toLocaleDateString("en-IN", {
        month: "short",
      }),

      applications: monthlyApplications.length,

      interviews: monthlyApplications.filter(
        (job) => job.applicationStatus === "Interview"
      ).length,
    };
  });

  // Dynamic card values.
  const values = {
    "Resume Score":
      atsScore !== undefined && atsScore !== null
        ? `${atsScore}/100`
        : "Not analyzed",

    "Jobs Applied": jobsApplied,
    Interviews: interviewCount,
    Selected: selectedCount,
    Rejected: rejectedCount,
    "Saved Jobs": savedCount,
  };

  return (
    <div className="space-y-8">

      {/* Welcome Section */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            Welcome back, {user?.name || "there"}! 👋
          </h1>

          <p className="text-gray-500 mt-2">
            Track your career progress and discover new opportunities.
          </p>
        </div>

        <Link
          to="/resume-analyzer"
          className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-3 rounded-xl hover:bg-indigo-700 transition"
        >
          <Sparkles size={18} />
          Analyze Resume
        </Link>
      </section>

      {/* Statistics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">
                    {stat.title}
                  </p>

                  <h2 className="text-3xl font-bold text-gray-900 mt-3">
                    {values[stat.title]}
                  </h2>
                </div>

                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <Icon size={24} />
                </div>
              </div>

              <p className="text-xs text-gray-400 mt-4">
                {stat.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Analytics and Resume */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Application Activity */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Application Activity
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Your applications over the last 6 months
              </p>
            </div>

            <TrendingUp className="text-indigo-600" />
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient
                    id="applications"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#4F46E5"
                      stopOpacity={0.25}
                    />

                    <stop
                      offset="95%"
                      stopColor="#4F46E5"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="applications"
                  stroke="#4F46E5"
                  fill="url(#applications)"
                  strokeWidth={3}
                />

                <Area
                  type="monotone"
                  dataKey="interviews"
                  stroke="#10B981"
                  fill="transparent"
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap gap-6 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-600"></span>
              Applications
            </div>

            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500"></span>
              Interviews (current status)
            </div>
          </div>
        </div>

        {/* Resume Strength */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900">
            Resume Strength
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            {resumeData
              ? `Analysis for ${resumeData.targetRole || "your target role"}`
              : "Analyze your resume to see your score"}
          </p>

          <div className="flex justify-center my-8">
            <div
              className="w-36 h-36 rounded-full flex items-center justify-center"
              style={{
                background: `conic-gradient(#4F46E5 ${
                  atsScore || 0
                }%, #E0E7FF 0)`,
              }}
            >
              <div className="w-28 h-28 rounded-full bg-white flex items-center justify-center">
                <div className="text-center">
                  <h3 className="text-3xl font-bold text-gray-900">
                    {atsScore !== undefined && atsScore !== null
                      ? `${atsScore}%`
                      : "—"}
                  </h3>

                  <p className="text-xs text-gray-500">
                    Resume Score
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">
                  Technical Skills
                </span>

                <span className="font-semibold">
                  {technicalSkills.length}
                </span>
              </div>

              <div className="h-2 bg-gray-100 rounded-full">
                <div
                  className="h-2 bg-indigo-600 rounded-full transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      technicalSkills.length * 10
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">
                  Role Match
                </span>

                <span className="font-semibold">
                  {roleMatch !== undefined
                    ? `${roleMatch}%`
                    : "—"}
                </span>
              </div>

              <div className="h-2 bg-gray-100 rounded-full">
                <div
                  className="h-2 bg-green-500 rounded-full transition-all"
                  style={{
                    width: `${roleMatch || 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">
                  Skill Match
                </span>

                <span className="font-semibold">
                  {totalRelevantSkills > 0
                    ? `${skillMatchPercentage}%`
                    : "—"}
                </span>
              </div>

              <div className="h-2 bg-gray-100 rounded-full">
                <div
                  className="h-2 bg-purple-500 rounded-full transition-all"
                  style={{
                    width: `${skillMatchPercentage}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <Link
            to="/resume-analyzer"
            className="flex items-center justify-center gap-2 mt-7 text-indigo-600 font-semibold text-sm hover:gap-3 transition-all"
          >
            Improve Resume
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      {/* Recommended Opportunities */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Recommended Opportunities
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Ranked by skills found in your analyzed resume
            </p>
          </div>

          <Link
            to="/jobs"
            className="text-indigo-600 text-sm font-semibold flex items-center gap-1"
          >
            View All
            <ChevronRight size={18} />
          </Link>
        </div>

        {recommendationsLoading ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center text-gray-500">
            Finding opportunities for you...
          </div>
        ) : recommendationsError ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center">
            <p className="text-red-500 text-sm">
              {recommendationsError}
            </p>
          </div>
        ) : recommendedJobs.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center">
            <BriefcaseBusiness
              size={35}
              className="mx-auto text-gray-400 mb-3"
            />

            <h3 className="font-semibold text-gray-800">
              No recommendations available
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Analyze your resume to discover relevant opportunities.
            </p>

            <Link
              to="/resume-analyzer"
              className="inline-block mt-4 bg-indigo-600 text-white px-5 py-2 rounded-lg"
            >
              Analyze Resume
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {recommendedJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition"
              >
                <div className="flex justify-between items-start">
                  <div className="p-3 rounded-xl bg-indigo-100 text-indigo-600">
                    <BriefcaseBusiness size={24} />
                  </div>

                  <span className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                    {job.matchPercentage !== null
                      ? `${job.matchPercentage}% Match`
                      : "Match unavailable"}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-gray-900 mt-5">
                  {job.title}
                </h3>

                <p className="text-sm text-gray-500 mt-2">
                  {job.company}
                </p>

                {job.matchedSkills?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-gray-600 mb-2">
                      Matching Skills
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {job.matchedSkills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md text-xs"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 mt-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <MapPin size={14} />
                    {job.location}
                  </span>

                  <span className="flex items-center gap-1">
                    <Clock size={14} />
                    {job.jobType || job.contractType || "Not specified"}
                  </span>
                </div>

                <a
                  href={job.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center mt-6 bg-indigo-50 text-indigo-600 font-semibold py-3 rounded-xl hover:bg-indigo-600 hover:text-white transition"
                >
                  Apply Now
                </a>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-gray-400 mt-4">
          Job listings provided by Adzuna. Verify listing details before applying.
        </p>
      </section>

      {/* Career Tip */}
      <section className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-7 text-white">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={20} />

              <span className="font-semibold">
                Career Tip
              </span>
            </div>

            <h2 className="text-xl font-bold">
              Keep improving your technical skills!
            </h2>

            <p className="text-indigo-100 text-sm mt-2">
              Consistent learning and practical projects can improve your career opportunities.
            </p>
          </div>

          <Link
            to="/roadmap"
            className="bg-white text-indigo-700 px-5 py-3 rounded-xl font-semibold text-sm hover:bg-indigo-50 transition whitespace-nowrap"
          >
            Explore Roadmap
          </Link>
        </div>
      </section>

    </div>
  );
};

export default Dashboard;