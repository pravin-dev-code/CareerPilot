import { useEffect, useState } from "react";
import {
  Bell,
  Search,
  UserRound,
  Bookmark,
  CheckCheck,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getNotifications,
  getNotificationStorageKey,
} from "../utils/notificationUtils";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const Navbar = () => {
  const { t } = useTranslation();

  const [savedCount, setSavedCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("careerPilotUser")) || null;
    } catch {
      return null;
    }
  });

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  // Fetch saved jobs belonging to the logged-in user.
  useEffect(() => {
    let isMounted = true;

    const updateSavedCount = async () => {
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
          throw new Error(data.message || "Unable to load saved jobs.");
        }

        const savedJobs = data.savedJobs || [];

        if (isMounted) {
          setSavedCount(savedJobs.length);

          const currentUser = JSON.parse(
            localStorage.getItem("careerPilotUser")
          );

          const userId =
            currentUser?._id ||
            currentUser?.id ||
            currentUser?.userId;

          if (userId) {
            localStorage.setItem(
              `careerPilot:${userId}:savedJobs`,
              JSON.stringify(
                savedJobs.map((job) => ({
                  ...job,
                  id: String(job.jobId),
                }))
              )
            );
          }
        }
      } catch (err) {
        console.error("Navbar saved jobs error:", err);

        // Do not display another user's saved-job count.
        if (isMounted) setSavedCount(0);
      }
    };

    const updateNotifications = () => {
      setNotifications(getNotifications());
    };

    updateSavedCount();
    updateNotifications();

    window.addEventListener("savedJobsUpdated", updateSavedCount);
    window.addEventListener("notificationsUpdated", updateNotifications);
    window.addEventListener("storage", updateSavedCount);
    window.addEventListener("storage", updateNotifications);

    return () => {
      isMounted = false;

      window.removeEventListener("savedJobsUpdated", updateSavedCount);
      window.removeEventListener("notificationsUpdated", updateNotifications);
      window.removeEventListener("storage", updateSavedCount);
      window.removeEventListener("storage", updateNotifications);
    };
  }, []);

  // Save notifications for the current user.
  const saveNotifications = (updatedNotifications) => {
    const key = getNotificationStorageKey();

    if (!key) return;

    localStorage.setItem(key, JSON.stringify(updatedNotifications));

    setNotifications(updatedNotifications);

    window.dispatchEvent(new Event("notificationsUpdated"));
  };

  // Mark all notifications as read.
  const markAllAsRead = () => {
    const updatedNotifications = notifications.map((notification) => ({
      ...notification,
      read: true,
    }));

    saveNotifications(updatedNotifications);
  };

  // Mark one notification as read.
  const markAsRead = (id) => {
    const updatedNotifications = notifications.map((notification) =>
      notification.id === id
        ? { ...notification, read: true }
        : notification
    );

    saveNotifications(updatedNotifications);
  };

  // Clear notifications.
  const clearNotifications = () => {
    saveNotifications([]);
  };

  return (
    <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8">
      <div>
        <h2 className="text-lg font-semibold text-gray-800">
          {t("welcome")}
        </h2>

        <p className="text-sm text-gray-500">
          {t("subtitle")}
        </p>
      </div>

      <div className="flex items-center gap-4">
        {/* SEARCH */}
        <div className="hidden md:flex items-center bg-gray-100 rounded-xl px-4 py-2.5 gap-2">
          <Search size={18} className="text-gray-400" />

          <input
            type="text"
            placeholder={t("search")}
            className="bg-transparent outline-none text-sm w-40"
          />
        </div>

        {/* SAVED JOBS */}
        <Link
          to="/saved-jobs"
          className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
        >
          <Bookmark size={18} />

          <span>{t("savedJobs")}</span>

          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs text-white">
            {savedCount}
          </span>
        </Link>

        {/* NOTIFICATIONS */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative text-gray-500 hover:text-indigo-600 transition"
            title="Notifications"
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-10 z-50 w-80 sm:w-96 rounded-xl border border-gray-200 bg-white shadow-xl">
              {/* HEADER */}
              <div className="flex items-center justify-between border-b border-gray-200 p-4">
                <div>
                  <h3 className="font-semibold text-gray-800">
                    Notifications
                  </h3>

                  <p className="text-xs text-gray-500">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-gray-400 hover:text-gray-700"
                >
                  <X size={18} />
                </button>
              </div>

              {/* ACTIONS */}
              {notifications.length > 0 && (
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2">
                  <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    <CheckCheck size={14} />
                    Mark all as read
                  </button>

                  <button
                    onClick={clearNotifications}
                    className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={14} />
                    Clear all
                  </button>
                </div>
              )}

              {/* NOTIFICATION LIST */}
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center">
                    <Bell
                      size={30}
                      className="mx-auto mb-2 text-gray-300"
                    />

                    <p className="text-sm font-medium text-gray-600">
                      No notifications yet
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Your updates will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      onClick={() => markAsRead(notification.id)}
                      className={`w-full border-b border-gray-100 px-4 py-3 text-left transition hover:bg-gray-50 ${
                        !notification.read ? "bg-indigo-50/60" : "bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                            !notification.read
                              ? "bg-indigo-600"
                              : "bg-gray-300"
                          }`}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-800">
                            {notification.title}
                          </p>

                          <p className="mt-1 text-xs leading-5 text-gray-600">
                            {notification.message}
                          </p>

                          <p className="mt-2 text-[11px] text-gray-400">
                            {new Date(
                              notification.createdAt
                            ).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* USER */}
        <div className="flex items-center gap-2">
          <div className="bg-indigo-100 p-2 rounded-full">
            <UserRound size={20} className="text-indigo-600" />
          </div>

          <span className="text-sm font-medium text-gray-700 hidden md:block">
            {user?.name || t("myAccount")}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;