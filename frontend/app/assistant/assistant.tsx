'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { apiPost } from '../../lib/api/client';
import type { Language } from '../hospitaldiscovery/data';
import '../hospitaldiscovery/discover.css';
import './assistant.css';

/* ---------------- Types ---------------- */

type Message = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  lang: Language;
  specialties: string[];
  redFlag: boolean;
};

type Session = {
  id: string;
  title: string;
  messages: Message[];
};

type ChatRequest = {
  message: string;
  language: Language;
  history: { role: 'user' | 'assistant'; content: string }[];
};

type ChatResponse = {
  reply: string;
  specialties: string[];
  red_flag: boolean;
};

const STORAGE_KEY = 'healthcare-assistant-sessions';
const MAX_TITLE = 32;
const HISTORY_LIMIT = 8;

const FALLBACK_EN =
  "Couldn't get an answer right now. Please try again in a moment. For emergencies, call 112.";
const FALLBACK_HI =
  'अभी जवाब नहीं मिल पाया। कृपया कुछ देर बाद फिर कोशिश करें। इमरजेंसी में 112 पर कॉल करें।';

/* ---------------- Copy (English + Hindi) ---------------- */

const en = {
  home: 'Home',
  assistant: 'Assistant',
  discover: 'Discover',
  compare: 'Compare',
  eyebrow: 'Private, general guidance',
  title: 'Health Assistant',
  subtitle: 'Ask about symptoms, which specialty to see, and how to find care nearby.',
  notice: 'This assistant gives general information only. It does not diagnose. For emergencies, call 112.',
  newChat: '+ New chat',
  sessions: 'Chats',
  noSessions: 'No chats yet. Start with a question.',
  untitled: 'New chat',
  placeholder: 'Describe your symptoms or ask a question…',
  send: 'Send',
  typing: 'Assistant is typing',
  disclaimer: 'General information only. Not a diagnosis.',
  specialtiesLabel: 'Suggested specialties',
  showHospitals: 'Show hospitals',
  copy: 'Copy',
  copied: 'Copied',
  deleteChat: 'Delete chat',
  deleteTitle: 'Delete this chat?',
  deleteText: 'This chat will be removed from this browser. This cannot be undone.',
  cancel: 'Cancel',
  confirmDelete: 'Delete',
  redTitle: 'Possible emergency',
  redText: 'Chest pain, trouble breathing, unconsciousness or heavy bleeding needs immediate help.',
  call112: 'Call 112 now',
  findEmergency: 'Find emergency hospital',
  quickTitle: 'Try asking',
  quick: [
    'I have a fever for 3 days',
    'Which doctor for back pain?',
    'How do cashless claims work?',
  ],
  languageLabel: 'Reply language (applies to your next message)',
  openSessions: 'Chats',
  closeSessions: 'Close',
};

type Copy = typeof en;

const hi: Copy = {
  home: 'होम',
  assistant: 'सहायक',
  discover: 'डिस्कवर',
  compare: 'तुलना',
  eyebrow: 'निजी, सामान्य मार्गदर्शन',
  title: 'स्वास्थ्य सहायक',
  subtitle: 'लक्षणों, किस विशेषज्ञ को दिखाएं और आसपास इलाज कैसे खोजें, यह पूछें।',
  notice: 'यह सहायक केवल सामान्य जानकारी देता है। यह निदान नहीं करता। इमरजेंसी में 112 पर कॉल करें।',
  newChat: '+ नई चैट',
  sessions: 'चैट',
  noSessions: 'अभी कोई चैट नहीं। नीचे से सवाल पूछें।',
  untitled: 'नई चैट',
  placeholder: 'अपने लक्षण लिखें या सवाल पूछें…',
  send: 'भेजें',
  typing: 'सहायक लिख रहा है',
  disclaimer: 'केवल सामान्य जानकारी। निदान नहीं।',
  specialtiesLabel: 'सुझाई गई विशेषताएं',
  showHospitals: 'अस्पताल देखें',
  copy: 'कॉपी',
  copied: 'कॉपी हुआ',
  deleteChat: 'चैट हटाएं',
  deleteTitle: 'यह चैट हटाएं?',
  deleteText: 'यह चैट इस ब्राउज़र से हट जाएगी। इसे वापस नहीं लाया जा सकता।',
  cancel: 'रद्द करें',
  confirmDelete: 'हटाएं',
  redTitle: 'संभावित इमरजेंसी',
  redText: 'सीने में दर्द, सांस लेने में तकलीफ, बेहोशी या तेज़ खून बहना हो तो तुरंत मदद लें।',
  call112: 'अभी 112 कॉल करें',
  findEmergency: 'इमरजेंसी अस्पताल खोजें',
  quickTitle: 'ऐसे पूछकर देखें',
  quick: [
    'मुझे 3 दिन से बुखार है',
    'कमर दर्द के लिए किस डॉक्टर को दिखाएं?',
    'कैशलेस क्लेम कैसे काम करता है?',
  ],
  languageLabel: 'जवाब की भाषा (अगले संदेश पर लागू)',
  openSessions: 'चैट',
  closeSessions: 'बंद करें',
};

const copy: Record<Language, Copy> = { en, hi };

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ---------------- Caret position measure (hidden mirror) ---------------- */

// Textarea mein caret ki exact position: same text ka hidden copy banakar marker ki position padhte hain
function measureCaret(el: HTMLTextAreaElement): { x: number; y: number } {
  const style = window.getComputedStyle(el);
  const mirror = document.createElement('div');

  mirror.style.position = 'absolute';
  mirror.style.top = '0';
  mirror.style.left = '0';
  mirror.style.visibility = 'hidden';
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.overflowWrap = 'break-word';
  mirror.style.boxSizing = style.boxSizing;
  mirror.style.width = `${el.offsetWidth}px`;
  mirror.style.font = style.font;
  mirror.style.lineHeight = style.lineHeight;
  mirror.style.letterSpacing = style.letterSpacing;
  mirror.style.padding = style.padding;
  mirror.style.border = style.border;

  const caret = el.selectionStart ?? el.value.length;
  mirror.textContent = el.value.slice(0, caret);

  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirror.appendChild(marker);

  el.parentElement?.appendChild(mirror);
  const x = marker.offsetLeft;
  const y = marker.offsetTop - el.scrollTop;
  mirror.remove();

  return { x, y };
}

/* ---------------- Pen cursor ---------------- */

// Nib (SVG ka bottom-left) text ki baseline par aaye, isliye offsets
const NIB_X = 4;
const NIB_Y = 30;
const BASELINE_OFFSET = 16;

function PenCursor({
  visible,
  writing,
  x,
  y,
  tick,
}: {
  visible: boolean;
  writing: boolean;
  x: number;
  y: number;
  tick: number;
}) {
  const cls = ['pen-cursor', visible ? 'visible' : '', writing ? 'writing' : 'idle'].join(' ');

  return (
    <>
      <svg
        className={cls}
        viewBox="0 0 24 24"
        width={34}
        height={34}
        style={{
          left: x - NIB_X,
          top: y + BASELINE_OFFSET - NIB_Y,
        }}
        aria-hidden="true"
      >
        {/* Pen ki body */}
        <path
          d="M3 21l3.5-.9L19 7.6a2 2 0 0 0 0-2.8l-.8-.8a2 2 0 0 0-2.8 0L3.9 17.5 3 21z"
          fill="#1677ff"
          stroke="#08346f"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Highlight */}
        <path d="M15.5 5.5l3 3" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
        {/* Grip band */}
        <path d="M8.2 16.2l2.6 2.6" stroke="#08346f" strokeWidth="1.4" strokeLinecap="round" />
        {/* Nib */}
        <path d="M3 21l1.3-1.3 1.7 1.7L3.9 22z" fill="#082b69" />
      </svg>

      {/* Ink dot: har keystroke par key badalne se animation dobara chalti hai */}
      {visible && writing && (
        <span
          key={tick}
          className="pen-ink"
          style={{ left: x - 1, top: y + BASELINE_OFFSET - 2 }}
          aria-hidden="true"
        />
      )}
    </>
  );
}

/* ---------------- Header (discover jaisa, Assistant active) ---------------- */

function Header({
  language,
  onLanguage,
  t,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  t: Copy;
}) {
  return (
    <header className="topbar" id="topbar">
      <Link className="brand" href="/" aria-label="HealthCare+ home">
        <span className="brand-mark" aria-hidden="true">
          <span className="brand-cross" />
          <span className="brand-heart">♥</span>
        </span>
        <span className="brand-copy">
          <strong>
            HealthCare<span>+</span>
          </strong>
          <small>Find · Compare · Care</small>
        </span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <Link className="nav-link" href="/">
          <span className="nav-icon">⌂</span>
          {t.home}
        </Link>
        <Link className="nav-link active" href="/assistant" aria-current="page">
          <span className="nav-icon">✦</span>
          {t.assistant}
        </Link>
        <Link className="nav-link" href="/hospitaldiscovery">
          <span className="nav-icon search-icon" />
          {t.discover}
        </Link>
        <Link className="nav-link" href="/compare">
          <span className="nav-icon">⚖</span>
          {t.compare}
        </Link>
      </nav>

      <div className="header-actions">
        <div className="language-switch" role="group" aria-label="Language selection">
          <button
            type="button"
            className={`language-btn ${language === 'en' ? 'active' : ''}`}
            onClick={() => onLanguage('en')}
          >
            <span>◎</span> English
          </button>
          <button
            type="button"
            className={`language-btn ${language === 'hi' ? 'active' : ''}`}
            onClick={() => onLanguage('hi')}
          >
            हिन्दी
          </button>
        </div>
        <button className="profile-pill" type="button" aria-label="Open profile menu">
          <span className="avatar">R</span>
          <span className="profile-name">Rishikesh Singh</span>
          <span className="chevron">⌄</span>
        </button>
      </div>
    </header>
  );
}

/* ---------------- Message row ---------------- */

function RedFlagBanner({ labels }: { labels: Copy }) {
  return (
    <div className="ai-red" role="alert">
      <strong>{labels.redTitle}</strong>
      <p>{labels.redText}</p>
      <div className="ai-red-actions">
        <a className="ai-red-btn" href="tel:112">
          {labels.call112}
        </a>
        <Link className="ai-red-btn ai-red-btn-ghost" href="/emergency">
          {labels.findEmergency}
        </Link>
      </div>
    </div>
  );
}

function MessageRow({
  msg,
  copied,
  onCopy,
}: {
  msg: Message;
  copied: boolean;
  onCopy: () => void;
}) {
  const labels = copy[msg.lang];
  const isUser = msg.role === 'user';

  return (
    <article className={`ai-row ${isUser ? 'ai-row-user' : 'ai-row-bot'}`}>
      <div className={`ai-bubble ${isUser ? 'ai-bubble-user' : 'ai-bubble-bot'}`}>
        {!isUser && msg.redFlag && <RedFlagBanner labels={labels} />}

        <p className="ai-text">{msg.text}</p>

        {!isUser && msg.specialties.length > 0 && (
          <div className="ai-specialties">
            <small>{labels.specialtiesLabel}</small>
            <div className="ai-chip-row">
              {msg.specialties.map((specialty) => (
                <div className="ai-chip" key={specialty}>
                  <span>{specialty}</span>
                  <Link
                    className="ai-chip-btn"
                    href={`/hospitaldiscovery?specialty=${encodeURIComponent(specialty)}`}
                  >
                    {labels.showHospitals} →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isUser && (
          <div className="ai-foot">
            <span className="ai-disclaimer">{labels.disclaimer}</span>
            <button className="ai-copy" type="button" onClick={onCopy}>
              {copied ? labels.copied : labels.copy}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function TypingRow({ label }: { label: string }) {
  return (
    <article className="ai-row ai-row-bot" aria-live="polite">
      <div className="ai-typing">
        <span className="ai-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {label}
      </div>
    </article>
  );
}

/* ---------------- Page ---------------- */

export default function AssistantPage() {
  const [language, setLanguage] = useState<Language>('en');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [sideOpen, setSideOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Pen cursor state
  const [penVisible, setPenVisible] = useState(false);
  const [writing, setWriting] = useState(false);
  const [penPos, setPenPos] = useState({ x: 16, y: 14 });
  const [tick, setTick] = useState(0);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const writeTimer = useRef<number | null>(null);

  const t = copy[language];
  const active = sessions.find((session) => session.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  // Browser mein sessions load/save (sirf text, koi profile data nahi)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSessions(JSON.parse(raw) as Session[]);
    } catch {
      // Kharab data ho to khali se shuru karo
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions, loaded]);

  // Naya message ya typing aaye to neeche scroll
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, typing]);

  // Unmount par timer saaf karo
  useEffect(() => {
    return () => {
      if (writeTimer.current) window.clearTimeout(writeTimer.current);
    };
  }, []);

  const syncPen = (el: HTMLTextAreaElement) => {
    setPenPos(measureCaret(el));
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;

    const replyLang = language;
    const sessionId = activeId ?? uid();

    // Sirf pichle kuch messages ka text. Profile data nahi bhejte.
    const history = messages
      .slice(-HISTORY_LIMIT)
      .map((m) => ({ role: m.role, content: m.text }));

    const userMsg: Message = {
      id: uid(),
      role: 'user',
      text,
      lang: replyLang,
      specialties: [],
      redFlag: false,
    };

    setSessions((prev) => {
      const exists = prev.some((session) => session.id === sessionId);
      if (exists) {
        return prev.map((session) =>
          session.id === sessionId
            ? { ...session, messages: [...session.messages, userMsg] }
            : session,
        );
      }
      const title = text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE)}…` : text;
      return [{ id: sessionId, title, messages: [userMsg] }, ...prev];
    });

    setActiveId(sessionId);
    setInput('');
    setWriting(false);
    setTyping(true);

    let reply: Message;
    console.log('[assistant] send', { text, replyLang, historyLength: history.length });
    try {
      const data = await apiPost<ChatResponse, ChatRequest>('/assistant/chat', {
        message: text,
        language: replyLang,
        history,
      });

      reply = {
        id: uid(),
        role: 'assistant',
        text: data.reply,
        lang: replyLang,
        specialties: data.specialties,
        redFlag: data.red_flag,
      };
    } catch {
      reply = {
        id: uid(),
        role: 'assistant',
        text: replyLang === 'hi' ? FALLBACK_HI : FALLBACK_EN,
        lang: replyLang,
        specialties: [],
        redFlag: false,
      };
    }

    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? { ...session, messages: [...session.messages, reply] }
          : session,
      ),
    );
    setTyping(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(input);
    }
  };

  const newChat = () => {
    setActiveId(null);
    setSideOpen(false);
  };

  const copyReply = async (msg: Message) => {
    try {
      await navigator.clipboard.writeText(msg.text);
    } catch {
      // Clipboard band ho to chup raho
    }
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const deleteSession = (id: string) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
    if (activeId === id) setActiveId(null);
    setConfirmId(null);
  };

  return (
    <>
      <Header language={language} onLanguage={setLanguage} t={t} />

      <main className="ai-page section-shell">
        <div className="ai-hero">
          <div className="eyebrow">
            <span className="pulse-dot" />
            {t.eyebrow}
          </div>
          <div className="hero-heading">
            <span className="large-pin" aria-hidden="true">●</span>
            <div>
              <h1>{t.title}</h1>
              <p>{t.subtitle}</p>
            </div>
          </div>
        </div>

        <button
          className="ai-mobile-toggle button-3d"
          type="button"
          onClick={() => setSideOpen(true)}
        >
          {t.openSessions} ({sessions.length})
        </button>

        <div className="ai-layout">
          <aside
            className={`ai-side ${sideOpen ? 'open' : ''}`}
            aria-label={t.sessions}
          >
            <div className="ai-side-head">
              <h2>{t.sessions}</h2>
              <button
                className="ai-side-close"
                type="button"
                onClick={() => setSideOpen(false)}
                aria-label={t.closeSessions}
              >
                ×
              </button>
            </div>

            <button className="button-3d ai-new" type="button" onClick={newChat}>
              {t.newChat}
            </button>

            {sessions.length === 0 ? (
              <p className="ai-muted">{t.noSessions}</p>
            ) : (
              <ul className="ai-session-list">
                {sessions.map((session) => (
                  <li
                    key={session.id}
                    className={`ai-session ${session.id === activeId ? 'is-active' : ''}`}
                  >
                    <button
                      className="ai-session-open"
                      type="button"
                      onClick={() => {
                        setActiveId(session.id);
                        setSideOpen(false);
                      }}
                    >
                      {session.title || t.untitled}
                    </button>
                    <button
                      className="ai-session-del"
                      type="button"
                      aria-label={t.deleteChat}
                      onClick={() => setConfirmId(session.id)}
                    >
                      🗑
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <section className="ai-chat" aria-label={t.title}>
            <div className="ai-notice" role="note">
              <span className="info-icon">i</span>
              <span>{t.notice}</span>
            </div>

            <div className="ai-lang-row">
              <span className="ai-lang-label">{t.languageLabel}</span>
              <div className="language-switch" role="group" aria-label="Reply language">
                <button
                  type="button"
                  className={`language-btn ${language === 'en' ? 'active' : ''}`}
                  onClick={() => setLanguage('en')}
                >
                  English
                </button>
                <button
                  type="button"
                  className={`language-btn ${language === 'hi' ? 'active' : ''}`}
                  onClick={() => setLanguage('hi')}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            <div className="ai-thread">
              {messages.length === 0 && !typing ? (
                <div className="ai-empty">
                  <h2>{t.quickTitle}</h2>
                  <div className="ai-quick">
                    {t.quick.map((question) => (
                      <button
                        className="ai-quick-btn"
                        type="button"
                        key={question}
                        onClick={() => send(question)}
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <MessageRow
                    key={msg.id}
                    msg={msg}
                    copied={copiedId === msg.id}
                    onCopy={() => copyReply(msg)}
                  />
                ))
              )}

              {typing && <TypingRow label={t.typing} />}
              <div ref={threadEndRef} />
            </div>

            <form
              className="ai-composer"
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
            >
              <div className="ai-composer-wrap">
                <textarea
                  ref={textareaRef}
                  className="pen-caret"
                  value={input}
                  onChange={(event) => {
                    const el = event.currentTarget;
                    setInput(el.value);
                    syncPen(el);

                    setWriting(true);
                    setTick((n) => n + 1);
                    if (writeTimer.current) window.clearTimeout(writeTimer.current);
                    writeTimer.current = window.setTimeout(() => setWriting(false), 900);
                  }}
                  onKeyDown={onKeyDown}
                  onKeyUp={(event) => syncPen(event.currentTarget)}
                  onClick={(event) => syncPen(event.currentTarget)}
                  onSelect={(event) => syncPen(event.currentTarget)}
                  onScroll={(event) => syncPen(event.currentTarget)}
                  onFocus={(event) => {
                    setPenVisible(true);
                    syncPen(event.currentTarget);
                  }}
                  onBlur={() => setPenVisible(false)}
                  placeholder={t.placeholder}
                  rows={2}
                  aria-label={t.placeholder}
                />

                <PenCursor
                  visible={penVisible}
                  writing={writing}
                  x={penPos.x}
                  y={penPos.y}
                  tick={tick}
                />
              </div>

              <button
                className="button-3d"
                type="submit"
                disabled={!input.trim() || typing}
              >
                {t.send}
              </button>
            </form>
          </section>
        </div>
      </main>

      {confirmId && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmId(null);
          }}
        >
          <div
            className="details-modal ai-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-confirm-title"
          >
            <h2 id="ai-confirm-title">{t.deleteTitle}</h2>
            <p>{t.deleteText}</p>
            <div className="ai-confirm-btns">
              <button className="ai-btn-ghost" type="button" onClick={() => setConfirmId(null)}>
                {t.cancel}
              </button>
              <button className="ai-danger" type="button" onClick={() => deleteSession(confirmId)}>
                {t.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}