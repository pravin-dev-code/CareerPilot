import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Lock, ShieldCheck, ArrowLeft, CheckCircle } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");
  const email = searchParams.get("email");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleResetPassword = async (e) => {
    e.preventDefault();

    setError("");

    if (!token || !email) {
      setError("Invalid password reset link. Please request a new link.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            token,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed.");
      }

      setSuccess(true);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">

        <div className="flex justify-center mb-6">
          <div className="bg-blue-600/20 p-4 rounded-xl">
            <ShieldCheck className="text-blue-400" size={32} />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-white text-center">
          Reset Password
        </h1>

        <p className="text-slate-400 text-center mt-3 mb-8 text-sm">
          Create a new secure password for your CareerPilot account.
        </p>

        {success ? (
          <div className="text-center">

            <CheckCircle
              size={48}
              className="text-green-400 mx-auto mb-4"
            />

            <h2 className="text-xl font-semibold text-white">
              Password Updated!
            </h2>

            <p className="text-slate-400 text-sm mt-3">
              Your password has been changed successfully.
              You can now log in using your new password.
            </p>

            <button
              onClick={() => navigate("/login", { replace: true })}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
            >
              Go to Login
            </button>

          </div>
        ) : (

          <form onSubmit={handleResetPassword} className="space-y-5">

            <div>
              <label className="text-slate-300 text-sm mb-2 block">
                New Password
              </label>

              <div className="relative">
                <Lock
                  className="absolute left-3 top-3 text-slate-500"
                  size={19}
                />

                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-11 pr-4 text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-300 text-sm mb-2 block">
                Confirm New Password
              </label>

              <div className="relative">
                <Lock
                  className="absolute left-3 top-3 text-slate-500"
                  size={19}
                />

                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-11 pr-4 text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 text-red-400 border border-red-500/30 rounded-lg p-3 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition"
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>

          </form>
        )}

        {!success && (
          <Link
            to="/login"
            className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-blue-400 transition"
          >
            <ArrowLeft size={16} />
            Back to Login
          </Link>
        )}

      </div>
    </div>
  );
};

export default ResetPassword;