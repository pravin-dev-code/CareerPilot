import { useState, useEffect } from "react";
import {
  Sparkles,
  Loader2,
  MessageSquare,
  Send,
  Award,
  CheckCircle,
  Lightbulb,
  Target,
  TrendingUp,
  Trophy,
  History,
  Trash2,
  X,
  Calendar,
  Clock,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get the current logged-in user's ID.
const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));
    return user?._id || user?.id || user?.userId || null;
  } catch {
    return null;
  }
};

// Keep interview progress separate for every user.
const getStorageKey = () => {
  const userId = getCurrentUserId();
  return userId ? `careerPilot:${userId}:interviewProgress` : null;
};

// Load saved data for the current user.
const getSavedData = (storageKey) => {
  if (!storageKey) {
    return { currentSession: {}, history: [] };
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));

    // Support previous storage format.
    if (saved && !saved.currentSession) {
      return {
        currentSession: {
          questions: saved.questions || [],
          answers: saved.answers || {},
          evaluations: saved.evaluations || {},
          role: "Java Developer",
          category: "Technical",
          difficulty: "Beginner",
          sessionId: null,
        },
        history: [],
      };
    }

    return {
      currentSession: saved?.currentSession || {},
      history: saved?.history || [],
    };
  } catch {
    return {
      currentSession: {},
      history: [],
    };
  }
};

const createSessionId = () => {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
};

const InterviewPrep = () => {
  const [storageKey] = useState(() => getStorageKey());
  const [savedData] = useState(() => getSavedData(storageKey));

  const savedSession = savedData.currentSession;

  const [role, setRole] = useState(
    savedSession.role || "Java Developer"
  );

  const [category, setCategory] = useState(
    savedSession.category || "Technical"
  );

  const [difficulty, setDifficulty] = useState(
    savedSession.difficulty || "Beginner"
  );

  const [questions, setQuestions] = useState(
    savedSession.questions || []
  );

  const [answers, setAnswers] = useState(
    savedSession.answers || {}
  );

  const [evaluations, setEvaluations] = useState(
    savedSession.evaluations || {}
  );

  const [sessionId, setSessionId] = useState(
    savedSession.sessionId || null
  );

  const [history, setHistory] = useState(savedData.history || []);

  const [showHistory, setShowHistory] = useState(false);

  const [selectedSession, setSelectedSession] = useState(null);

  const [evaluatingIndex, setEvaluatingIndex] = useState(null);
  const [evaluationErrors, setEvaluationErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Save progress and history automatically.
  useEffect(() => {
    if (!storageKey) return;

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        currentSession: {
          questions,
          answers,
          evaluations,
          role,
          category,
          difficulty,
          sessionId,
        },
        history,
      })
    );
  }, [
    questions,
    answers,
    evaluations,
    role,
    category,
    difficulty,
    sessionId,
    history,
    storageKey,
  ]);

  // Current session progress.
  const completedQuestions = Object.keys(evaluations).length;

  const scores = Object.values(evaluations).map(
    (evaluation) => Number(evaluation.score) || 0
  );

  const averageScore =
    scores.length > 0
      ? (
          scores.reduce((total, score) => total + score, 0) /
          scores.length
        ).toFixed(1)
      : 0;

  const bestScore =
    scores.length > 0 ? Math.max(...scores) : 0;

  const progressPercentage =
    questions.length > 0
      ? Math.round((completedQuestions / questions.length) * 100)
      : 0;

  // Overall history statistics.
  const allSessionScores = history.map(
    (session) => Number(session.averageScore) || 0
  );

  const overallAverage =
    allSessionScores.length > 0
      ? (
          allSessionScores.reduce((total, score) => total + score, 0) /
          allSessionScores.length
        ).toFixed(1)
      : 0;

  // Generate Interview Questions.
  const generateQuestions = async () => {
    if (!role.trim()) {
      setError("Please enter a job role.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/interview/questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: role.trim(),
          category,
          difficulty,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to generate questions.");
      }

      setQuestions(data.questions || []);
      setAnswers({});
      setEvaluations({});
      setEvaluationErrors({});
      setSessionId(createSessionId());
      setSelectedSession(null);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // Evaluate Interview Answer.
  const evaluateAnswer = async (question, index) => {
    const answer = answers[index]?.trim();

    if (!answer) {
      setEvaluationErrors((prev) => ({
        ...prev,
        [index]: "Please write your answer first.",
      }));
      return;
    }

    try {
      setEvaluatingIndex(index);

      setEvaluationErrors((prev) => ({
        ...prev,
        [index]: "",
      }));

      const response = await fetch(`${API_URL}/api/interview/evaluate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role,
          question,
          answer,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to evaluate answer.");
      }

      const newEvaluations = {
        ...evaluations,
        [index]: data.evaluation,
      };

      setEvaluations(newEvaluations);

      // Check if all questions are completed.
      const isSessionCompleted =
        questions.length > 0 &&
        Object.keys(newEvaluations).length === questions.length;

      if (isSessionCompleted) {
        const finalScores = Object.values(newEvaluations).map(
          (evaluation) => Number(evaluation.score) || 0
        );

        const sessionAverage = (
          finalScores.reduce((total, score) => total + score, 0) /
          finalScores.length
        ).toFixed(1);

        const completedSession = {
          id: sessionId || createSessionId(),
          role,
          category,
          difficulty,
          questions,
          answers: {
            ...answers,
            [index]: answer,
          },
          evaluations: newEvaluations,
          completedAt: new Date().toISOString(),
          averageScore: Number(sessionAverage),
          bestScore: Math.max(...finalScores),
        };

        // Prevent duplicate session entries.
        setHistory((prev) => {
          const existingIndex = prev.findIndex(
            (session) => session.id === completedSession.id
          );

          if (existingIndex !== -1) {
            const updatedHistory = [...prev];
            updatedHistory[existingIndex] = completedSession;
            return updatedHistory;
          }

          return [completedSession, ...prev];
        });
      }
    } catch (err) {
      setEvaluationErrors((prev) => ({
        ...prev,
        [index]: err.message || "Something went wrong.",
      }));
    } finally {
      setEvaluatingIndex(null);
    }
  };

  // Delete an interview session.
  const deleteSession = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this interview session?"
    );

    if (!confirmed) return;

    setHistory((prev) =>
      prev.filter((session) => session.id !== id)
    );

    if (selectedSession?.id === id) {
      setSelectedSession(null);
    }
  };

  // Format date.
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Interview Preparation
          </h1>

          <p className="text-gray-500 mt-2">
            Practice interviews with AI-generated questions and get instant
            feedback on your answers.
          </p>
        </div>

        <button
          onClick={() => {
            setShowHistory(true);
            setSelectedSession(null);
          }}
          className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-3 rounded-xl font-medium hover:bg-indigo-700"
        >
          <History size={19} />
          Interview History ({history.length})
        </button>
      </div>

      {/* Overall Performance */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border shadow-sm p-6">

          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Overall Interview Performance
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            <div className="bg-indigo-50 rounded-xl p-5">
              <p className="text-sm text-gray-600">
                Total Completed Sessions
              </p>

              <h3 className="text-3xl font-bold text-indigo-700 mt-3">
                {history.length}
              </h3>
            </div>

            <div className="bg-green-50 rounded-xl p-5">
              <p className="text-sm text-gray-600">
                Overall Average Score
              </p>

              <h3 className="text-3xl font-bold text-green-700 mt-3">
                {overallAverage}/10
              </h3>
            </div>

            <div className="bg-orange-50 rounded-xl p-5">
              <p className="text-sm text-gray-600">
                Highest Session Score
              </p>

              <h3 className="text-3xl font-bold text-orange-700 mt-3">
                {Math.max(...allSessionScores)}/10
              </h3>
            </div>

          </div>
        </div>
      )}

      {/* Current Interview Progress */}
      {questions.length > 0 && (
        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-5">

          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              Your Interview Progress
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Track your performance in this interview session.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            <div className="bg-indigo-50 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Questions Completed
                </p>

                <Target className="text-indigo-600" size={22} />
              </div>

              <h3 className="text-3xl font-bold text-indigo-700 mt-3">
                {completedQuestions}/{questions.length}
              </h3>
            </div>

            <div className="bg-green-50 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Average Score
                </p>

                <TrendingUp className="text-green-600" size={22} />
              </div>

              <h3 className="text-3xl font-bold text-green-700 mt-3">
                {averageScore}/10
              </h3>
            </div>

            <div className="bg-orange-50 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Best Score
                </p>

                <Trophy className="text-orange-600" size={22} />
              </div>

              <h3 className="text-3xl font-bold text-orange-700 mt-3">
                {bestScore}/10
              </h3>
            </div>

          </div>

          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Overall Progress
              </span>

              <span className="text-sm font-semibold text-indigo-600">
                {progressPercentage}%
              </span>
            </div>

            <div className="w-full bg-gray-100 rounded-full h-3">
              <div
                className="bg-indigo-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {completedQuestions === questions.length && (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl flex items-center gap-2">
              <CheckCircle size={20} />
              Congratulations! Your interview session has been saved to history.
            </div>
          )}

        </div>
      )}

      {/* Interview Configuration */}
      <div className="bg-white rounded-2xl shadow-sm border p-6 space-y-5">

        <h2 className="text-xl font-semibold text-gray-800">
          Configure Your Interview
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Job Role */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Job Role
            </label>

            <input
              type="text"
              list="jobRoles"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Enter your job role"
              className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <datalist id="jobRoles">
              <option value="Java Developer" />
              <option value="Python Developer" />
              <option value="JavaScript Developer" />
              <option value="MERN Stack Developer" />
              <option value="Frontend Developer" />
              <option value="Backend Developer" />
              <option value="Full Stack Developer" />
              <option value="Android Developer" />
              <option value="iOS Developer" />
              <option value="Software Engineer" />
              <option value="AI Engineer" />
              <option value="Machine Learning Engineer" />
              <option value="Data Scientist" />
              <option value="Data Analyst" />
              <option value="DevOps Engineer" />
              <option value="Cloud Engineer" />
              <option value="Cybersecurity Analyst" />
              <option value="UI/UX Designer" />
              <option value="Product Manager" />
              <option value="QA Engineer" />
              <option value="Embedded Systems Engineer" />
              <option value="Blockchain Developer" />
            </datalist>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Interview Category
            </label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option>Technical</option>
              <option>HR</option>
              <option>DSA</option>
              <option>Behavioral</option>
            </select>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Difficulty
            </label>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>

        </div>

        <button
          onClick={generateQuestions}
          disabled={loading}
          className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={19} />
          ) : (
            <Sparkles size={19} />
          )}

          {loading ? "Generating..." : "Generate Questions"}
        </button>

        {error && (
          <p className="text-red-500 text-sm">{error}</p>
        )}

      </div>

      {/* Generated Questions */}
      {questions.length > 0 && (
        <div className="space-y-5">

          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              Your Interview Questions
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              {role} · {category} · {difficulty}
            </p>
          </div>

          {questions.map((item, index) => {
            const evaluation = evaluations[index];

            return (
              <div
                key={index}
                className="bg-white rounded-2xl border shadow-sm p-6 space-y-5"
              >

                <div className="flex items-start gap-3">
                  <div className="bg-indigo-50 p-2 rounded-lg">
                    <MessageSquare
                      className="text-indigo-600"
                      size={20}
                    />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">
                      Question {index + 1}
                    </p>

                    <p className="text-gray-700 mt-2">
                      {item.question}
                    </p>

                    <div className="flex gap-2 mt-3">
                      <span className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
                        {item.topic}
                      </span>

                      <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
                        {item.difficulty}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Answer Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Answer
                  </label>

                  <textarea
                    rows={4}
                    value={answers[index] || ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [index]: e.target.value,
                      }))
                    }
                    placeholder="Write your answer here..."
                    className="w-full border rounded-xl p-4 outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                  />
                </div>

                {/* Evaluate Button */}
                <button
                  onClick={() => evaluateAnswer(item.question, index)}
                  disabled={evaluatingIndex !== null}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-60"
                >
                  {evaluatingIndex === index ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <Send size={18} />
                  )}

                  {evaluatingIndex === index
                    ? "Evaluating..."
                    : evaluation
                      ? "Evaluate Again"
                      : "Submit Answer"}
                </button>

                {evaluationErrors[index] && (
                  <p className="text-red-500 text-sm">
                    {evaluationErrors[index]}
                  </p>
                )}

                {/* AI Evaluation */}
                {evaluation && (
                  <div className="border-t pt-5 space-y-5">

                    <div className="flex items-center gap-3">
                      <div className="bg-green-50 p-3 rounded-xl">
                        <Award className="text-green-600" size={25} />
                      </div>

                      <div>
                        <p className="text-sm text-gray-500">
                          Your AI Evaluation Score
                        </p>

                        <p className="text-3xl font-bold text-indigo-600">
                          {evaluation.score}/10
                        </p>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-800 mb-2">
                        Overall Feedback
                      </h3>

                      <p className="text-gray-600 text-sm leading-6">
                        {evaluation.feedback}
                      </p>
                    </div>

                    {/* Strengths */}
                    <div>
                      <h3 className="flex items-center gap-2 font-semibold text-green-700 mb-3">
                        <CheckCircle size={19} />
                        Your Strengths
                      </h3>

                      <ul className="space-y-2">
                        {(evaluation.strengths || []).map((strength, i) => (
                          <li
                            key={i}
                            className="text-sm text-gray-600 flex gap-2"
                          >
                            <span className="text-green-500">✓</span>
                            {strength}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Improvements */}
                    <div>
                      <h3 className="flex items-center gap-2 font-semibold text-orange-600 mb-3">
                        <Lightbulb size={19} />
                        Areas to Improve
                      </h3>

                      <ul className="space-y-2">
                        {(evaluation.improvements || []).map((point, i) => (
                          <li
                            key={i}
                            className="text-sm text-gray-600 flex gap-2"
                          >
                            <span className="text-orange-500">•</span>
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Ideal Answer */}
                    <div className="bg-indigo-50 rounded-xl p-5">
                      <h3 className="font-semibold text-indigo-800 mb-2">
                        Suggested Ideal Answer
                      </h3>

                      <p className="text-sm text-gray-700 leading-6 whitespace-pre-line">
                        {evaluation.idealAnswer}
                      </p>
                    </div>

                  </div>
                )}

              </div>
            );
          })}

        </div>
      )}

      {/* Interview History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">

            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b p-5 flex items-center justify-between z-10">

              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Interview History
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Review your previous interview sessions.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowHistory(false);
                  setSelectedSession(null);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={22} />
              </button>

            </div>

            <div className="p-5">

              {/* Selected Session Details */}
              {selectedSession ? (
                <div className="space-y-5">

                  <button
                    onClick={() => setSelectedSession(null)}
                    className="text-indigo-600 font-medium text-sm hover:underline"
                  >
                    ← Back to History
                  </button>

                  <div className="bg-indigo-50 rounded-xl p-5">
                    <h3 className="text-xl font-bold text-indigo-900">
                      {selectedSession.role}
                    </h3>

                    <p className="text-sm text-indigo-700 mt-1">
                      {selectedSession.category} · {selectedSession.difficulty}
                    </p>

                    <p className="text-sm text-indigo-700 mt-2">
                      Completed on {formatDate(selectedSession.completedAt)}
                    </p>

                    <div className="flex flex-wrap gap-6 mt-4">

                      <div>
                        <p className="text-sm text-indigo-700">
                          Average Score
                        </p>

                        <p className="text-2xl font-bold text-indigo-900">
                          {selectedSession.averageScore}/10
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-indigo-700">
                          Best Score
                        </p>

                        <p className="text-2xl font-bold text-indigo-900">
                          {selectedSession.bestScore}/10
                        </p>
                      </div>

                    </div>
                  </div>

                  {/* Previous Questions */}
                  {selectedSession.questions.map((item, index) => {
                    const evaluation =
                      selectedSession.evaluations[index];

                    return (
                      <div
                        key={index}
                        className="border rounded-xl p-5 space-y-4"
                      >

                        <div>
                          <p className="font-semibold text-gray-800">
                            Question {index + 1}
                          </p>

                          <p className="text-gray-700 mt-2">
                            {item.question}
                          </p>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <p className="text-sm font-semibold text-gray-700 mb-2">
                            Your Answer
                          </p>

                          <p className="text-sm text-gray-600 whitespace-pre-line">
                            {selectedSession.answers[index] ||
                              "No answer available."}
                          </p>
                        </div>

                        {evaluation && (
                          <div className="space-y-3">

                            <p className="font-semibold text-indigo-600">
                              AI Score: {evaluation.score}/10
                            </p>

                            <div>
                              <p className="font-medium text-gray-800 text-sm">
                                Feedback
                              </p>

                              <p className="text-sm text-gray-600 mt-1">
                                {evaluation.feedback}
                              </p>
                            </div>

                            <div>
                              <p className="font-medium text-green-700 text-sm">
                                Strengths
                              </p>

                              <ul className="text-sm text-gray-600 mt-1 space-y-1">
                                {(evaluation.strengths || []).map(
                                  (strength, i) => (
                                    <li key={i}>✓ {strength}</li>
                                  )
                                )}
                              </ul>
                            </div>

                            <div>
                              <p className="font-medium text-orange-600 text-sm">
                                Areas to Improve
                              </p>

                              <ul className="text-sm text-gray-600 mt-1 space-y-1">
                                {(evaluation.improvements || []).map(
                                  (point, i) => (
                                    <li key={i}>• {point}</li>
                                  )
                                )}
                              </ul>
                            </div>

                            <div className="bg-indigo-50 rounded-lg p-4">
                              <p className="font-semibold text-indigo-800 text-sm mb-2">
                                Suggested Ideal Answer
                              </p>

                              <p className="text-sm text-gray-700 whitespace-pre-line">
                                {evaluation.idealAnswer}
                              </p>
                            </div>

                          </div>
                        )}

                      </div>
                    );
                  })}

                </div>
              ) : (

                /* History List */
                history.length === 0 ? (

                  <div className="text-center py-12">

                    <History
                      size={48}
                      className="mx-auto text-gray-300"
                    />

                    <h3 className="text-lg font-semibold text-gray-800 mt-4">
                      No Interview History Yet
                    </h3>

                    <p className="text-sm text-gray-500 mt-2">
                      Complete all questions in an interview session to save it here.
                    </p>

                  </div>

                ) : (

                  <div className="space-y-4">

                    {history.map((session) => (

                      <div
                        key={session.id}
                        className="border rounded-xl p-5 hover:border-indigo-300 transition"
                      >

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                          <div className="flex-1">

                            <h3 className="font-semibold text-gray-900 text-lg">
                              {session.role}
                            </h3>

                            <p className="text-sm text-gray-500 mt-1">
                              {session.category} · {session.difficulty}
                            </p>

                            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">

                              <span className="flex items-center gap-1">
                                <Calendar size={15} />
                                {formatDate(session.completedAt)}
                              </span>

                              <span className="flex items-center gap-1">
                                <MessageSquare size={15} />
                                {session.questions.length} Questions
                              </span>

                            </div>

                          </div>

                          <div className="flex items-center gap-5">

                            <div>
                              <p className="text-xs text-gray-500">
                                Average Score
                              </p>

                              <p className="text-2xl font-bold text-green-600">
                                {session.averageScore}/10
                              </p>
                            </div>

                            <button
                              onClick={() => setSelectedSession(session)}
                              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
                            >
                              Review
                            </button>

                            <button
                              onClick={() => deleteSession(session.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                              title="Delete session"
                            >
                              <Trash2 size={19} />
                            </button>

                          </div>

                        </div>

                      </div>

                    ))}

                  </div>

                )
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default InterviewPrep;