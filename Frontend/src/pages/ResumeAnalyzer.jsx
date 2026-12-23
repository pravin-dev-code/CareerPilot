import { useState, useEffect } from "react";
import {
  UploadCloud,
  FileText,
  X,
  Sparkles,
  CheckCircle,
  Target,
  Brain,
  TrendingUp,
  Loader2,
  AlertCircle,
  Award,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ResumeAnalyzer = () => {
  const [file, setFile] = useState(null);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [analysis, setAnalysis] = useState(null);
  const [savedRole, setSavedRole] = useState("");

  // Identify the logged-in user
  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("careerPilotUser")) || null;
    } catch {
      return null;
    }
  });

  const userId =
    currentUser?._id || currentUser?.id || currentUser?.userId || null;

  const resumeStorageKey = userId
    ? `careerPilot:${userId}:resumeAnalysis`
    : null;

  // Load only the current user's resume analysis
  useEffect(() => {
    if (!resumeStorageKey) {
      setAnalysis(null);
      setSavedRole("");
      return;
    }

    try {
      const savedAnalysis = JSON.parse(
        localStorage.getItem(resumeStorageKey)
      );

      if (savedAnalysis?.analysis) {
        setAnalysis(savedAnalysis.analysis);
        setSavedRole(savedAnalysis.targetRole || "");
        setRole(savedAnalysis.targetRole || "");
      } else {
        setAnalysis(null);
        setSavedRole("");
      }
    } catch (error) {
      console.error("Unable to load resume analysis:", error);
      setAnalysis(null);
      setSavedRole("");
    }
  }, [resumeStorageKey]);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a PDF file.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File size must be below 5 MB.");
      return;
    }

    setFile(selectedFile);
    setAnalysis(null);
    setError("");
  };

  const handleAnalyze = async () => {
    if (!userId || !resumeStorageKey) {
      setError("Please login again to analyze your resume.");
      return;
    }

    if (!file) {
      setError("Please upload your resume first.");
      return;
    }

    if (!role) {
      setError("Please select your target job role.");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null);

    try {
      const formData = new FormData();

      formData.append("resume", file);
      formData.append("targetRole", role);

      const token = localStorage.getItem("careerPilotToken");

      const response = await fetch(`${API_URL}/api/resume/analyze`, {
        method: "POST",
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || data.message || "Resume analysis failed."
        );
      }

      // Save analysis under the current user's ID
      const analysisData = {
        analysis: data.analysis,
        targetRole: role,
        analyzedAt: new Date().toISOString(),
      };

      localStorage.setItem(
        resumeStorageKey,
        JSON.stringify(analysisData)
      );

      setAnalysis(data.analysis);
      setSavedRole(role);

      // Scroll to analysis results
      setTimeout(() => {
        document.getElementById("analysis-results")?.scrollIntoView({
          behavior: "smooth",
        });
      }, 100);
    } catch (err) {
      console.error("Resume Analysis Error:", err);
      setError(err.message || "Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  const ScoreCard = ({ title, score, icon: Icon }) => (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{title}</p>
          <h3 className="text-4xl font-bold text-gray-900 mt-2">
            {score ?? 0}
            <span className="text-lg text-gray-400">/100</span>
          </h3>
        </div>

        <div className="bg-indigo-50 text-indigo-600 p-4 rounded-xl">
          <Icon size={28} />
        </div>
      </div>

      <div className="w-full bg-gray-100 rounded-full h-2 mt-5">
        <div
          className="bg-indigo-600 h-2 rounded-full transition-all duration-700"
          style={{
            width: `${Math.min(100, Math.max(0, score ?? 0))}%`,
          }}
        />
      </div>
    </div>
  );

  const SkillList = ({ title, skills, color }) => (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <h3 className="font-bold text-gray-900 mb-4">{title}</h3>

      <div className="flex flex-wrap gap-2">
        {skills?.length > 0 ? (
          skills.map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${color}`}
            >
              {skill}
            </span>
          ))
        ) : (
          <p className="text-sm text-gray-400">No skills found.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div>
        <div className="flex items-center gap-2 text-indigo-600 mb-2">
          <Sparkles size={20} />
          <span className="font-semibold text-sm">AI POWERED ANALYSIS</span>
        </div>

        <h1 className="text-3xl font-bold text-gray-900">
          AI Resume Analyzer
        </h1>

        <p className="text-gray-500 mt-2">
          Analyze your resume, discover skill gaps and improve your chances of
          getting hired.
        </p>
      </div>

      {/* UPLOAD SECTION */}
      <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 mb-2">
          Upload Your Resume
        </h2>

        <p className="text-sm text-gray-500 mb-6">
          Upload your latest resume to get an AI-powered evaluation.
        </p>

        <label className="border-2 border-dashed border-indigo-200 bg-indigo-50/40 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 transition">
          <input
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={loading}
          />

          <div className="bg-indigo-100 p-4 rounded-full mb-4">
            <UploadCloud size={32} className="text-indigo-600" />
          </div>

          <h3 className="font-semibold text-gray-800">
            Click to upload or select your resume
          </h3>

          <p className="text-sm text-gray-500 mt-2">
            PDF format only (Maximum 5 MB)
          </p>
        </label>

        {/* SELECTED FILE */}
        {file && (
          <div className="flex items-center justify-between mt-5 p-4 bg-green-50 border border-green-100 rounded-xl">
            <div className="flex items-center gap-3">
              <FileText className="text-green-600" size={25} />

              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {file.name}
                </p>

                <p className="text-xs text-gray-500">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setFile(null);
                setAnalysis(null);
                setError("");
              }}
              className="text-gray-500 hover:text-red-500 disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>
        )}

        {/* TARGET ROLE */}
        <div className="mt-7">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Target Job Role
          </label>

          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setAnalysis(null);
            }}
            disabled={loading}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 text-gray-700"
          >
            <option value="">Select your preferred role</option>
            <option>Software Developer</option>
            <option>Frontend Developer</option>
            <option>Backend Developer</option>
            <option>Full Stack Developer</option>
            <option>Java Developer</option>
            <option>Python Developer</option>
            <option>Data Analyst</option>
            <option>Machine Learning Engineer</option>
          </select>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mt-5 flex items-center gap-2 p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {/* ANALYZE BUTTON */}
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="w-full mt-7 bg-indigo-600 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-indigo-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 size={19} className="animate-spin" />
              Analyzing Your Resume...
            </>
          ) : (
            <>
              <Sparkles size={19} />
              Analyze My Resume
            </>
          )}
        </button>
      </div>

      {/* ANALYSIS RESULTS */}
      {analysis && (
        <div id="analysis-results" className="space-y-6">
          <div>
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <CheckCircle size={20} />
              <span className="font-semibold text-sm">
                ANALYSIS COMPLETED
              </span>
            </div>

            <h2 className="text-2xl font-bold text-gray-900">
              Your Resume Analysis
            </h2>

            <p className="text-gray-500 mt-1">
              AI-powered evaluation for {savedRole || role}.
            </p>
          </div>

          {/* SCORES */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <ScoreCard
              title="ATS Score"
              score={analysis.atsScore}
              icon={Target}
            />

            <ScoreCard
              title="Role Match"
              score={analysis.roleMatch?.score}
              icon={Award}
            />
          </div>

          {/* CANDIDATE SUMMARY */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-3">
              Candidate Summary
            </h3>

            <p className="text-gray-600 leading-7">
              {analysis.candidateSummary}
            </p>
          </div>

          {/* ROLE MATCH EXPLANATION */}
          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6">
            <h3 className="font-bold text-indigo-900 mb-2">
              Role Match Explanation
            </h3>

            <p className="text-indigo-800 leading-7">
              {analysis.roleMatch?.explanation}
            </p>
          </div>

          {/* SKILLS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SkillList
              title="Matched Skills"
              skills={analysis.matchedSkills}
              color="bg-green-50 text-green-700"
            />

            <SkillList
              title="Missing Skills"
              skills={analysis.missingSkills}
              color="bg-red-50 text-red-700"
            />
          </div>

          {/* TECHNICAL AND SOFT SKILLS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SkillList
              title="Technical Skills"
              skills={analysis.skills?.technical}
              color="bg-indigo-50 text-indigo-700"
            />

            <SkillList
              title="Soft Skills"
              skills={analysis.skills?.soft}
              color="bg-purple-50 text-purple-700"
            />
          </div>

          {/* STRENGTHS */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <h3 className="font-bold text-gray-900 mb-4">Your Strengths</h3>

            <div className="space-y-3">
              {analysis.strengths?.map((strength, index) => (
                <div key={index} className="flex gap-3 items-start">
                  <CheckCircle
                    size={20}
                    className="text-green-600 mt-0.5 shrink-0"
                  />

                  <p className="text-gray-600">{strength}</p>
                </div>
              ))}
            </div>
          </div>

          {/* IMPROVEMENTS */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <h3 className="font-bold text-gray-900 mb-5">
              Improvement Suggestions
            </h3>

            <div className="space-y-5">
              {analysis.improvements?.map((item, index) => (
                <div key={index} className="border-l-4 border-indigo-500 pl-4">
                  <h4 className="font-semibold text-gray-900">
                    {item.title}
                  </h4>

                  <p className="text-gray-600 text-sm leading-6 mt-1">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* ANALYZE AGAIN */}
          <button
            onClick={() => {
              setAnalysis(null);
              setFile(null);
              setRole("");
              setSavedRole("");

              document.querySelector("h1")?.scrollIntoView({
                behavior: "smooth",
              });
            }}
            className="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold hover:bg-gray-800 transition"
          >
            Analyze Another Resume
          </button>
        </div>
      )}

      {/* FEATURES */}
      {!analysis && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-5">
            What You'll Get
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {[
              {
                icon: Target,
                title: "ATS Score",
                description:
                  "Understand how well your resume matches your target role.",
              },
              {
                icon: Brain,
                title: "Skill Analysis",
                description:
                  "Discover your technical and professional skills.",
              },
              {
                icon: TrendingUp,
                title: "Improvement Tips",
                description:
                  "Get actionable suggestions to improve your resume.",
              },
              {
                icon: CheckCircle,
                title: "Skill Gap Analysis",
                description:
                  "Identify missing skills for your desired career.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm"
                >
                  <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl w-fit">
                    <Icon size={23} />
                  </div>

                  <h3 className="font-bold text-gray-900 mt-4">
                    {item.title}
                  </h3>

                  <p className="text-sm text-gray-500 mt-2 leading-6">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResumeAnalyzer;