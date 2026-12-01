import React, { useState, useEffect, useRef } from 'react';
import aiService, { ChatMessage } from '../../services/aiService';
import styles from './FloatingAiChatWidget.module.css';

const DEFAULT_SUGGESTIONS = [
  'What is the current academic year and 2027 board exam pattern?',
  'Solve 2x^2 - 4x - 6 = 0 step by step',
  'Explain Newton\'s third law with examples',
  'Write a Python palindrome check function'
];

const RETURNING_LEARNER_SUGGESTIONS = [
  'How do I transfer past college credits via ABC in 2026?',
  'What are the latest 2026 UGC guidelines for returning learners?',
  'Explain the 4-year degree multiple entry and exit system',
  'How do NIOS On-Demand Examinations work?'
];

export const FloatingAiChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [chatId, setChatId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Image attachment state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Speech Recognition state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, loading]);

  // Load chat history once
  const loadHistory = async () => {
    try {
      const data = await aiService.getChatHistory();
      if (data && data.success) {
        setChatId(data.chatId);
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.warn('AI history not available yet or user not logged in:', err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Web Speech API initialization
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputVal((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please use Google Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start speech recognition:', err);
        setIsListening(false);
      }
    }
  };

  // Image handling
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, etc.)');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Send message
  const handleSend = async (overrideText?: string) => {
    const textToSend = (overrideText ?? inputVal).trim();
    if (!textToSend && !selectedFile) return;

    const currentFile = selectedFile;
    const currentPreview = previewUrl;

    // Optimistically append student message
    const tempMsgId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      messageId: tempMsgId,
      sender: 'student',
      text: textToSend,
      imageUrl: currentPreview || undefined,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setInputVal('');
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);

    try {
      const res = await aiService.sendMessage({
        text: textToSend,
        image: currentFile,
        chatId: chatId || undefined,
      });

      if (res && res.success) {
        setChatId(res.chatId);
        setMessages(res.messages);
      }
    } catch (err: any) {
      console.error('Failed to send AI message:', err);
      const errMsg: ChatMessage = {
        messageId: `err-${Date.now()}`,
        sender: 'assistant',
        text: 'Sorry, I encountered a temporary connection issue. Please check your internet or try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // New Chat
  const handleNewChat = async () => {
    if (loading) return;
    try {
      setLoading(true);
      const res = await aiService.newChat();
      if (res && res.success) {
        setChatId(res.chatId);
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to start new chat:', err);
    } finally {
      setLoading(false);
    }
  };

  // Copy text helper
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Text to Speech
  const handleSpeak = (id: string, text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*_#`]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Formatting markdown-style text safely
  const renderFormattedText = (rawText: string) => {
    const lines = rawText.split('\n');
    let inCodeBlock = false;
    let codeBuffer: string[] = [];
    const elements: React.ReactNode[] = [];

    lines.forEach((line, idx) => {
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          elements.push(
            <pre key={`code-${idx}`} className={styles.codeBlock}>
              <code>{codeBuffer.join('\n')}</code>
            </pre>
          );
          codeBuffer = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
        }
        return;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        return;
      }

      // Format bold, code, bullets
      let formattedLine = line;
      // Bold **text**
      const boldParts = formattedLine.split(/(\*\*[^*]+\*\*)/g);
      const lineElements: React.ReactNode[] = boldParts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
        }
        // Markdown links [text](url)
        const linkParts = part.split(/(\[[^\]]+\]\([^)]+\))/g);
        return linkParts.map((lPart, lIdx) => {
          const match = lPart.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
          if (match) {
            return (
              <a
                key={`lnk-${pIdx}-${lIdx}`}
                href={match[2]}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#7C18D4', textDecoration: 'underline', fontWeight: 600 }}
              >
                {match[1]}
              </a>
            );
          }
          // Inline code `code`
          const codeParts = lPart.split(/(`[^`]+`)/g);
          return codeParts.map((cPart, cIdx) => {
            if (cPart.startsWith('`') && cPart.endsWith('`')) {
              return <code key={`${pIdx}-${lIdx}-${cIdx}`}>{cPart.slice(1, -1)}</code>;
            }
            return cPart;
          });
        });
      });

      if (line.trim().startsWith('•') || line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        elements.push(
          <div key={`li-${idx}`} style={{ display: 'flex', gap: '6px', margin: '3px 0' }}>
            <span style={{ color: '#7C18D4', fontWeight: 'bold' }}>•</span>
            <div>{lineElements}</div>
          </div>
        );
      } else if (line.trim() === '') {
        elements.push(<div key={`br-${idx}`} style={{ height: '6px' }} />);
      } else {
        elements.push(
          <p key={`p-${idx}`} style={{ margin: '0 0 6px 0' }}>
            {lineElements}
          </p>
        );
      }
    });

    if (inCodeBlock && codeBuffer.length > 0) {
      elements.push(
        <pre key="code-tail" className={styles.codeBlock}>
          <code>{codeBuffer.join('\n')}</code>
        </pre>
      );
    }

    return elements;
  };

  const formatTime = (ts: string) => {
    try {
      const date = new Date(ts);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <button
        className={styles.launcherButton}
        onClick={() => setIsOpen((prev) => !prev)}
        title="Ask ELARIS AI"
        aria-label="Ask ELARIS AI"
      >
        <div className={styles.onlinePulse} />
        {/* Sparkle / Robot Icon */}
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
        <span className={styles.tooltip}>Ask ELARIS AI</span>
      </button>

      {/* Floating Chat Window */}
      {isOpen && (
        <div className={styles.chatWindow}>
          {/* Header */}
          <div className={styles.chatHeader}>
            <div className={styles.headerLeft}>
              <div className={styles.headerAvatar}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 8V4H8" />
                  <rect width="16" height="12" x="4" y="8" rx="2" />
                  <path d="M2 14h2" />
                  <path d="M20 14h2" />
                  <path d="M15 13v2" />
                  <path d="M9 13v2" />
                </svg>
              </div>
              <div className={styles.headerInfo}>
                <h4>ELARIS AI</h4>
                <div className={styles.headerSubtitle}>
                  <div className={styles.onlineDot} />
                  <span>
                    {typeof window !== 'undefined' && window.location.pathname.includes('returning-learner')
                      ? 'Returning Learner AI'
                      : 'Study Assistant'} • 2026 Verified
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.headerActions}>
              <button
                className={styles.headerBtn}
                onClick={handleNewChat}
                title="New Chat"
                aria-label="New Chat"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <button
                className={styles.headerBtn}
                onClick={() => setIsOpen(false)}
                title="Minimize"
                aria-label="Minimize"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>
              <button
                className={styles.headerBtn}
                onClick={() => setIsOpen(false)}
                title="Close"
                aria-label="Close"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Chat Body */}
          <div className={styles.chatBody}>
            {messages.length === 0 && (
              <div className={styles.welcomeCard}>
                <div className={styles.welcomeTitle}>
                  {typeof window !== 'undefined' && window.location.pathname.includes('returning-learner')
                    ? '🎓 Returning Learner Academic Support'
                    : '🎓 Your 24/7 Academic Study Partner'}
                </div>
                <div className={styles.welcomeText}>
                  {typeof window !== 'undefined' && window.location.pathname.includes('returning-learner')
                    ? 'Ask questions about resuming education, credit transfers (ABC), 2026 UGC guidelines, or concept refreshers.'
                    : 'Ask any question from your syllabus, engineering concepts, math derivations, or upload diagram photos.'}
                </div>
                <div className={styles.suggestionGrid}>
                  {(typeof window !== 'undefined' && window.location.pathname.includes('returning-learner')
                    ? RETURNING_LEARNER_SUGGESTIONS
                    : DEFAULT_SUGGESTIONS
                  ).map((sug, i) => (
                    <button
                      key={i}
                      className={styles.suggestionChip}
                      onClick={() => handleSend(sug)}
                    >
                      {sug} &rarr;
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.messageId}
                className={`${styles.messageRow} ${
                  msg.sender === 'student' ? styles.studentRow : styles.assistantRow
                }`}
              >
                {msg.imageUrl && (
                  <img
                    src={msg.imageUrl}
                    alt="Attached"
                    className={styles.messageImage}
                  />
                )}
                <div
                  className={
                    msg.sender === 'student'
                      ? styles.studentBubble
                      : styles.assistantBubble
                  }
                >
                  {msg.sender === 'student'
                    ? msg.text
                    : renderFormattedText(msg.text)}
                </div>

                {msg.sender === 'assistant' && (
                  <div className={styles.assistantToolbar}>
                    <button
                      className={styles.toolBtn}
                      onClick={() => handleCopy(msg.messageId, msg.text)}
                    >
                      {copiedId === msg.messageId ? (
                        <>✓ Copied</>
                      ) : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                          Copy
                        </>
                      )}
                    </button>

                    <button
                      className={styles.toolBtn}
                      onClick={() => handleSpeak(msg.messageId, msg.text)}
                    >
                      {speakingId === msg.messageId ? (
                        <>⏹ Stop</>
                      ) : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          </svg>
                          Listen
                        </>
                      )}
                    </button>
                  </div>
                )}

                <span className={styles.messageTime}>
                  {formatTime(msg.timestamp)}
                </span>
              </div>
            ))}

            {loading && (
              <div className={styles.typingContainer}>
                <div className={styles.typingDot} />
                <div className={styles.typingDot} />
                <div className={styles.typingDot} />
                <span style={{ fontSize: '0.72rem', color: '#7C18D4', marginLeft: '6px', fontWeight: 600 }}>
                  ELARIS AI is thinking...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Image Attachment Preview */}
          {previewUrl && (
            <div className={styles.previewBar}>
              <div className={styles.previewThumb}>
                <img src={previewUrl} alt="Thumbnail" />
                <span className={styles.previewName}>{selectedFile?.name}</span>
              </div>
              <button
                className={styles.removeThumbBtn}
                onClick={removeSelectedFile}
                title="Remove image"
              >
                ✕
              </button>
            </div>
          )}

          {/* Input Area */}
          <div className={styles.inputArea}>
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/*"
              style={{ display: 'none' }}
            />

            {/* Attach Image Button */}
            <button
              className={styles.actionIconBtn}
              onClick={() => fileInputRef.current?.click()}
              title="Attach diagram or photo"
              disabled={loading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </button>

            {/* Mic Button */}
            <button
              className={`${styles.actionIconBtn} ${isListening ? styles.micListening : ''}`}
              onClick={toggleListening}
              title={isListening ? 'Listening... click to stop' : 'Voice input'}
              disabled={loading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>

            {/* Textarea */}
            <textarea
              ref={textareaRef}
              className={styles.textInput}
              placeholder="Ask an academic question..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={loading}
            />

            {/* Send Button */}
            <button
              className={styles.sendBtn}
              onClick={() => handleSend()}
              disabled={loading || (!inputVal.trim() && !selectedFile)}
              title="Send"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingAiChatWidget;
