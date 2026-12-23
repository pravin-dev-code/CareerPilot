import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  ArrowLeft,
  ShieldCheck,
  Lock,
  CheckCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your registered email.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: email.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to send OTP.");
      }

      setOtpSent(true);
      setMessage(
        "If an account exists with this email, a verification code has been sent. Check your inbox and spam folder."
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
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

    try {
      setResetLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            otp,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Password reset failed.");
      }

      setResetSuccess(true);
      setMessage("Your password has been reset successfully.");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setResetLoading(false);
    }
  };

  const changeEmail = () => {
    setOtpSent(false);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Back to Login
        </Link>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">

          <div className="flex justify-center mb-5">
            <div className="bg-blue-500/10 p-4 rounded-full">
              {resetSuccess ? (
                <CheckCircle className="text-green-400" size={32} />
              ) : otpSent ? (
                <ShieldCheck className="text-blue-400" size={32} />
              ) : (
                <Mail className="text-blue-400" size={32} />
              )}
            </div>
          </div>

          <h1 className="text-2xl font-bold text-white text-center">
            {resetSuccess
              ? "Password Reset Successful"
              : otpSent
              ? "Verify Your Email"
              : "Forgot Password?"}
          </h1>

          <p className="text-slate-400 text-center text-sm mt-2 mb-7">
            {resetSuccess
              ? "You can now log in using your new password."
              : otpSent
              ? "Enter the 6-digit code and create your new password."
              : "Enter your registered email to receive a verification code."}
          </p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm mb-5">
              {error}
            </div>
          )}

          {message && (
            <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg p-3 text-sm mb-5">
              {message}
            </div>
          )}

          {!otpSent && !resetSuccess && (
            <form onSubmit={handleSendOtp} className="space-y-5">

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-3 top-3.5 text-slate-500"
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
              >
                {loading ? "Sending OTP..." : "Send Verification Code"}
              </button>

            </form>
          )}

          {otpSent && !resetSuccess && (
            <form onSubmit={handleResetPassword} className="space-y-5">

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  Registered Email
                </label>

                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 px-4 text-slate-400"
                />

                <button
                  type="button"
                  onClick={changeEmail}
                  className="text-blue-400 text-sm mt-2 hover:underline"
                >
                  Use a different email
                </button>
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  6-Digit OTP
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Enter verification code"
                  required
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 px-4 text-white tracking-widest outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  New Password
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-3 top-3.5 text-slate-500"
                  />

                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  Confirm New Password
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-3 top-3.5 text-slate-500"
                  />

                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={resetLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
              >
                {resetLoading ? "Resetting Password..." : "Reset Password"}
              </button>

            </form>
          )}

          {resetSuccess && (
            <Link
              to="/login"
              className="block text-center w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
            >
              Go to Login
            </Link>
          )}

        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;