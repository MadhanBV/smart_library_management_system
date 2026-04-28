import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api/client";

/* ─────────────────────────────────────────────────────────
   UTILITIES
───────────────────────────────────────────────────────── */
function clearSessionState() {
  localStorage.removeItem("sessionId");
  localStorage.removeItem("studentInfo");
  localStorage.removeItem("allocatedSeat");
}

function buildStoredStudent(verifyResponse, storedInfo, storedSeat) {
  const name =
    storedInfo.name ||
    [storedInfo.firstName, storedInfo.lastName].filter(Boolean).join(" ") ||
    "Student";
  return {
    name,
    rollNumber:
      verifyResponse?.data?.rollNumber ||
      storedInfo.rollNumber ||
      storedInfo.universityId ||
      storedInfo.studentId ||
      "-",
    status: storedSeat?.seatId ? "occupied" : storedInfo.status || "ready",
    seatId: storedSeat?.seatId || storedInfo.seatId || "",
  };
}

/* ─────────────────────────────────────────────────────────
   ICONS
───────────────────────────────────────────────────────── */
function IconScan({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
        d="M4 7V5a2 2 0 0 1 2-2h2M4 17v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 12h2a2 2 0 0 0 2-2v-2M7 12h10" />
    </svg>
  );
}

function IconEdit({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
        d="M16.862 3.487a2.25 2.25 0 1 1 3.182 3.182L7.5 19.213l-4 1 1-4 12.362-12.726Z" />
    </svg>
  );
}

function IconZap({ className = "w-6 h-6" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
        d="m13 2-9 13h8l-1 7 9-13h-8l1-7Z" />
    </svg>
  );
}

function IconLayout({ className = "w-6 h-6" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={1.8} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
        d="M3 9h18M9 21V9" />
    </svg>
  );
}

function IconExit({ className = "w-6 h-6" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
        d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />
    </svg>
  );
}

function IconChevronRight({ className = "w-4 h-4" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m9 18 6-6-6-6" />
    </svg>
  );
}

function IconSeat({ className = "w-6 h-6" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
        d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H4V7ZM4 12v5h16v-5M8 17v2M16 17v2" />
    </svg>
  );
}

function IconClock({ className = "w-6 h-6" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" strokeWidth={1.8} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 7v5l3 3" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────────────────── */
function Navbar({ onLogout, studentName }) {
  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 bg-white border-b border-slate-200/80 shadow-sm">
      <div className="flex items-center justify-between h-full px-10 max-w-screen-xl mx-auto">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white">
            <IconSeat className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 text-[15px] tracking-tight">
            Smart Library
          </span>
        </div>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          {[
            { label: "Home", href: "/" },
            { label: "Dashboard", href: "/dashboard" },
            { label: "Enter", href: "/enter" },
            { label: "Exit", href: "/exit" },
          ].map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {studentName && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-full">
              <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center">
                <span className="text-[9px] font-bold text-blue-700">
                  {studentName.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-700 max-w-[100px] truncate">
                {studentName}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <IconExit className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}

/* ─────────────────────────────────────────────────────────
   HERO SECTION
───────────────────────────────────────────────────────── */
function HeroSection({ student, hasActiveSeat, onEnter, onEnterManual }) {
  const firstName = student?.name?.split(" ")[0] || null;
  const currentSeat = student?.seatId || null;

  return (
    <section className="pt-36 pb-20 px-10">
      <div className="max-w-4xl mx-auto text-center">

        {/* Status badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 mb-6 bg-blue-50 border border-blue-100 rounded-full">
          <span className={`w-1.5 h-1.5 rounded-full ${hasActiveSeat ? "bg-emerald-500" : "bg-blue-400"} animate-pulse`} />
          <span className="text-xs font-semibold text-blue-700 tracking-wide uppercase">
            {hasActiveSeat ? `Checked In · Seat ${currentSeat}` : "Ready to Check In"}
          </span>
        </div>

        {/* Main heading */}
        <h1 className="text-[3.25rem] font-bold text-slate-900 leading-[1.1] tracking-tight mb-5">
          {firstName ? (
            <>
              Welcome back, <span className="text-blue-600">{firstName}</span>
            </>
          ) : (
            <>
              Smart Library
              <br />
              <span className="text-blue-600">Seat System</span>
            </>
          )}
        </h1>

        {/* Subtitle */}
        <p className="text-lg text-slate-500 leading-relaxed max-w-xl mx-auto mb-10">
          Check real-time seat availability and reserve your spot efficiently.
          Scan your ID or enter your details to get started.
        </p>

        {/* CTA Buttons */}
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={onEnter}
            disabled={hasActiveSeat}
            className={`
              inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-sm transition-all shadow-md shadow-blue-200
              ${hasActiveSeat
                ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                : "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-300 hover:-translate-y-0.5 active:translate-y-0"}
            `}
          >
            <IconScan className="w-4 h-4" />
            {hasActiveSeat ? "Already Checked In" : "Enter Library"}
            {!hasActiveSeat && <IconChevronRight className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onEnterManual}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-sm bg-white text-slate-700 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:-translate-y-0.5 transition-all"
          >
            <IconEdit className="w-4 h-4" />
            Enter Manually
          </button>

          {hasActiveSeat && (
            <a
              href="/exit"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-sm bg-slate-900 text-white hover:bg-slate-800 hover:-translate-y-0.5 transition-all shadow-md"
            >
              <IconExit className="w-4 h-4" />
              Exit Library
            </a>
          )}
        </div>

        {/* Student details strip */}
        {student && (
          <div className="mt-10 inline-flex items-center gap-6 px-6 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-900">ID</span>
              <span className="text-slate-400">·</span>
              <span>{student.rollNumber}</span>
            </div>
            <div className="w-px h-4 bg-slate-200" />
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-900">Status</span>
              <span className="text-slate-400">·</span>
              <span className={hasActiveSeat ? "text-emerald-600 font-semibold" : "text-slate-500"}>
                {hasActiveSeat ? "Inside Library" : "Outside"}
              </span>
            </div>
            {hasActiveSeat && currentSeat && (
              <>
                <div className="w-px h-4 bg-slate-200" />
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">Seat</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-blue-600">{currentSeat}</span>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   FEATURE CARDS
───────────────────────────────────────────────────────── */
const FEATURES = [
  {
    key: "realtime",
    icon: <IconZap className="w-5 h-5" />,
    color: "bg-amber-50 text-amber-600 border-amber-100",
    title: "Real-time Availability",
    description:
      "See which seats are free across all floors instantly. No guesswork, no waiting at the door.",
  },
  {
    key: "allocation",
    icon: <IconSeat className="w-5 h-5" />,
    color: "bg-blue-50 text-blue-600 border-blue-100",
    title: "Quick Seat Allocation",
    description:
      "Pick your preferred floor and seat type. Get assigned and walk straight to your seat.",
  },
  {
    key: "exit",
    icon: <IconClock className="w-5 h-5" />,
    color: "bg-emerald-50 text-emerald-600 border-emerald-100",
    title: "Hassle-free Exit",
    description:
      "One-click exit releases your seat instantly so others can take it. Clean and fast.",
  },
];

function FeatureCards() {
  return (
    <section className="pb-20 px-10">
      <div className="max-w-5xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-2">
            Why it works
          </p>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Everything you need, nothing you don't
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <article
              key={f.key}
              className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md hover:-translate-y-1 transition-all duration-200 text-center group"
            >
              <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl border mb-5 ${f.color}`}>
                {f.icon}
              </div>
              <h3 className="text-[15px] font-semibold text-slate-900 mb-2 tracking-tight">
                {f.title}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {f.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   CHATBOT WIDGET
───────────────────────────────────────────────────────── */
const CHATBOT_API_BASE = "https://intelli-response--madhanbv2026.replit.app/api";

function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [suggestedPrompts, setSuggestedPrompts] = useState([]);
  const messagesRef = useRef(null);

  const promptCards = useMemo(() => suggestedPrompts.slice(0, 4), [suggestedPrompts]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (suggestedPrompts.length) {
      return;
    }

    let isActive = true;

    const loadPrompts = async () => {
      try {
        const response = await fetch(`${CHATBOT_API_BASE}/openai/suggested-prompts`);
        if (!response.ok) {
          return;
        }
        const data = await response.json();
        if (isActive && Array.isArray(data)) {
          setSuggestedPrompts(data);
        }
      } catch (err) {
        console.error("Error loading prompt suggestions:", err);
      }
    };

    loadPrompts();

    return () => {
      isActive = false;
    };
  }, [isOpen, suggestedPrompts.length]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const container = messagesRef.current;
    if (!container) {
      return;
    }
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }, [messages, isOpen]);

  const appendMessage = useCallback((message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const updateMessage = useCallback((id, content) => {
    setMessages((prev) => prev.map((message) => (
      message.id === id ? { ...message, content } : message
    )));
  }, []);

  const createConversation = useCallback(async (title) => {
    const response = await fetch(`${CHATBOT_API_BASE}/openai/conversations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    });

    if (!response.ok) {
      throw new Error("Unable to start a new conversation");
    }

    const data = await response.json();
    return data.id;
  }, []);

  const handleSend = useCallback(async (messageText) => {
    const trimmed = messageText.trim();
    if (!trimmed || isSending) {
      return;
    }

    setIsSending(true);
    setError("");

    let assistantId = "";
    let nextConversationId = conversationId;

    try {
      if (!nextConversationId) {
        const title = trimmed.length > 32 ? `${trimmed.slice(0, 32)}...` : trimmed;
        nextConversationId = await createConversation(title || "New chat");
        setConversationId(nextConversationId);
      }

      const userId = `user-${Date.now()}`;
      assistantId = `assistant-${Date.now()}-${Math.random().toString(16).slice(2)}`;

      appendMessage({ id: userId, role: "user", content: trimmed });
      appendMessage({ id: assistantId, role: "assistant", content: "" });
      setInput("");

      const response = await fetch(
        `${CHATBOT_API_BASE}/openai/conversations/${nextConversationId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: trimmed }),
        }
      );

      if (!response.ok || !response.body) {
        throw new Error("Assistant did not respond");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      let streamDone = false;

      while (!streamDone) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith("data:")) {
            continue;
          }

          const payload = trimmedLine.slice(5).trim();
          if (!payload) {
            continue;
          }

          let parsed;
          try {
            parsed = JSON.parse(payload);
          } catch (err) {
            continue;
          }

          if (parsed.done) {
            streamDone = true;
            break;
          }

          if (typeof parsed.content === "string") {
            assistantText += parsed.content;
            updateMessage(assistantId, assistantText);
          }
        }
      }

      if (!assistantText) {
        updateMessage(assistantId, "Sorry, I could not generate a response.");
      }
    } catch (err) {
      console.error("Chatbot error:", err);
      setError("Sorry, the assistant is unavailable right now.");

      if (assistantId) {
        updateMessage(assistantId, "Sorry, I am having trouble responding right now.");
      } else {
        appendMessage({
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: "Sorry, I am having trouble responding right now.",
        });
      }
    } finally {
      setIsSending(false);
    }
  }, [appendMessage, conversationId, createConversation, isSending, updateMessage]);

  const handlePromptClick = useCallback((prompt) => {
    handleSend(prompt);
  }, [handleSend]);

  const handleNewChat = useCallback(() => {
    setConversationId("");
    setMessages([]);
    setError("");
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <div
          role="dialog"
          aria-label="AI Assistant"
          className="w-[480px] max-w-[96vw] h-[520px] max-h-[70vh] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M8 10h8M8 14h5m7-2a9 9 0 1 1-4-7.8L21 8"
                  />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-white">AI Assistant</p>
                <p className="text-xs text-slate-300">Ask anything about the library</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                className="text-xs font-semibold text-slate-200 hover:text-white transition-colors"
              >
                New chat
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-300 hover:text-white transition-colors"
                aria-label="Close chatbot"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div ref={messagesRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Suggested prompts
                </p>
                <div className="space-y-2">
                  {promptCards.length > 0 ? (
                    promptCards.map((prompt) => (
                      <button
                        key={prompt.id}
                        type="button"
                        onClick={() => handlePromptClick(prompt.prompt)}
                        className="w-full text-left px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:border-blue-200 hover:bg-blue-50 transition"
                      >
                        <span className="block text-[13px] font-semibold text-slate-900">
                          {prompt.title}
                        </span>
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {prompt.prompt}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="text-sm text-slate-500">
                      Start a new chat to see suggested prompts.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              messages.map((message) => {
                const displayText = message.content || (message.role === "assistant" ? "Thinking..." : "");

                return (
                  <div
                    key={message.id}
                    className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[95%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm break-words ${
                        message.role === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-white text-slate-700 border border-slate-200"
                      }`}
                    >
                      {message.role === "assistant" ? (
                        <ReactMarkdown
                          remarkPlugins={[remarkBreaks]}
                          components={{
                            p: ({ children }) => (
                              <p className="m-0 whitespace-pre-line">{children}</p>
                            ),
                            ul: ({ children }) => (
                              <ul className="list-disc pl-5 space-y-1">{children}</ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="list-decimal pl-5 space-y-1">{children}</ol>
                            ),
                            li: ({ children }) => <li className="m-0">{children}</li>,
                            strong: ({ children }) => (
                              <strong className="font-semibold">{children}</strong>
                            ),
                            a: ({ href, children }) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 underline"
                              >
                                {children}
                              </a>
                            ),
                          }}
                        >
                          {displayText}
                        </ReactMarkdown>
                      ) : (
                        <span className="whitespace-pre-line">{displayText}</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleSend(input);
            }}
            className="border-t border-slate-200 bg-white px-4 py-3"
          >
            {error && (
              <p className="text-xs text-rose-500 mb-2">{error}</p>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type your question..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${
                  isSending || !input.trim()
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                Send
              </button>
            </div>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center justify-center w-16 h-16 rounded-full bg-blue-600 text-white shadow-xl hover:bg-blue-700 transition-all"
        aria-label={isOpen ? "Hide chatbot" : "Open chatbot"}
      >
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M8 10h8M8 14h5m7-2a9 9 0 1 1-4-7.8L21 8"
          />
        </svg>
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   QUICK ACTIONS ROW
───────────────────────────────────────────────────────── */
function QuickActions({ hasActiveSeat, navigate }) {
  const actions = [
    {
      key: "enter",
      icon: <IconLayout className="w-5 h-5" />,
      label: "Enter Library",
      sub: "Select floor & seat",
      onClick: () => navigate("/enter"),
      disabled: hasActiveSeat,
      accent: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      key: "dashboard",
      icon: <IconZap className="w-5 h-5" />,
      label: "Live Dashboard",
      sub: "Monitor all seats",
      onClick: () => navigate("/dashboard"),
      disabled: false,
      accent: "text-violet-600 bg-violet-50 border-violet-100",
    },
    {
      key: "exit",
      icon: <IconExit className="w-5 h-5" />,
      label: "Exit Library",
      sub: "Release your seat",
      onClick: () => navigate("/exit"),
      disabled: !hasActiveSeat,
      accent: "text-slate-600 bg-slate-50 border-slate-200",
    },
  ];

  return (
    <section className="pb-24 px-10">
      <div className="max-w-5xl mx-auto">
        <div className="bg-slate-900 rounded-3xl p-8">
          <div className="flex items-center justify-between mb-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">
                Quick Actions
              </p>
              <h2 className="text-xl font-bold text-white tracking-tight">
                What would you like to do?
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {actions.map((a) => (
              <button
                type="button"
                key={a.key}
                onClick={a.onClick}
                disabled={a.disabled}
                className={`
                  group flex items-center gap-4 p-5 rounded-2xl border bg-white/5 text-left transition-all
                  ${a.disabled
                    ? "opacity-40 cursor-not-allowed border-white/5"
                    : "border-white/10 hover:bg-white/10 hover:border-white/20 hover:-translate-y-0.5"}
                `}
              >
                <div className={`flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${a.accent}`}>
                  {a.icon}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{a.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.sub}</p>
                </div>
                {!a.disabled && (
                  <IconChevronRight className="w-4 h-4 text-slate-500 ml-auto group-hover:text-slate-300 transition-colors" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   FOOTER
───────────────────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="max-w-screen-xl mx-auto px-10 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-blue-600 text-white">
            <IconSeat className="w-3 h-3" />
          </div>
          <span className="text-sm font-semibold text-slate-700">Smart Library</span>
        </div>
        <p className="text-sm text-slate-400">© 2026 Smart Library Seat Visibility System</p>
        <p className="text-xs text-slate-400">Presidency University</p>
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────────────────
   LOADING SCREEN
───────────────────────────────────────────────────────── */
function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 text-white mb-5">
          <IconSeat className="w-6 h-6" />
        </div>
        <div className="w-8 h-8 border-2 border-blue-100 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm font-semibold text-slate-900">Loading your portal</p>
        <p className="text-xs text-slate-400 mt-1">Please wait a moment.</p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   MAIN HOME PAGE
───────────────────────────────────────────────────────── */
export default function HomePage() {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStudentState = useCallback(async () => {
    const sessionId = localStorage.getItem("sessionId");
    const storedInfo = JSON.parse(localStorage.getItem("studentInfo") || "{}");
    const storedSeat = JSON.parse(localStorage.getItem("allocatedSeat") || "null");

    if (!sessionId) {
      clearSessionState();
      navigate("/login");
      return;
    }

    try {
      const verifyRes = await authApi.verifySession();

      if (!verifyRes.data.success) {
        clearSessionState();
        navigate("/login");
        return;
      }

      const verifiedRollNumber = String(verifyRes?.data?.rollNumber || "").trim();

      const fallback = buildStoredStudent(verifyRes, storedInfo, storedSeat);

      if (!fallback.rollNumber || fallback.rollNumber === "-") {
        clearSessionState();
        navigate("/login");
        return;
      }

      const studentRes = await authApi.getStudentInfo(fallback.rollNumber);

      if (studentRes.data.success && studentRes.data.student) {
        const resolved = {
          ...fallback,
          ...studentRes.data.student,
          rollNumber: verifiedRollNumber || fallback.rollNumber,
        };
        setStudent(resolved);
        localStorage.setItem("studentInfo", JSON.stringify({
          ...storedInfo,
          name: resolved.name,
          rollNumber: resolved.rollNumber,
          status: resolved.status,
          seatId: resolved.seatId,
        }));
      } else if (studentRes.data.success && !studentRes.data.student) {
        const resolved = { ...fallback, status: "ready", seatId: "" };
        setStudent(resolved);
        localStorage.removeItem("allocatedSeat");
        localStorage.setItem("studentInfo", JSON.stringify({
          ...storedInfo,
          name: resolved.name,
          rollNumber: resolved.rollNumber,
          status: resolved.status,
          seatId: resolved.seatId,
        }));
      } else {
        setStudent(fallback);
      }
    } catch (err) {
      console.error("Error loading home page:", err);
      const fallback = buildStoredStudent(null, storedInfo, storedSeat);
      if (fallback.rollNumber && fallback.rollNumber !== "-") setStudent(fallback);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    setLoading(true);
    loadStudentState();
  }, [loadStudentState]);

  const handleLogout = async () => {
    try { await authApi.logout(); } catch (e) { console.error(e); }
    finally { clearSessionState(); navigate("/login"); }
  };

  const hasActiveSeat = student?.status === "occupied";

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar onLogout={handleLogout} studentName={student?.name} />

      <main className="flex-1">
        <HeroSection
          student={student}
          hasActiveSeat={hasActiveSeat}
          onEnter={() => navigate("/enter")}
          onEnterManual={() => navigate("/enter")}
        />
        <FeatureCards />
        <QuickActions hasActiveSeat={hasActiveSeat} navigate={navigate} />
      </main>

      <ChatbotWidget />
      <Footer />
    </div>
  );
}