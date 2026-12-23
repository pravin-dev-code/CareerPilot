import { useState, useEffect } from "react";
import {
  Sparkles,
  Loader2,
  BookOpen,
  Target,
  CheckCircle,
  Circle,
  Trophy,
  ExternalLink,
  Code,
  Trash2,
  GraduationCap,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get the logged-in user's ID.
const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));
    return user?._id || user?.id || user?.userId || null;
  } catch {
    return null;
  }
};

// Generate a separate storage key for each user.
const getStorageKey = () => {
  const userId = getCurrentUserId();
  return userId ? `careerPilot:${userId}:learningRoadmap` : null;
};

// Load the current user's roadmap.
const getSavedRoadmap = (storageKey) => {
  if (!storageKey) {
    return {
      roadmap: null,
      completedWeeks: [],
    };
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));

    return {
      roadmap: saved?.roadmap || null,
      completedWeeks: saved?.completedWeeks || [],
    };
  } catch {
    return {
      roadmap: null,
      completedWeeks: [],
    };
  }
};

// Convert resource text into a valid clickable URL.
const getResourceUrl = (resource) => {
  const value = String(resource || "").trim();

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (/^www\./i.test(value)) {
    return `https://${value}`;
  }

  return null;
};

const LearningRoadmap = () => {
  const [storageKey] = useState(() => getStorageKey());

  const [savedData] = useState(() => getSavedRoadmap(storageKey));

  const [role, setRole] = useState("Java Developer");
  const [currentLevel, setCurrentLevel] = useState("Beginner");
  const [duration, setDuration] = useState(8);

  const [roadmap, setRoadmap] = useState(savedData.roadmap);

  const [completedWeeks, setCompletedWeeks] = useState(
    savedData.completedWeeks
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Save roadmap and progress separately for each user.
  useEffect(() => {
    if (!storageKey) return;

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        roadmap,
        completedWeeks,
      })
    );
  }, [roadmap, completedWeeks, storageKey]);

  // Generate Roadmap.
  const generateRoadmap = async (e) => {
    e.preventDefault();

    if (!role.trim()) {
      setError("Please enter a target job role.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/learning/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: role.trim(),
          currentLevel,
          duration: Number(duration),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to generate learning roadmap."
        );
      }

      setRoadmap(data.roadmap);
      setCompletedWeeks([]);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // Toggle completed week.
  const toggleWeek = (weekNumber) => {
    setCompletedWeeks((prev) =>
      prev.includes(weekNumber)
        ? prev.filter((week) => week !== weekNumber)
        : [...prev, weekNumber]
    );
  };

  // Delete roadmap.
  const deleteRoadmap = () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this learning roadmap?"
    );

    if (!confirmed) return;

    setRoadmap(null);
    setCompletedWeeks([]);

    if (storageKey) {
      localStorage.removeItem(storageKey);
    }
  };

  const totalWeeks = roadmap?.weeks?.length || 0;

  const progressPercentage =
    totalWeeks > 0
      ? Math.round((completedWeeks.length / totalWeeks) * 100)
      : 0;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-indigo-600 mb-2">
          <GraduationCap size={24} />
          <span className="font-semibold text-sm">
            AI CAREER DEVELOPMENT
          </span>
        </div>

        <h1 className="text-3xl font-bold text-gray-900">
          Learning Roadmap
        </h1>

        <p className="text-gray-500 mt-2">
          Get a personalized learning path to achieve your career goals.
        </p>
      </div>

      {/* Generator */}
      <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">
            Create Your Learning Path
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Tell us your career goal and current skill level.
          </p>
        </div>

        <form onSubmit={generateRoadmap} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Job Role
              </label>

              <input
                type="text"
                list="careerRoles"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Enter job role"
                className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500"
              />

              <datalist id="careerRoles">
                <option value="Java Developer" />
                <option value="Python Developer" />
                <option value="Frontend Developer" />
                <option value="Backend Developer" />
                <option value="Full Stack Developer" />
                <option value="MERN Stack Developer" />
                <option value="Software Engineer" />
                <option value="AI Engineer" />
                <option value="Machine Learning Engineer" />
                <option value="Data Scientist" />
                <option value="Data Analyst" />
                <option value="DevOps Engineer" />
                <option value="Cloud Engineer" />
                <option value="Cybersecurity Engineer" />
              </datalist>
            </div>

            {/* Level */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Skill Level
              </label>

              <select
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value)}
                className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Learning Duration
              </label>

              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={4}>4 Weeks</option>
                <option value={8}>8 Weeks</option>
                <option value={12}>12 Weeks</option>
                <option value={16}>16 Weeks</option>
              </select>
            </div>

          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={19} className="animate-spin" />
            ) : (
              <Sparkles size={19} />
            )}

            {loading ? "Generating Roadmap..." : "Generate My Roadmap"}
          </button>

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}
        </form>
      </div>

      {/* Roadmap Results */}
      {roadmap && (
        <div className="space-y-6">

          {/* Overview */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <p className="text-indigo-100 text-sm font-medium">
                  YOUR PERSONALIZED ROADMAP
                </p>

                <h2 className="text-2xl font-bold mt-2">
                  {roadmap.role}
                </h2>

                <p className="text-indigo-100 mt-3 leading-6">
                  {roadmap.overview}
                </p>
              </div>

              <button
                onClick={deleteRoadmap}
                className="flex items-center gap-2 bg-white/15 hover:bg-white/25 px-4 py-2 rounded-lg text-sm"
              >
                <Trash2 size={17} />
                Delete
              </button>
            </div>

            {/* Progress */}
            <div className="mt-7">
              <div className="flex justify-between text-sm mb-2">
                <span>Learning Progress</span>
                <span className="font-semibold">
                  {progressPercentage}%
                </span>
              </div>

              <div className="w-full bg-white/20 rounded-full h-3">
                <div
                  className="bg-white h-3 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>

              <p className="text-xs text-indigo-100 mt-2">
                {completedWeeks.length} of {totalWeeks} weeks completed
              </p>
            </div>
          </div>

          {/* Required Skills */}
          <div className="bg-white rounded-2xl border shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Target className="text-indigo-600" size={22} />

              <h2 className="text-xl font-semibold text-gray-800">
                Skills You Need to Learn
              </h2>
            </div>

            <div className="flex flex-wrap gap-3">
              {roadmap.requiredSkills?.map((skill, index) => (
                <span
                  key={index}
                  className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-full text-sm font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Weekly Roadmap */}
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Your Weekly Learning Plan
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Follow each stage and mark it complete when you finish.
              </p>
            </div>

            {roadmap.weeks?.map((week) => {
              const isCompleted = completedWeeks.includes(week.week);

              return (
                <div
                  key={week.week}
                  className={`bg-white rounded-2xl border shadow-sm p-6 ${
                    isCompleted ? "border-green-300" : ""
                  }`}
                >
                  {/* Week Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-3 rounded-xl ${
                          isCompleted
                            ? "bg-green-100 text-green-600"
                            : "bg-indigo-50 text-indigo-600"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle size={23} />
                        ) : (
                          <BookOpen size={23} />
                        )}
                      </div>

                      <div>
                        <p className="text-sm text-indigo-600 font-semibold">
                          WEEK {week.week}
                        </p>

                        <h3 className="text-lg font-bold text-gray-900 mt-1">
                          {week.title}
                        </h3>

                        <p className="text-sm text-gray-500 mt-2">
                          {week.description}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleWeek(week.week)}
                      className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${
                        isCompleted
                          ? "bg-green-100 text-green-700"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle size={17} />
                          Completed
                        </>
                      ) : (
                        <>
                          <Circle size={17} />
                          Mark Complete
                        </>
                      )}
                    </button>
                  </div>

                  {/* Topics */}
                  <div className="mt-6">
                    <h4 className="font-semibold text-gray-800 mb-3">
                      Topics to Learn
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {week.topics?.map((topic, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-2 text-sm text-gray-600"
                        >
                          <CheckCircle
                            size={17}
                            className="text-indigo-500 mt-0.5 shrink-0"
                          />
                          {topic}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tasks */}
                  <div className="mt-6">
                    <h4 className="font-semibold text-gray-800 mb-3">
                      Practical Tasks
                    </h4>

                    <div className="space-y-2">
                      {week.tasks?.map((task, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-2 text-sm text-gray-600"
                        >
                          <Target
                            size={17}
                            className="text-orange-500 mt-0.5 shrink-0"
                          />
                          {task}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Project */}
                  <div className="bg-indigo-50 rounded-xl p-4 mt-6">
                    <h4 className="flex items-center gap-2 font-semibold text-indigo-800 mb-2">
                      <Code size={18} />
                      Weekly Project / Milestone
                    </h4>

                    <p className="text-sm text-gray-700">
                      {week.project}
                    </p>
                  </div>

                  {/* Clickable Learning Resources */}
                  <div className="mt-6">
                    <h4 className="font-semibold text-gray-800 mb-3">
                      Learning Resources
                    </h4>

                    <div className="space-y-3">
                      {week.resources?.map((resource, index) => {
                        const url = getResourceUrl(resource);

                        return (
                          <div
                            key={index}
                            className="flex items-start gap-2 text-sm"
                          >
                            <ExternalLink
                              size={16}
                              className="mt-0.5 shrink-0 text-indigo-600"
                            />

                            {url ? (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 hover:text-indigo-800 hover:underline break-all"
                              >
                                {resource}
                              </a>
                            ) : (
                              <span className="text-gray-600">
                                {resource}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Final Project */}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-green-100 p-3 rounded-xl">
                <Trophy className="text-green-600" size={25} />
              </div>

              <h2 className="text-xl font-bold text-green-800">
                Final Capstone Project
              </h2>
            </div>

            <p className="text-gray-700 leading-6">
              {roadmap.finalProject}
            </p>

            {progressPercentage === 100 && (
              <div className="mt-5 bg-green-100 text-green-800 p-4 rounded-xl flex items-center gap-2">
                <CheckCircle size={21} />
                Congratulations! You completed your entire learning roadmap.
              </div>
            )}
          </div>

        </div>
      )}

      {/* Empty State */}
      {!roadmap && (
        <div className="bg-white border rounded-2xl p-10 text-center">
          <div className="bg-indigo-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto">
            <GraduationCap size={32} className="text-indigo-600" />
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mt-5">
            Your Learning Journey Starts Here
          </h2>

          <p className="text-gray-500 text-sm mt-2 max-w-md mx-auto">
            Generate your personalized roadmap and follow a structured
            learning path to reach your dream career.
          </p>
        </div>
      )}

    </div>
  );
};

export default LearningRoadmap;