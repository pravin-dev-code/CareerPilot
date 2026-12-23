import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import ResumeAnalyzer from "./pages/ResumeAnalyzer";
import JobFinder from "./pages/JobFinder";
import JobMatching from "./pages/JobMatching";
import InterviewPrep from "./pages/InterviewPrep";
import LearningRoadmap from "./pages/LearningRoadmap";
import Applications from "./pages/Applications";
import CareerAssistant from "./pages/CareerAssistant";
import SettingsPage from "./pages/Settings";
import SavedJobs from "./pages/SavedJobs";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";

function App() {
  useEffect(() => {
    // Get the currently logged-in user
    const applyAppearance = () => {
      try {
        const user = JSON.parse(
          localStorage.getItem("careerPilotUser")
        );

        const userId = user?._id || user?.id || user?.userId;

        // Read the appearance preference for this user
        const storageKey = userId
          ? `careerPilot:${userId}:appearance`
          : null;

        const savedAppearance = storageKey
          ? localStorage.getItem(storageKey)
          : null;

        const appearance = savedAppearance
          ? JSON.parse(savedAppearance)
          : "Light";

        // Apply dark mode to the entire application
        document.documentElement.classList.toggle(
          "dark",
          appearance === "Dark"
        );
      } catch (error) {
        console.error("Error applying appearance:", error);

        document.documentElement.classList.remove("dark");
      }
    };

    // Apply appearance when application loads
    applyAppearance();

    // Listen for appearance changes from Settings
    window.addEventListener("appearanceChanged", applyAppearance);

    return () => {
      window.removeEventListener("appearanceChanged", applyAppearance);
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/resume-analyzer" element={<ResumeAnalyzer />} />
            <Route path="/jobs" element={<JobFinder />} />
            <Route path="/job-matching" element={<JobMatching />} />
            <Route path="/interview-prep" element={<InterviewPrep />} />
            <Route path="/roadmap" element={<LearningRoadmap />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/assistant" element={<CareerAssistant />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/saved-jobs" element={<SavedJobs />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;