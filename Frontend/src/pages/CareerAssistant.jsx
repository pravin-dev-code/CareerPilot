import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Send,
  Bot,
  User,
  Sparkles,
  Loader2,
  Trash2,
  MessageSquare,
  Briefcase,
  Code,
  GraduationCap,
  Lightbulb,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get current logged-in user's ID.
const getCurrentUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("careerPilotUser"));
    return user?._id || user?.id || user?.userId || null;
  } catch {
    return null;
  }
};

// Generate a separate storage key for every user.
const getStorageKey = () => {
  const userId = getCurrentUserId();

  return userId ? `careerPilot:${userId}:assistantChat` : null;
};

const initialMessage = {
  role: "assistant",
  content:
    "Hello! I'm your CareerPilot AI Assistant. I can help you with career guidance, programming, interview preparation, resume improvement, and job searching. What would you like help with today?",
};

const getSavedMessages = (storageKey) => {
  if (!storageKey) {
    return [initialMessage];
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));

    return Array.isArray(saved) && saved.length > 0
      ? saved
      : [initialMessage];
  } catch {
    return [initialMessage];
  }
};

const suggestions = [
  {
    icon: Briefcase,
    title: "Career Guidance",
    prompt: "I am a CSE student. Suggest a career path for me.",
  },
  {
    icon: Code,
    title: "Programming Help",
    prompt: "Explain Java OOP concepts with simple examples.",
  },
  {
    icon: GraduationCap,
    title: "Learning Plan",
    prompt: "Create a learning plan to become a full-stack developer.",
  },
  {
    icon: Lightbulb,
    title: "Interview Tips",
    prompt: "How should I prepare for a technical interview?",
  },
];

const CareerAssistant = () => {
  const [storageKey] = useState(() => getStorageKey());

  const [messages, setMessages] = useState(() =>
    getSavedMessages(storageKey)
  );

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Save conversation separately for each user.
  useEffect(() => {
    if (!storageKey) return;

    localStorage.setItem(storageKey, JSON.stringify(messages));
  }, [messages, storageKey]);

  // Automatically scroll to latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Send message to AI.
  const sendMessage = async (customMessage) => {
    const message = (customMessage || input).trim();

    if (!message || loading) return;

    setInput("");
    setError("");

    const conversationHistory = messages
      .filter((item) => ["user", "assistant"].includes(item.role))
      .map((item) => ({
        role: item.role,
        content: item.content,
      }));

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: message,
      },
    ];

    setMessages(updatedMessages);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/career-assistant/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history: conversationHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to get an AI response.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Send message using Enter key.
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Clear conversation.
  const clearChat = () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear your conversation?"
    );

    if (!confirmed) return;

    setMessages([initialMessage]);
    setInput("");
    setError("");

    if (storageKey) {
      localStorage.removeItem(storageKey);
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 mb-2">
            <Sparkles size={22} />

            <span className="text-sm font-semibold">
              YOUR AI CAREER COMPANION
            </span>
          </div>

          <h1 className="text-3xl font-bold text-gray-900">
            Career Assistant
          </h1>

          <p className="text-gray-500 mt-2">
            Ask questions and get personalized career guidance from AI.
          </p>
        </div>

        <button
          onClick={clearChat}
          disabled={loading}
          className="flex items-center justify-center gap-2 border border-gray-200 text-gray-600 px-4 py-2.5 rounded-xl hover:bg-red-50 hover:text-red-600 hover:border-red-200 disabled:opacity-50"
        >
          <Trash2 size={17} />
          Clear Chat
        </button>
      </div>

      {/* Chat Container */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">

        {/* Chat Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-5 text-white flex items-center gap-3">
          <div className="bg-white/20 p-3 rounded-xl">
            <Bot size={25} />
          </div>

          <div>
            <h2 className="font-semibold text-lg">
              CareerPilot AI
            </h2>

            <p className="text-indigo-100 text-sm">
              AI-powered career support
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2 text-sm">
            <span className="w-2 h-2 bg-green-400 rounded-full" />
            Online
          </div>
        </div>

        {/* Messages */}
        <div className="h-[480px] overflow-y-auto p-5 space-y-5 bg-gray-50">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {/* AI Icon */}
              {message.role === "assistant" && (
                <div className="w-9 h-9 shrink-0 rounded-full bg-indigo-100 flex items-center justify-center">
                  <Bot size={19} className="text-indigo-600" />
                </div>
              )}

              {/* Message Bubble */}
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 ${
                  message.role === "user"
                    ? "bg-indigo-600 text-white rounded-br-sm"
                    : "bg-white border text-gray-700 rounded-bl-sm shadow-sm"
                }`}
              >
                <div
                  className={`text-sm leading-7 break-words
    [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-3
    [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2
    [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-2
    [&_p]:mb-3
    [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3
    [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3
    [&_li]:mb-1
    [&_strong]:font-bold
    [&_a]:text-indigo-600 [&_a]:underline
    [&_table]:w-full [&_table]:border-collapse [&_table]:my-4
    [&_th]:border [&_th]:p-2 [&_th]:bg-indigo-50
    [&_td]:border [&_td]:p-2
    [&_pre]:bg-gray-900 [&_pre]:text-white [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_pre]:my-3
    [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:rounded
    [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-400 [&_blockquote]:pl-3 [&_blockquote]:text-gray-500`}
                >
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      a: ({ ...props }) => (
                        <a
                          {...props}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      ),
                    }}
                  >
                    {message.content
                      .replace(/\\([#|*_~>`])/g, "$1")
                      .replace(/\\<br\s*\/?>/gi, "\n")}
                  </ReactMarkdown>
                </div>
              </div>

              {/* User Icon */}
              {message.role === "user" && (
                <div className="w-9 h-9 shrink-0 rounded-full bg-indigo-600 flex items-center justify-center">
                  <User size={19} className="text-white" />
                </div>
              )}
            </div>
          ))}

          {/* AI Loading */}
          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center">
                <Bot size={19} className="text-indigo-600" />
              </div>

              <div className="bg-white border rounded-2xl px-4 py-3 flex items-center gap-2 text-gray-500 text-sm">
                <Loader2 size={17} className="animate-spin" />
                CareerPilot is thinking...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Error */}
        {error && (
          <div className="px-5 pt-3">
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl flex items-center justify-between gap-3">
              <span>{error}</span>

              <button
                onClick={() =>
                  sendMessage(
                    messages[messages.length - 1]?.role === "user"
                      ? messages[messages.length - 1].content
                      : ""
                  )
                }
                className="font-semibold underline shrink-0"
                disabled={loading}
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t p-4 bg-white">
          <div className="flex items-end gap-3">
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your career..."
              className="flex-1 resize-none border rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />

            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 size={21} className="animate-spin" />
              ) : (
                <Send size={21} />
              )}
            </button>
          </div>

          <p className="text-xs text-gray-400 mt-2">
            Press Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </div>

      {/* Suggested Questions */}
      {messages.length === 1 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Start a Conversation
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Choose a topic or ask your own question.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {suggestions.map((item, index) => {
              const Icon = item.icon;

              return (
                <button
                  key={index}
                  onClick={() => sendMessage(item.prompt)}
                  disabled={loading}
                  className="bg-white border rounded-xl p-5 text-left hover:border-indigo-400 hover:shadow-md transition-all disabled:opacity-50"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="bg-indigo-50 text-indigo-600 p-2 rounded-lg">
                      <Icon size={21} />
                    </div>

                    <h3 className="font-semibold text-gray-800">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-sm text-gray-500">
                    {item.prompt}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="flex items-start gap-2 text-xs text-gray-400">
        <MessageSquare size={16} className="shrink-0" />

        <p>
          AI responses may occasionally be inaccurate. Verify important career,
          educational, and job-related information.
        </p>
      </div>

    </div>
  );
};

export default CareerAssistant;