import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Loader2,
  Edit,
  Save,
  X,
  CheckCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("careerPilotToken");

        const response = await fetch(`${API_URL}/api/auth/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load profile.");
        }

        setUser(data.user);
        setName(data.user.name || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("careerPilotToken");

      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim() }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      setUser(data.user);
      setName(data.user.name);
      setEditing(false);
      setSuccess("Your profile has been updated successfully!");

      // Update locally stored user information
      localStorage.setItem(
        "careerPilotUser",
        JSON.stringify(data.user)
      );

      window.dispatchEvent(new Event("profileUpdated"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(user?.name || "");
    setEditing(false);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="animate-spin text-indigo-600" size={30} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-xl bg-red-50 p-5 text-red-600">
        {error || "Unable to load profile."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            My Profile
          </h1>
          <p className="mt-2 text-gray-500">
            Manage your CareerPilot account information.
          </p>
        </div>

        {!editing && (
          <button
            onClick={() => {
              setEditing(true);
              setError("");
              setSuccess("");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
          >
            <Edit size={17} />
            Edit Profile
          </button>
        )}
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={19} />
          {success}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <User size={32} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-800">
              {user.name}
            </h2>
            <p className="text-sm text-gray-500">
              CareerPilot Member
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-600">
              Full Name
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <User size={19} className="text-gray-400" />

              {editing ? (
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-transparent text-gray-800 outline-none"
                  placeholder="Enter your full name"
                  required
                  maxLength={100}
                />
              ) : (
                <span className="text-gray-800">{user.name}</span>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-600">
              Email Address
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <Mail size={19} className="text-gray-400" />
              <span className="text-gray-800">{user.email}</span>
            </div>

            <p className="mt-1 text-xs text-gray-400">
              Email address cannot be changed here.
            </p>
          </div>

          {editing && (
            <div className="flex flex-wrap gap-3 pt-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 font-semibold text-gray-600 hover:bg-gray-50"
              >
                <X size={17} />
                Cancel
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default Profile;