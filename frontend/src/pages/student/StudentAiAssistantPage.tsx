import React, { useState, useEffect, useRef } from 'react';
import aiService, { ChatMessage, ConversationSummary } from '../../services/aiService';
import styles from './StudentAiAssistantPage.module.css';

const ACADEMIC_SUGGESTIONS = [
  {
    category: '🤖 Artificial Intelligence',
    query: 'What is artificial intelligence? Explain it in simple words with examples.',
  },
  {
    category: '📐 Mathematics',
    query: 'Solve the quadratic equation 2x^2 - 4x - 6 = 0 step by step.',
  },
  {
    category: '💻 Programming',
    query: 'Write a Python function to check if a string is a palindrome with comments.',
  },
  {
    category: '🗣️ Tanglish / Multilingual',
    query: 'Photosynthesis na enna? Konjam simple ah explain pannunga.',
  },
  {
    category: '⚛️ Physical Science',
    query: 'What is the difference between AI and machine learning? Give a comparison table.',
  },
  {
    category: '🎓 ELARIS Platform',
    query: 'What scholarships and support schemes are available on the ELARIS platform?',
  },
];

export const StudentAiAssistantPage: React.FC = () => {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [activeTitle, setActiveTitle] = useState<string>('Academic Study Session');
  const [studentContext, setStudentContext] = useState<{
    name: string;
    department: string;
    academicYear: string | number;
  }>({
    name: 'Student',
    department: 'General Studies',
    academicYear: '1st Year',
  });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Multimodal Image Attachment
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Speech-to-text / Microphone
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);

  // AbortController for Stop Generating action
  const abortControllerRef = useRef<AbortController | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, isStreaming]);

  // Load chat history & all conversations
  const loadInitialHistory = async () => {
    try {
      const data = await aiService.getChatHistory();
      if (data && data.success) {
        setActiveChatId(data.chatId);
        setActiveTitle(data.title || 'Academic Study Session');
        setMessages(data.messages || []);
        setConversations(data.conversations || []);
        if (data.studentContext) {
          setStudentContext(data.studentContext);
        }
      }
    } catch (err) {
      console.error('Failed to load initial chat history:', err);
    }
  };

  useEffect(() => {
    loadInitialHistory();
  }, []);

  // Initialize Speech Recognition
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
        setIsRecording(false);
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (err) {
        console.error('Failed to start speech recognition:', err);
        setIsRecording(false);
      }
    }
  };

  // Image Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (JPG, PNG, WEBP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Image file size must be less than 10MB.');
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

  // Select a conversation from sidebar
  const handleSelectConversation = async (chatId: string) => {
    if (chatId === activeChatId || loading || isStreaming) return;
    try {
      setLoading(true);
      const data = await aiService.getConversation(chatId);
      if (data && data.success) {
        setActiveChatId(data.chatId);
        setActiveTitle(data.title || 'Academic Study Session');
        setMessages(data.messages || []);
        setConversations((prev) =>
          prev.map((c) => ({
            ...c,
            active: c.chatId === chatId,
          }))
        );
      }
    } catch (err) {
      console.error('Failed to load conversation:', err);
    } finally {
      setLoading(false);
    }
  };

  // Delete conversation
  const handleDeleteConversation = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this study conversation?')) return;

    try {
      await aiService.deleteConversation(chatId);
      const updatedList = conversations.filter((c) => c.chatId !== chatId);
      setConversations(updatedList);

      if (chatId === activeChatId) {
        if (updatedList.length > 0) {
          handleSelectConversation(updatedList[0].chatId);
        } else {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  // New Chat
  const handleNewChat = async () => {
    if (loading || isStreaming) return;
    try {
      setLoading(true);
      const data = await aiService.newChat();
      if (data && data.success) {
        setActiveChatId(data.chatId);
        setActiveTitle(data.title || 'New Study Topic');
        setMessages(data.messages || []);
        const hist = await aiService.getChatHistory();
        if (hist.conversations) setConversations(hist.conversations);
      }
    } catch (err) {
      console.error('Failed to create new chat:', err);
    } finally {
      setLoading(false);
    }
  };

  // Clear Chat
  const handleClearChat = async () => {
    if (!window.confirm('Clear all messages in this study session?')) return;
    try {
      setLoading(true);
      const res = await aiService.clearChat(activeChatId);
      if (res && res.success) {
        setMessages(res.messages || []);
      }
    } catch (err) {
      console.error('Failed to clear chat:', err);
    } finally {
      setLoading(false);
    }
  };

  // Stop Generating
  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setLoading(false);
  };

  // Send message (Streaming with SSE)
  const handleSendMessage = async (overridePrompt?: string) => {
    const textToSend = (overridePrompt ?? inputVal).trim();
    if (!textToSend && !selectedFile) return;

    const currentFile = selectedFile;
    const currentPreview = previewUrl;

    // Optimistic student message
    const tempStudentMsg: ChatMessage = {
      messageId: `temp-${Date.now()}`,
      sender: 'student',
      text: textToSend,
      imageUrl: currentPreview || undefined,
      timestamp: new Date().toISOString(),
    };

    // Placeholder assistant message for live streaming
    const tempAiMsgId = `ai-stream-${Date.now()}`;
    const placeholderAiMsg: ChatMessage = {
      messageId: tempAiMsgId,
      sender: 'assistant',
      text: '',
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempStudentMsg, placeholderAiMsg]);
    setInputVal('');
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);
    setIsStreaming(true);

    const abortCtrl = new AbortController();
    abortControllerRef.current = abortCtrl;

    try {
      await aiService.streamMessage(
        {
          text: textToSend,
          image: currentFile,
          chatId: activeChatId || undefined,
        },
        {
          signal: abortCtrl.signal,
          onStart: (evt) => {
            if (evt.chatId) setActiveChatId(evt.chatId);
            if (evt.title) setActiveTitle(evt.title);
          },
          onChunk: (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.messageId === tempAiMsgId
                  ? { ...m, text: m.text + token }
                  : m
              )
            );
          },
          onDone: (evt) => {
            setIsStreaming(false);
            setLoading(false);
            if (evt.title) setActiveTitle(evt.title);
            if (evt.messages && evt.messages.length > 0) {
              setMessages(evt.messages);
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.messageId === tempAiMsgId ? { ...m, text: evt.fullText } : m
                )
              );
            }

            // Refresh sidebar conversation titles
            aiService.getChatHistory().then((h) => {
              if (h.conversations) setConversations(h.conversations);
            });
          },
          onError: (err) => {
            console.error('Streaming error callback:', err);
            setIsStreaming(false);
            setLoading(false);
            setMessages((prev) =>
              prev.map((m) =>
                m.messageId === tempAiMsgId
                  ? {
                      ...m,
                      text:
                        m.text ||
                        'Sorry, I encountered a temporary connection issue. Please check your network or click Retry below.',
                    }
                  : m
              )
            );
          },
        }
      );
    } catch (err: any) {
      if (abortCtrl.signal.aborted) {
        // Interrupted by Stop Generating - expected
        return;
      }
      console.warn('Fallback to standard request on stream error:', err.message);
      // Fallback to non-streaming if stream endpoint was unreachable
      try {
        const res = await aiService.sendMessage({
          text: textToSend,
          image: currentFile,
          chatId: activeChatId || undefined,
        });
        if (res && res.success) {
          setActiveChatId(res.chatId);
          if (res.title) setActiveTitle(res.title);
          setMessages(res.messages);
          aiService.getChatHistory().then((h) => {
            if (h.conversations) setConversations(h.conversations);
          });
        }
      } catch (postErr) {
        setMessages((prev) =>
          prev.map((m) =>
            m.messageId === tempAiMsgId
              ? {
                  ...m,
                  text: 'Sorry, I encountered a temporary connection issue. Please check your internet or click Retry below.',
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
        setLoading(false);
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  // Regenerate last response
  const handleRegenerate = async () => {
    if (loading || isStreaming) return;
    const lastStudent = [...messages].reverse().find((m) => m.sender === 'student');
    if (!lastStudent) return;

    // Drop last assistant message from display
    setMessages((prev) => {
      const copy = [...prev];
      if (copy.length > 0 && copy[copy.length - 1].sender !== 'student') {
        copy.pop();
      }
      return copy;
    });

    await handleSendMessage(lastStudent.text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Copy response
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Copy code snippet
  const handleCopyCode = (key: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIdx(key);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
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
    const cleanText = text.replace(/[*_#`$|]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Render formatted Markdown with Tables, Code Blocks, and Equations
  const renderFormattedText = (rawText: string, isMessageStreaming = false) => {
    const lines = rawText.split('\n');
    let inCodeBlock = false;
    let codeLanguage = '';
    let codeBuffer: string[] = [];
    const elements: React.ReactNode[] = [];

    let tableBuffer: string[] = [];

    const flushTable = (keyPrefix: string) => {
      if (tableBuffer.length < 2) {
        tableBuffer.forEach((tLine, tIdx) => {
          elements.push(<p key={`${keyPrefix}-raw-${tIdx}`}>{tLine}</p>);
        });
        tableBuffer = [];
        return;
      }

      const rows = tableBuffer
        .filter((row) => !row.match(/^\|\s*[-:]+[-| :]*\|$/)) // remove separator line
        .map((row) =>
          row
            .split('|')
            .map((c) => c.trim())
            .filter((c, i, a) => !(i === 0 && c === '') && !(i === a.length - 1 && c === ''))
        );

      if (rows.length > 0) {
        const headerRow = rows[0];
        const bodyRows = rows.slice(1);

        elements.push(
          <div key={`${keyPrefix}-table`} className={styles.tableContainer}>
            <table className={styles.markdownTable}>
              <thead>
                <tr>
                  {headerRow.map((cell, cIdx) => (
                    <th key={`th-${cIdx}`}>{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((bRow, rIdx) => (
                  <tr key={`tr-${rIdx}`}>
                    {bRow.map((bCell, cIdx) => (
                      <td key={`td-${rIdx}-${cIdx}`}>{bCell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      tableBuffer = [];
    };

    lines.forEach((line, idx) => {
      // Check for code blocks ```
      if (line.trim().startsWith('```')) {
        if (tableBuffer.length > 0) flushTable(`pre-code-${idx}`);
        if (inCodeBlock) {
          const codeString = codeBuffer.join('\n');
          const blockKey = `code-${idx}`;
          elements.push(
            <div key={blockKey} className={styles.codeBlock}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', color: '#94A3B8', fontSize: '0.74rem' }}>
                <span>{codeLanguage || 'Code'}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(blockKey, codeString)}
                  style={{ background: 'transparent', border: '1px solid #334155', color: '#CBD5E1', padding: '2px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.72rem' }}
                >
                  {copiedCodeIdx === blockKey ? '✓ Copied' : 'Copy Code'}
                </button>
              </div>
              <code>{codeString}</code>
            </div>
          );
          codeBuffer = [];
          codeLanguage = '';
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeLanguage = line.trim().replace(/^```/, '').trim();
        }
        return;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        return;
      }

      // Check for markdown table line
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        tableBuffer.push(line.trim());
        return;
      } else if (tableBuffer.length > 0) {
        flushTable(`mid-${idx}`);
      }

      // Heading ###
      if (line.trim().startsWith('### ') || line.trim().startsWith('## ')) {
        const cleanHeading = line.replace(/^#{2,3}\s+/, '');
        elements.push(<h4 key={`h-${idx}`}>{cleanHeading}</h4>);
        return;
      }

      // Bold **text** & inline code `code`
      const boldParts = line.split(/(\*\*[^*]+\*\*)/g);
      const lineElements: React.ReactNode[] = boldParts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
        }
        const codeParts = part.split(/(`[^`]+`)/g);
        return codeParts.map((cPart, cIdx) => {
          if (cPart.startsWith('`') && cPart.endsWith('`')) {
            return <code key={`${pIdx}-${cIdx}`}>{cPart.slice(1, -1)}</code>;
          }
          return cPart;
        });
      });

      if (line.trim().startsWith('•') || line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        elements.push(
          <div key={`li-${idx}`} style={{ display: 'flex', gap: '8px', margin: '4px 0' }}>
            <span style={{ color: '#7C18D4', fontWeight: 'bold' }}>•</span>
            <div>{lineElements}</div>
          </div>
        );
      } else if (line.trim() === '') {
        elements.push(<div key={`br-${idx}`} style={{ height: '8px' }} />);
      } else {
        elements.push(
          <p key={`p-${idx}`} style={{ margin: '0 0 8px 0' }}>
            {lineElements}
          </p>
        );
      }
    });

    if (tableBuffer.length > 0) {
      flushTable('tail-table');
    }

    if (inCodeBlock && codeBuffer.length > 0) {
      elements.push(
        <div key="code-tail" className={styles.codeBlock}>
          <code>{codeBuffer.join('\n')}</code>
        </div>
      );
    }

    if (isMessageStreaming) {
      elements.push(<span key="streaming-cursor" className={styles.streamingCursor} />);
    }

    return elements;
  };

  const formatTimestamp = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className={styles.pageContainer}>
      {/* ─────────── LEFT PANEL: CONVERSATION SESSIONS ─────────── */}
      <aside className={styles.chatSidebar}>
        <div className={styles.sidebarHeader}>
          <button className={styles.newChatBtn} onClick={handleNewChat} disabled={loading || isStreaming}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>+ New Study Chat</span>
          </button>
          <div className={styles.sidebarTitleRow}>
            <span>Study Sessions</span>
            <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{conversations.length}</span>
          </div>
        </div>

        <div className={styles.conversationList}>
          {conversations.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '20px 10px', color: '#94A3B8', fontSize: '0.78rem' }}>
              No previous study sessions. Start your first discussion above!
            </p>
          ) : (
            conversations.map((c) => {
              const isActive = c.chatId === activeChatId;
              return (
                <div
                  key={c.chatId}
                  className={`${styles.conversationItem} ${isActive ? styles.conversationItemActive : ''}`}
                  onClick={() => handleSelectConversation(c.chatId)}
                >
                  <div className={styles.convMeta}>
                    <div className={styles.convTitle}>{c.title || 'Academic Q&A'}</div>
                    <div className={styles.convTime}>
                      {c.messageCount} messages &bull; {new Date(c.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                  <button
                    className={styles.deleteConvBtn}
                    onClick={(e) => handleDeleteConversation(e, c.chatId)}
                    title="Delete session"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* ─────────── MAIN CHAT AREA ─────────── */}
      <main className={styles.chatMain}>
        {/* Header */}
        <div className={styles.mainHeader}>
          <div className={styles.headerTitleCol}>
            <h3>
              <span>🎓</span> {activeTitle}
            </h3>
            <div className={styles.headerTags}>
              <span className={styles.studentBadge}>
                {studentContext.department} &bull; {studentContext.academicYear}
              </span>
              <span className={styles.aiBadge}>
                <div className={styles.aiDot} />
                <span>Gemini 3.5 Flash Streaming</span>
              </span>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button className={styles.headerActionBtn} onClick={handleClearChat} title="Clear messages">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              </svg>
              Clear
            </button>
            <button className={styles.headerActionBtn} onClick={handleNewChat} title="Start fresh session">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New Chat
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className={styles.messagesContainer}>
          {messages.length === 0 ? (
            <div className={styles.welcomeScreen}>
              <div className={styles.welcomeIcon}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              </div>
              <h2>ELARIS AI – Academic Study Assistant</h2>
              <p>
                Ask anything in English or Tanglish: step-by-step math derivations, Python/Java coding, science explanations, literary comparisons, or ELARIS platform guidance.
              </p>
              <div className={styles.suggestionGrid}>
                {ACADEMIC_SUGGESTIONS.map((sug, i) => (
                  <div
                    key={i}
                    className={styles.suggestionCard}
                    onClick={() => handleSendMessage(sug.query)}
                  >
                    <div className={styles.cardCategory}>{sug.category}</div>
                    <div className={styles.cardQuery}>{sug.query}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isStudent = msg.sender === 'student';
              const isLatestAssistant =
                !isStudent && index === messages.length - 1;
              const isMsgStreaming = isLatestAssistant && isStreaming;

              return (
                <div
                  key={msg.messageId || `msg-${index}`}
                  className={`${styles.messageRow} ${
                    isStudent ? styles.studentRow : styles.assistantRow
                  }`}
                >
                  <div className={`${styles.avatar} ${isStudent ? styles.studentAvatar : styles.assistantAvatar}`}>
                    {isStudent ? 'S' : '✦'}
                  </div>

                  <div className={styles.bubbleCol}>
                    {msg.imageUrl && (
                      <img src={msg.imageUrl} alt="Attached Diagram" className={styles.messageImage} />
                    )}
                    <div className={isStudent ? styles.studentBubble : styles.assistantBubble}>
                      {isStudent
                        ? msg.text
                        : renderFormattedText(msg.text, isMsgStreaming)}
                    </div>

                    {!isStudent && !isMsgStreaming && (
                      <div className={styles.assistantToolbar}>
                        <button
                          className={styles.actionBtn}
                          onClick={() => handleCopy(msg.messageId, msg.text)}
                          title="Copy response to clipboard"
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
                          className={styles.actionBtn}
                          onClick={() => handleSpeak(msg.messageId, msg.text)}
                          title="Listen to answer"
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

                        {/* Regenerate button for latest assistant message */}
                        {isLatestAssistant && (
                          <button
                            className={styles.actionBtn}
                            onClick={handleRegenerate}
                            title="Regenerate this response"
                            disabled={loading || isStreaming}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M23 4v6h-6M1 20v-6h6" />
                              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                            </svg>
                            Regenerate
                          </button>
                        )}
                      </div>
                    )}

                    <span className={styles.timestamp}>{formatTimestamp(msg.timestamp)}</span>
                  </div>
                </div>
              );
            })
          )}

          {loading && !isStreaming && (
            <div className={styles.typingContainer}>
              <div className={styles.typingDot} />
              <div className={styles.typingDot} />
              <div className={styles.typingDot} />
              <span style={{ fontSize: '0.82rem', color: '#7C18D4', fontWeight: 600, marginLeft: '6px' }}>
                ELARIS AI is synthesizing your response...
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Multimodal Preview Bar */}
        {previewUrl && (
          <div className={styles.previewBar}>
            <div className={styles.previewThumb}>
              <img src={previewUrl} alt="Thumbnail preview" />
              <div className={styles.previewDetails}>
                <span className={styles.previewName}>{selectedFile?.name}</span>
                <span className={styles.previewSize}>
                  {selectedFile?.size ? (selectedFile.size / 1024).toFixed(1) + ' KB' : ''} &bull; Ready for Gemini analysis
                </span>
              </div>
            </div>
            <button className={styles.removeBtn} onClick={removeSelectedFile} title="Remove image">
              ✕
            </button>
          </div>
        )}

        {/* Stop Generating Button */}
        {isStreaming && (
          <div className={styles.stopGeneratingBar}>
            <button className={styles.stopGeneratingBtn} onClick={handleStopGenerating} title="Stop AI response generation">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="5" y="5" width="14" height="14" rx="2" />
              </svg>
              Stop Generating
            </button>
          </div>
        )}

        {/* Input Controls */}
        <div className={styles.inputArea}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/png,image/jpeg,image/webp"
            style={{ display: 'none' }}
          />

          {/* Attach Image Button */}
          <button
            className={styles.iconBtn}
            onClick={() => fileInputRef.current?.click()}
            title="Upload textbook diagram or formula"
            disabled={loading || isStreaming}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </button>

          {/* Microphone Voice Button */}
          <button
            className={`${styles.iconBtn} ${isRecording ? styles.micActive : ''}`}
            onClick={toggleRecording}
            title={isRecording ? 'Listening... click to send' : 'Voice input (English / Tamil)'}
            disabled={loading || isStreaming}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
            placeholder="Ask an academic, coding, or platform doubt (English, Tamil, Tanglish)..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading || isStreaming}
          />

          {/* Send Button */}
          <button
            className={styles.sendBtn}
            onClick={() => handleSendMessage()}
            disabled={loading || isStreaming || (!inputVal.trim() && !selectedFile)}
            title="Send"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </main>
    </div>
  );
};

export default StudentAiAssistantPage;
