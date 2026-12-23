import { useCallback, useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));

    return user?._id || user?.id || user?.userId || null;
  } catch {
    return null;
  }
};

const SavedJobs = () => {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingJobId, setRemovingJobId] = useState(null);

  // Store saved jobs under the current user's ID.
  const updateLocalStorage = (jobs) => {
    const userId = getCurrentUserId();

    if (!userId) return;

    const storageKey = `careerPilot:${userId}:savedJobs`;

    const formattedJobs = jobs.map((job) => ({
      ...job,
      id: String(job.jobId),
    }));

    localStorage.setItem(storageKey, JSON.stringify(formattedJobs));
  };

  // Fetch saved jobs belonging to the logged-in user.
  const fetchSavedJobs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("careerPilotToken");

      if (!token) {
        setSavedJobs([]);
        setError("Please log in to view your saved jobs.");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/saved-jobs?t=${Date.now()}`,
        {
          method: "GET",
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch saved jobs.");
      }

      const jobs = data.savedJobs || [];

      setSavedJobs(jobs);

      // Update only this user's localStorage.
      updateLocalStorage(jobs);
    } catch (err) {
      console.error("Fetch saved jobs error:", err);
      setError(err.message || "Unable to load saved jobs.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load jobs and listen for saved-job updates.
  useEffect(() => {
    fetchSavedJobs();

    window.addEventListener("savedJobsUpdated", fetchSavedJobs);

    return () => {
      window.removeEventListener("savedJobsUpdated", fetchSavedJobs);
    };
  }, [fetchSavedJobs]);

  // Remove a saved job from MongoDB.
  const removeJob = async (jobId) => {
    try {
      setRemovingJobId(jobId);
      setError("");

      const token = localStorage.getItem("careerPilotToken");

      if (!token) {
        throw new Error("Please log in to remove saved jobs.");
      }

      const response = await fetch(
        `${API_URL}/api/saved-jobs/${encodeURIComponent(jobId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to remove job.");
      }

      // Remove the job from the current screen.
      const updatedJobs = savedJobs.filter(
        (job) => String(job.jobId) !== String(jobId)
      );

      setSavedJobs(updatedJobs);

      // Update the current user's localStorage.
      updateLocalStorage(updatedJobs);

      // Update Navbar and Dashboard counts.
      window.dispatchEvent(new Event("savedJobsUpdated"));
    } catch (err) {
      console.error("Remove saved job error:", err);
      setError(err.message || "Unable to remove saved job.");
    } finally {
      setRemovingJobId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">

        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Saved Jobs
          </h1>

          <p className="mt-2 text-gray-500">
            Your bookmarked career opportunities.
          </p>
        </div>

        {/* SAVED JOB COUNT */}
        <p className="mb-5 text-sm text-gray-600">
          {savedJobs.length} saved opportunities
        </p>

        {/* LOADING */}
        {loading ? (
          <div className="rounded-xl bg-white p-12 text-center">
            <p className="text-gray-600">
              Loading saved jobs...
            </p>
          </div>
        ) : error ? (
          /* ERROR */
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-red-600">
              {error}
            </p>

            <button
              onClick={fetchSavedJobs}
              className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white transition hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        ) : savedJobs.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-800">
              No saved jobs yet
            </h2>

            <p className="mt-2 text-gray-500">
              Explore job opportunities and save the ones you like.
            </p>
          </div>
        ) : (
          /* SAVED JOB LIST */
          <div className="space-y-5">
            {savedJobs.map((job) => (
              <div
                key={job._id}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-5 md:flex-row">

                  {/* JOB DETAILS */}
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {job.title}
                    </h2>

                    <p className="mt-1 font-medium text-blue-600">
                      {job.company}
                    </p>

                    <p className="mt-3 text-sm text-gray-500">
                      📍 {job.location}
                    </p>

                    {job.postedDate && (
                      <p className="mt-2 text-sm text-gray-500">
                        Posted:{" "}
                        {new Date(job.postedDate).toLocaleDateString(
                          "en-IN"
                        )}
                      </p>
                    )}
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="flex flex-wrap items-start gap-3">

                    {job.applicationUrl && (
                      <a
                        href={job.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        Apply Now →
                      </a>
                    )}

                    <button
                      onClick={() => removeJob(job.jobId)}
                      disabled={removingJobId === job.jobId}
                      className="rounded-lg border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {removingJobId === job.jobId
                        ? "Removing..."
                        : "Remove"}
                    </button>

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default SavedJobs;