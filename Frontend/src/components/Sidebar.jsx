import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  MessageSquare,
  BookOpen,
  ClipboardList,
  Bot,
  UserRound,
  LogOut,
  Sparkles,
  Settings,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const Sidebar = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const mainLinks = [
    { name: t("dashboard"), path: "/", icon: LayoutDashboard },
    { name: t("resumeAnalyzer"), path: "/resume-analyzer", icon: FileText },
    { name: t("findJobs"), path: "/jobs", icon: BriefcaseBusiness },
  ];

  const preparationLinks = [
    { name: t("interviewPrep"), path: "/interview-prep", icon: MessageSquare },
    { name: t("learningRoadmap"), path: "/roadmap", icon: BookOpen },
    { name: t("careerAssistant"), path: "/assistant", icon: Bot },
  ];

  const managementLinks = [
    { name: t("applications"), path: "/applications", icon: ClipboardList },
    { name: t("myProfile"), path: "/profile", icon: UserRound },
  ];

  const handleLogout = () => {
    localStorage.removeItem("careerPilotToken");
    localStorage.removeItem("careerPilotUser");

    navigate("/login");
  };

  const renderLinks = (links) =>
    links.map(({ name, path, icon: Icon }) => (
      <NavLink
        key={path}
        to={path}
        end={path === "/"}
        className={({ isActive }) =>
          `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
            isActive
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
              : "text-gray-600 hover:bg-indigo-50 hover:text-indigo-600"
          }`
        }
      >
        <Icon size={19} />
        {name}
      </NavLink>
    ));

  return (
    <aside className="w-64 min-h-screen bg-white border-r border-gray-200 flex flex-col px-5 py-6">

      {/* LOGO */}
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="bg-indigo-600 p-2 rounded-xl">
          <Sparkles className="text-white" size={23} />
        </div>

        <div>
          <h1 className="text-xl font-bold text-gray-900">
            CareerPilot
          </h1>

          <p className="text-xs text-gray-500">
            AI Career Companion
          </p>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 space-y-8">

        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase mb-3 px-3">
            {t("main")}
          </p>

          <div className="space-y-2">
            {renderLinks(mainLinks)}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase mb-3 px-3">
            {t("preparation")}
          </p>

          <div className="space-y-2">
            {renderLinks(preparationLinks)}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase mb-3 px-3">
            {t("management")}
          </p>

          <div className="space-y-2">
            {renderLinks(managementLinks)}
          </div>
        </div>

      </nav>

      {/* SETTINGS */}
      <NavLink
        to="/settings"
        className={({ isActive }) =>
          `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
            isActive
              ? "bg-indigo-600 text-white shadow-md"
              : "text-gray-600 hover:bg-indigo-50 hover:text-indigo-600"
          }`
        }
      >
        <Settings size={19} />
        {t("settings")}
      </NavLink>

      {/* SINGLE LOGOUT BUTTON */}
      <button
        onClick={handleLogout}
        className="mt-2 flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:text-red-500 rounded-xl hover:bg-red-50 transition"
      >
        <LogOut size={19} />
        {t("logout")}
      </button>

    </aside>
  );
};

export default Sidebar;