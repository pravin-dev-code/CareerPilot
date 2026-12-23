import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { addNotification } from "../utils/notificationUtils";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get current user ID
const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));
    return user?._id || user?.id || user?.userId || null;
  } catch {
    return null;
  }
};

// Get per-user storage key
const getApplicationsStorageKey = () => {
  const userId = getCurrentUserId();

  return userId ? `careerPilot:${userId}:applications` : null;
};

// Get saved applications from localStorage
const getStoredApplications = () => {
  const storageKey = getApplicationsStorageKey();

  if (!storageKey) return [];

  try {
    return JSON.parse(localStorage.getItem(storageKey)) || [];
  } catch {
    return [];
  }
};

// Convert MongoDB records into frontend-compatible records
const formatApplications = (applications) => {
  return applications.map((job) => ({
    ...job,
    id: String(job.jobId),
    jobId: String(job.jobId),
  }));
};

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingJobId, setUpdatingJobId] = useState(null);
  const [removingJobId, setRemovingJobId] = useState(null);

  // Save MongoDB data into the current user's localStorage mirror
  const updateLocalStorage = (jobs) => {
    const storageKey = getApplicationsStorageKey();

    if (!storageKey) return;

    localStorage.setItem(storageKey, JSON.stringify(jobs));
  };

  // Fetch applications from MongoDB
  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("careerPilotToken");

      if (!token) {
        setApplications([]);
        setError("Please log in to view your applications.");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/applications?t=${Date.now()}`,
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
        throw new Error(data.message || "Failed to fetch applications.");
      }

      const jobs = formatApplications(data.applications || []);

      setApplications(jobs);
      updateLocalStorage(jobs);
    } catch (err) {
      console.error("Fetch Applications Error:", err);
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch and synchronization
  useEffect(() => {
    fetchApplications();

    const handleUpdate = () => {
      fetchApplications();
    };

    window.addEventListener("applicationsUpdated", handleUpdate);

    return () => {
      window.removeEventListener("applicationsUpdated", handleUpdate);
    };
  }, [fetchApplications]);

  // Update application status in MongoDB
  const updateStatus = async (jobId, newStatus) => {
    const oldJob = applications.find(
      (job) => String(job.jobId) === String(jobId)
    );

    if (!oldJob || oldJob.applicationStatus === newStatus) return;

    try {
      setUpdatingJobId(jobId);
      setError("");

      const token = localStorage.getItem("careerPilotToken");

      if (!token) {
        throw new Error("Please log in to update applications.");
      }

      const response = await fetch(
        `${API_URL}/api/applications/${encodeURIComponent(jobId)}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            applicationStatus: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update application.");
      }

      const updatedJob = {
        ...oldJob,
        ...data.application,
        id: String(data.application.jobId),
        jobId: String(data.application.jobId),
      };

      const updatedApplications = applications.map((job) =>
        String(job.jobId) === String(jobId) ? updatedJob : job
      );

      setApplications(updatedApplications);
      updateLocalStorage(updatedApplications);

      // Notify Dashboard and other components
      window.dispatchEvent(new Event("applicationsUpdated"));

      // Create notification after successful update
      if (newStatus === "Interview") {
        addNotification({
          title: "Interview Update",
          message: `Your application for ${oldJob.title} at ${oldJob.company} moved to Interview.`,
          type: "interview",
        });
      } else {
        addNotification({
          title: "Application Update",
          message: `${oldJob.title} at ${oldJob.company} status changed to ${newStatus}.`,
          type: "application",
        });
      }
    } catch (err) {
      console.error("Update Application Error:", err);
      setError(err.message || "Unable to update application.");
    } finally {
      setUpdatingJobId(null);
    }
  };

  // Remove application from MongoDB
  const removeApplication = async (jobId) => {
    try {
      setRemovingJobId(jobId);
      setError("");

      const token = localStorage.getItem("careerPilotToken");

      if (!token) {
        throw new Error("Please log in to remove applications.");
      }

      const response = await fetch(
        `${API_URL}/api/applications/${encodeURIComponent(jobId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to remove application.");
      }

      const updatedApplications = applications.filter(
        (job) => String(job.jobId) !== String(jobId)
      );

      setApplications(updatedApplications);
      updateLocalStorage(updatedApplications);

      window.dispatchEvent(new Event("applicationsUpdated"));
    } catch (err) {
      console.error("Remove Application Error:", err);
      setError(err.message || "Unable to remove application.");
    } finally {
      setRemovingJobId(null);
    }
  };

  // Format application date
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Status colors
  const statusColors = {
    Applied: "bg-blue-100 text-blue-700",
    Interview: "bg-purple-100 text-purple-700",
    Selected: "bg-green-100 text-green-700",
    Rejected: "bg-red-100 text-red-700",
  };

  // Application statistics
  const statusCounts = {
    Applied: applications.filter(
      (job) => job.applicationStatus === "Applied"
    ).length,

    Interview: applications.filter(
      (job) => job.applicationStatus === "Interview"
    ).length,

    Selected: applications.filter(
      (job) => job.applicationStatus === "Selected"
    ).length,

    Rejected: applications.filter(
      (job) => job.applicationStatus === "Rejected"
    ).length,
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Application Tracker
        </h1>

        <p className="text-gray-500 mt-2">
          Manage and track the status of your job applications.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}

          <button
            onClick={fetchApplications}
            className="ml-3 font-semibold underline"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(statusCounts).map(([status, count]) => (
          <div
            key={status}
            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{status}</p>

            <h2 className="text-3xl font-bold text-gray-900 mt-2">
              {count}
            </h2>
          </div>
        ))}
      </div>

      {/* Applications List */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">

        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-gray-900">
            My Applications
          </h2>

          <span className="text-sm text-gray-500">
            {applications.length} total
          </span>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">
              Loading your applications...
            </p>
          </div>
        ) : applications.length === 0 ? (
          /* Empty State */
          <div className="text-center py-12">
            <BriefcaseBusiness className="w-12 h-12 text-gray-300 mx-auto mb-3" />

            <h3 className="text-lg font-semibold text-gray-800">
              No applications yet
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Find a job and click Mark as Applied to track it here.
            </p>
          </div>
        ) : (
          /* Application Cards */
          <div className="space-y-4">
            {applications.map((job) => (
              <div
                key={job.jobId}
                className="border border-gray-200 rounded-xl p-5 hover:shadow-sm transition"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

                  {/* Job Details */}
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900">
                      {job.title}
                    </h3>

                    <p className="text-blue-600 font-medium mt-1">
                      {job.company}
                    </p>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-500 mt-3">
                      <span>
                        📍 {job.location}
                      </span>

                      <span className="flex items-center gap-1">
                        <CalendarDays size={15} />
                        Applied: {formatDate(job.appliedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Status and Actions */}
                  <div className="flex flex-wrap items-center gap-3">

                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                        statusColors[job.applicationStatus] ||
                        "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {job.applicationStatus}
                    </span>

                    <select
                      value={job.applicationStatus || "Applied"}
                      disabled={updatingJobId === job.jobId}
                      onChange={(e) =>
                        updateStatus(job.jobId, e.target.value)
                      }
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                      <option value="Applied">Applied</option>
                      <option value="Interview">Interview</option>
                      <option value="Selected">Selected</option>
                      <option value="Rejected">Rejected</option>
                    </select>

                    {job.applicationUrl && (
                      <a
                        href={job.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="View Job"
                      >
                        <ExternalLink size={18} />
                      </a>
                    )}

                    <button
                      onClick={() => removeApplication(job.jobId)}
                      disabled={removingJobId === job.jobId}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-50"
                      title="Remove Application"
                    >
                      {removingJobId === job.jobId ? (
                        <span className="text-xs">...</span>
                      ) : (
                        <Trash2 size={18} />
                      )}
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

export default Applications;