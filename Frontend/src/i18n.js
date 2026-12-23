import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const savedLanguage = localStorage.getItem("careerPilotLanguage") || "English";

const languageMap = {
  English: "en",
  Hindi: "hi",
  Marathi: "mr",
};

const resources = {
  en: {
    translation: {
      dashboard: "Dashboard",
      resumeAnalyzer: "Resume Analyzer",
      findJobs: "Find Jobs",
      interviewPrep: "Interview Prep",
      learningRoadmap: "Learning Roadmap",
      careerAssistant: "Career Assistant",
      applications: "Applications",
      myProfile: "My Profile",
      settings: "Settings",
      logout: "Logout",
      main: "Main",
      preparation: "Preparation",
      management: "Management",
      welcome: "Welcome to CareerPilot",
      subtitle: "Your career journey starts here.",
      search: "Search...",
      savedJobs: "Saved Jobs",
      myAccount: "My Account",
    },
  },

  hi: {
    translation: {
      dashboard: "डैशबोर्ड",
      resumeAnalyzer: "रिज्यूमे विश्लेषक",
      findJobs: "नौकरियां खोजें",
      interviewPrep: "इंटरव्यू की तैयारी",
      learningRoadmap: "सीखने की योजना",
      careerAssistant: "करियर सहायक",
      applications: "आवेदन",
      myProfile: "मेरी प्रोफ़ाइल",
      settings: "सेटिंग्स",
      logout: "लॉग आउट",
      main: "मुख्य",
      preparation: "तैयारी",
      management: "प्रबंधन",
      welcome: "CareerPilot में आपका स्वागत है",
      subtitle: "आपकी करियर यात्रा यहां से शुरू होती है।",
      search: "खोजें...",
      savedJobs: "सेव की गई नौकरियां",
      myAccount: "मेरा अकाउंट",
    },
  },

  mr: {
    translation: {
      dashboard: "डॅशबोर्ड",
      resumeAnalyzer: "रेझ्युमे विश्लेषक",
      findJobs: "नोकऱ्या शोधा",
      interviewPrep: "मुलाखतीची तयारी",
      learningRoadmap: "शिकण्याचा आराखडा",
      careerAssistant: "करिअर सहाय्यक",
      applications: "अर्ज",
      myProfile: "माझे प्रोफाइल",
      settings: "सेटिंग्ज",
      logout: "लॉग आउट",
      main: "मुख्य",
      preparation: "तयारी",
      management: "व्यवस्थापन",
      welcome: "CareerPilot मध्ये आपले स्वागत आहे",
      subtitle: "तुमच्या करिअरचा प्रवास इथून सुरू होतो.",
      search: "शोधा...",
      savedJobs: "जतन केलेल्या नोकऱ्या",
      myAccount: "माझे खाते",
    },
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: languageMap[savedLanguage] || "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;