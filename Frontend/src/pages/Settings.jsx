import { useState, useEffect } from "react";
import {
  User,
  Bell,
  Shield,
  Globe,
  Palette,
  Save,
  CheckCircle,
  Moon,
  Sun,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Database,
  KeyRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import i18n from "../i18n";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const PasswordInput = ({
  label,
  name,
  placeholder,
  value,
  onChange,
  visible,
  onToggleVisibility,
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-gray-700">
      {label}
    </label>

    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 pr-12 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />

      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onToggleVisibility(name)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-indigo-600"
      >
        {visible ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  </div>
);

const SettingsPage = () => {
  const navigate = useNavigate();

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("careerPilotUser")) || null;
    } catch {
      return null;
    }
  });

  const userId =
    currentUser?._id || currentUser?.id || currentUser?.userId || null;

  // Generate a separate storage key for every user.
  const userStorageKey = (key) =>
    userId ? `careerPilot:${userId}:${key}` : null;

  const readUserSetting = (key, fallback) => {
    const storageKey = userStorageKey(key);

    if (!storageKey) return fallback;

    try {
      const savedValue = localStorage.getItem(storageKey);

      return savedValue === null ? fallback : JSON.parse(savedValue);
    } catch {
      return fallback;
    }
  };

  const [language, setLanguage] = useState(() =>
    readUserSetting("language", "English")
  );

  const [appearance, setAppearance] = useState(() =>
    readUserSetting("appearance", "Light")
  );

  const [notifications, setNotifications] = useState(() =>
    readUserSetting("notificationPreferences", {
      jobAlerts: true,
      applicationUpdates: true,
      interviewReminders: true,
    })
  );

  const [success, setSuccess] = useState("");

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // APPLY APPEARANCE IMMEDIATELY
  useEffect(() => {
    document.documentElement.classList.toggle("dark", appearance === "Dark");

    const storageKey = userStorageKey("appearance");

    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(appearance));
    }

    window.dispatchEvent(new Event("appearanceChanged"));
  }, [appearance]);

  // APPLY THE CURRENT USER'S LANGUAGE
  useEffect(() => {
    const languageCodes = {
      English: "en",
      Hindi: "hi",
      Marathi: "mr",
    };

    i18n.changeLanguage(languageCodes[language] || "en");
  }, [language]);

  // SAVE SETTINGS
  const handleSave = () => {
    const languageKey = userStorageKey("language");
    const notificationsKey = userStorageKey("notificationPreferences");

    if (!userId) {
      setSuccess("Please login again to save your settings.");
      return;
    }

    if (languageKey) {
      localStorage.setItem(languageKey, JSON.stringify(language));
    }

    if (notificationsKey) {
      localStorage.setItem(
        notificationsKey,
        JSON.stringify(notifications)
      );
    }

    setSuccess("Your settings have been saved successfully!");

    setTimeout(() => setSuccess(""), 3000);
  };

  // TOGGLE NOTIFICATIONS
  const toggleNotification = (key) => {
    setNotifications((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  // HANDLE PASSWORD INPUT
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setPasswordError("");
    setPasswordMessage("");
  };

  // SHOW / HIDE PASSWORD
  const togglePasswordVisibility = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from current password."
      );
      return;
    }

    const token = localStorage.getItem("careerPilotToken");

    if (!token) {
      setPasswordError("Your session has expired. Please login again.");
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await fetch(`${API_URL}/api/auth/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to change password.");
      }

      setPasswordMessage(data.message || "Password changed successfully!");

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setShowPasswords({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setPasswordLoading(false);
    }
  };

  const settingCard =
    "rounded-2xl border border-gray-200 bg-white p-6 shadow-sm";

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="mt-2 text-gray-500">
          Manage your CareerPilot account and preferences.
        </p>
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={20} />
          {success}
        </div>
      )}

      {/* ACCOUNT SETTINGS */}
      <div className={settingCard}>
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <User size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Account Settings</h2>
            <p className="text-sm text-gray-500">
              Manage your personal account information.
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate("/profile")}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Manage Profile →
        </button>
      </div>

      {/* CHANGE PASSWORD */}
      <div id="change-password-section" className={settingCard}>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-red-50 p-3 text-red-600">
            <Lock size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Change Password</h2>
            <p className="text-sm text-gray-500">
              Update your account password securely.
            </p>
          </div>
        </div>

        {passwordMessage && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle size={18} />
            {passwordMessage}
          </div>
        )}

        {passwordError && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <PasswordInput
            label="Current Password"
            name="currentPassword"
            placeholder="Enter your current password"
            value={passwordData.currentPassword}
            onChange={handlePasswordChange}
            visible={showPasswords.currentPassword}
            onToggleVisibility={togglePasswordVisibility}
          />

          <PasswordInput
            label="New Password"
            name="newPassword"
            placeholder="Enter your new password"
            value={passwordData.newPassword}
            onChange={handlePasswordChange}
            visible={showPasswords.newPassword}
            onToggleVisibility={togglePasswordVisibility}
          />

          <PasswordInput
            label="Confirm New Password"
            name="confirmPassword"
            placeholder="Confirm your new password"
            value={passwordData.confirmPassword}
            onChange={handlePasswordChange}
            visible={showPasswords.confirmPassword}
            onToggleVisibility={togglePasswordVisibility}
          />

          <p className="text-xs text-gray-400">
            Your new password must contain at least 8 characters.
          </p>

          <button
            type="submit"
            disabled={passwordLoading}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {passwordLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Updating Password...
              </>
            ) : (
              <>
                <Lock size={18} />
                Change Password
              </>
            )}
          </button>
        </form>
      </div>

      {/* NOTIFICATIONS */}
      <div className={settingCard}>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Bell size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Notifications</h2>
            <p className="text-sm text-gray-500">
              Manage your notification preferences.
            </p>
          </div>
        </div>

        {[
          {
            key: "jobAlerts",
            title: "Job Alerts",
            description: "Receive notifications when you save a job.",
          },
          {
            key: "applicationUpdates",
            title: "Application Updates",
            description: "Stay informed when your application status changes.",
          },
          {
            key: "interviewReminders",
            title: "Interview Updates",
            description:
              "Receive notifications when an application moves to Interview.",
          },
        ].map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-4 border-t border-gray-100 py-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                {item.description}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={notifications[item.key]}
              onClick={() => toggleNotification(item.key)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                notifications[item.key] ? "bg-indigo-600" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                  notifications[item.key] ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {/* LANGUAGE */}
      <div className={settingCard}>
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-green-50 p-3 text-green-600">
            <Globe size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Language</h2>
            <p className="text-sm text-gray-500">
              Choose your preferred language.
            </p>
          </div>
        </div>

        <select
          value={language}
          onChange={(e) => {
            const selectedLanguage = e.target.value;

            setLanguage(selectedLanguage);

            const languageCodes = {
              English: "en",
              Hindi: "hi",
              Marathi: "mr",
            };

            i18n.changeLanguage(languageCodes[selectedLanguage]);

            const languageKey = userStorageKey("language");

            if (languageKey) {
              localStorage.setItem(
                languageKey,
                JSON.stringify(selectedLanguage)
              );
            }
          }}
          className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none"
        >
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Marathi">Marathi</option>
        </select>

        <p className="mt-2 text-xs text-gray-400">
          Your language preference is saved. Application translation is not
          enabled yet.
        </p>
      </div>

      {/* APPEARANCE */}
      <div className={settingCard}>
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
            <Palette size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Appearance</h2>
            <p className="text-sm text-gray-500">
              Choose your preferred appearance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setAppearance("Light")}
            className={`flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold ${
              appearance === "Light"
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-gray-200 text-gray-600"
            }`}
          >
            <Sun size={18} />
            Light
          </button>

          <button
            type="button"
            onClick={() => setAppearance("Dark")}
            className={`flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold ${
              appearance === "Dark"
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-gray-200 text-gray-600"
            }`}
          >
            <Moon size={18} />
            Dark
          </button>
        </div>

        <p className="mt-2 text-xs text-gray-400">
          Appearance changes immediately and is saved automatically.
        </p>
      </div>

      {/* PRIVACY AND SECURITY */}
      <div className={settingCard}>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
            <Shield size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Privacy & Security</h2>
            <p className="text-sm text-gray-500">
              Review your account security and data privacy.
            </p>
          </div>
        </div>

        {/* ACCOUNT AUTHENTICATION */}
        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={21} className="text-green-600" />
            <h3 className="font-semibold text-green-800">
              Account Authentication
            </h3>
          </div>

          <p className="mt-2 text-sm leading-6 text-green-700">
            CareerPilot uses JWT authentication to verify your identity and
            protect authenticated API requests.
          </p>
        </div>

        {/* REGISTERED EMAIL */}
        <div className="mb-4 rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <User size={20} className="shrink-0 text-indigo-600" />

            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                Registered Email
              </h3>

              <p className="mt-1 break-all text-sm text-gray-500">
                {currentUser?.email || "Email information unavailable"}
              </p>
            </div>
          </div>
        </div>

        {/* PASSWORD PROTECTION */}
        <div className="mb-4 rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <KeyRound size={20} className="shrink-0 text-indigo-600" />

            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                Password Protection
              </h3>

              <p className="mt-1 text-sm leading-6 text-gray-500">
                Your account password is hashed before being stored. You can
                change your password whenever required.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              document
                .getElementById("change-password-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Manage Password →
          </button>
        </div>

        {/* DATA PRIVACY */}
        <div className="mb-4 rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <Database size={20} className="shrink-0 text-indigo-600" />

            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                Data Privacy
              </h3>

              <p className="mt-1 text-sm leading-6 text-gray-500">
                Your account profile and saved job information are associated
                with your account. Resume analysis processes information
                extracted from your uploaded resume to provide career-related
                insights.
              </p>
            </div>
          </div>
        </div>

        {/* ACCOUNT SAFETY */}
        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-xs leading-5 text-gray-500">
            Keep your password and authentication token private. Always log
            out when using a shared computer. Never share your account
            credentials with anyone.
          </p>
        </div>
      </div>

      {/* SAVE SETTINGS */}
      <div className="flex justify-end pb-5">
        <button
          type="button"
          onClick={handleSave}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Save size={18} />
          Save Settings
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;