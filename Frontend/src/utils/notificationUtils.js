const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));

    return user?._id || user?.id || user?.userId || null;
  } catch (error) {
    console.error("Unable to identify current user:", error);
    return null;
  }
};

// Get user-specific notification storage key
export const getNotificationStorageKey = () => {
  const userId = getCurrentUserId();

  return userId ? `careerPilot:${userId}:notifications` : null;
};

// Get user-specific notification preferences key
export const getNotificationPreferencesKey = () => {
  const userId = getCurrentUserId();

  return userId ? `careerPilot:${userId}:notificationPreferences` : null;
};

// Get current user's notifications
export const getNotifications = () => {
  const key = getNotificationStorageKey();

  if (!key) return [];

  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch (error) {
    console.error("Unable to load notifications:", error);
    return [];
  }
};

// Get current user's notification preferences
export const getNotificationPreferences = () => {
  const key = getNotificationPreferencesKey();

  const defaultPreferences = {
    jobAlerts: true,
    applicationUpdates: true,
    interviewReminders: true,
  };

  if (!key) return defaultPreferences;

  try {
    return (
      JSON.parse(localStorage.getItem(key)) ||
      defaultPreferences
    );
  } catch (error) {
    console.error("Unable to load notification preferences:", error);
    return defaultPreferences;
  }
};

// Add notification for the currently logged-in user
export const addNotification = ({ title, message, type }) => {
  const userId = getCurrentUserId();

  if (!userId) {
    console.warn("Notification not added: No logged-in user found.");
    return;
  }

  const preferences = getNotificationPreferences();

  if (type === "job" && !preferences.jobAlerts) return;
  if (type === "application" && !preferences.applicationUpdates) return;
  if (type === "interview" && !preferences.interviewReminders) return;

  const key = getNotificationStorageKey();

  const notifications = getNotifications();

  notifications.unshift({
    id: crypto.randomUUID(),
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  });

  localStorage.setItem(key, JSON.stringify(notifications));

  window.dispatchEvent(new Event("notificationsUpdated"));
};