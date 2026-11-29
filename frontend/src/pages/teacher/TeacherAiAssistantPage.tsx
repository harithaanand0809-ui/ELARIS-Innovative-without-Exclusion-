import React, { useState, useEffect, useRef } from 'react';
import teacherAiService, { TeacherChatMessage, TeacherConversationSummary } from '../../services/teacherAiService';
import styles from './TeacherAiAssistantPage.module.css';

const SUGGESTED_TOPICS = [
  {
    category: '📚 Lesson Planning',
    prompt: 'Prepare a 45-minute structured lesson plan for Graph Traversal (BFS & DFS) with interactive activities.',
  },
  {
    category: '📝 Assessment & MCQs',
    prompt: 'Generate 5 multiple choice questions on Dijkstra\'s Algorithm with explanations and answer key.',
  },
  {
    category: '📊 Remedial Strategies',
    prompt: 'Suggest remedial exercises and teaching strategies for students struggling with Recursion and Backtracking.',
  },
  {
    category: '📖 Study Materials',
    prompt: 'Draft high-yield revision summary notes on Database Normalization (1NF, 2NF, 3NF, BCNF) for student review.',
  },
];

export const TeacherAiAssistantPage: React.FC = () => {
  const [conversations, setConversations] = useState<TeacherConversationSummary[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [activeTitle, setActiveTitle] = useState<string>('Teaching & Classroom Session');
  const [teacherContext, setTeacherContext] = useState<{
    name: string;
    department: string;
    email: string;
  }>({
    name: 'Teacher',
    department: 'Computer Science and Engineering',
    email: '',
  });

  const [messages, setMessages] = useState<TeacherChatMessage[]>([]);
  const [inputVal, setInputVal] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const loadInitialHistory = async () => {
    try {
      setLoading(true);
      const data = await teacherAiService.getChatHistory();
      if (data && data.success) {
        setActiveChatId(data.chatId);
        setActiveTitle(data.title || 'Teaching & Classroom Session');
        setMessages(data.messages || []);
        setConversations(data.conversations || []);
        if (data.teacherContext) {
          setTeacherContext(data.teacherContext);
        }
      }
    } catch (err) {
      console.error('Failed to load initial teacher chat history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialHistory();
  }, []);

  const handleSelectConversation = async (chatId: string) => {
    if (chatId === activeChatId || loading) return;
    try {
      setLoading(true);
      const data = await teacherAiService.getConversation(chatId);
      if (data && data.success) {
        setActiveChatId(data.chatId);
        setActiveTitle(data.title);
        setMessages(data.messages || []);
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error('Failed to switch conversation:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      setLoading(true);
      const res = await teacherAiService.newChat();
      if (res && res.success) {
        setActiveChatId(res.chatId);
        setActiveTitle(res.title);
        setMessages(res.messages || []);
        setConversations(res.conversations || []);
      }
    } catch (err) {
      console.error('Failed to start new chat:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = async () => {
    if (!window.confirm('Clear all messages in this teaching session?')) return;
    try {
      setLoading(true);
      const res = await teacherAiService.clearChat(activeChatId);
      if (res && res.success) {
        setMessages(res.messages || []);
      }
    } catch (err) {
      console.error('Failed to clear chat:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await teacherAiService.deleteConversation(chatId);
      loadInitialHistory();
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  const handleSendMessage = async (overridePrompt?: string) => {
    const textToSend = (overridePrompt ?? inputVal).trim();
    if (!textToSend || loading) return;

    const tempMsg: TeacherChatMessage = {
      messageId: `temp-${Date.now()}`,
      sender: 'teacher',
      text: textToSend,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, tempMsg]);
    setInputVal('');
    setLoading(true);

    try {
      const res = await teacherAiService.sendMessage({
        text: textToSend,
        chatId: activeChatId,
      });

      if (res && res.success) {
        setMessages(res.messages || []);
        if (res.title) setActiveTitle(res.title);
        if (res.chatId) setActiveChatId(res.chatId);
        // Refresh conversations list to update titles/timestamps
        const hist = await teacherAiService.getChatHistory();
        if (hist && hist.conversations) {
          setConversations(hist.conversations);
        }
      }
    } catch (err) {
      console.error('Error in handleSendMessage:', err);
      const errorMsg: TeacherChatMessage = {
        messageId: `err-${Date.now()}`,
        sender: 'ai',
        text: 'Sorry, I encountered an error connecting to the AI assistant. Please try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatInlineMarkdown = (text: string) => {
    const cleanMath = text.replace(/\$([^$]+)\$/g, '$1');
    const parts = cleanMath.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i} className={styles.inlineCode}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  const renderFormattedText = (rawText: string) => {
    const lines = rawText.split('\n');
    const elements: React.ReactNode[] = [];
    let inCode = false;
    let codeBuffer: string[] = [];

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('```')) {
        if (inCode) {
          elements.push(
            <pre key={`code-${idx}`} className={styles.codeBlock}>
              <code>{codeBuffer.join('\n')}</code>
            </pre>
          );
          codeBuffer = [];
          inCode = false;
        } else {
          inCode = true;
        }
        return;
      }

      if (inCode) {
        codeBuffer.push(line);
        return;
      }

      if (trimmed.startsWith('#### ') || trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
        const cleanHeading = trimmed.replace(/^#{1,4}\s+/, '');
        elements.push(
          <h4 key={`h-${idx}`}>{formatInlineMarkdown(cleanHeading)}</h4>
        );
        return;
      }

      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const itemText = trimmed.replace(/^[-*]\s+/, '');
        elements.push(
          <li key={`li-${idx}`}>{formatInlineMarkdown(itemText)}</li>
        );
        return;
      }

      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        elements.push(
          <div key={`num-${idx}`} style={{ margin: '4px 0 4px 12px' }}>
            <strong>{numMatch[1]}.</strong> {formatInlineMarkdown(numMatch[2])}
          </div>
        );
        return;
      }

      if (trimmed.length === 0) {
        elements.push(<div key={`br-${idx}`} style={{ height: '6px' }} />);
        return;
      }

      elements.push(
        <p key={`p-${idx}`}>{formatInlineMarkdown(line)}</p>
      );
    });

    if (inCode && codeBuffer.length > 0) {
      elements.push(
        <pre key="code-tail" className={styles.codeBlock}>
          <code>{codeBuffer.join('\n')}</code>
        </pre>
      );
    }

    return elements;
  };

  return (
    <div className={styles.pageContainer}>
      {/* Left Sidebar - Chat History */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <div className={styles.brandBadge}>
            <div className={styles.brandIcon}>✨</div>
            <div className={styles.brandText}>
              <h2>Ask ELARIS AI</h2>
              <span>Teacher Teaching Hub</span>
            </div>
          </div>
          <button className={styles.newChatBtn} onClick={handleNewChat} disabled={loading}>
            <span>+</span>
            <span>New Session</span>
          </button>
        </div>

        <div className={styles.conversationsList}>
          {conversations.map(c => (
            <div
              key={c.chatId}
              className={`${styles.conversationItem} ${c.chatId === activeChatId ? styles.conversationItemActive : ''}`}
              onClick={() => handleSelectConversation(c.chatId)}
            >
              <div className={styles.itemMain}>
                <div className={styles.itemTitle}>{c.title || 'Teaching Session'}</div>
                <div className={styles.itemSub}>
                  {new Date(c.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} • {c.messageCount} msgs
                </div>
              </div>
              {conversations.length > 1 && (
                <button
                  className={styles.deleteItemBtn}
                  onClick={e => handleDeleteConversation(e, c.chatId)}
                  title="Delete Session"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      </aside>

      {/* Main Chat Section */}
      <section className={styles.mainChat}>
        {/* Top Banner */}
        <div className={styles.topBanner}>
          <div className={styles.bannerLeft}>
            <h1>{activeTitle}</h1>
            <p>Your intelligent teaching assistant — plan lessons, clarify doubts, create assessments, and support your students.</p>
          </div>
          <div className={styles.bannerRight}>
            <div className={styles.contextPill}>
              <span>👩‍🏫</span>
              <span>{teacherContext.name}</span>
            </div>
            <button className={styles.clearBtn} onClick={handleClearChat} disabled={loading}>
              Clear Chat
            </button>
          </div>
        </div>

        {/* Suggested Quick Cards */}
        {messages.length <= 1 && (
          <div className={styles.suggestionsContainer}>
            {SUGGESTED_TOPICS.map((st, idx) => (
              <div
                key={idx}
                className={styles.suggestionCard}
                onClick={() => handleSendMessage(st.prompt)}
              >
                <div className={styles.cardHeader}>{st.category}</div>
                <div className={styles.cardPrompt}>{st.prompt}</div>
              </div>
            ))}
          </div>
        )}

        {/* Messages List */}
        <div className={styles.chatMessages}>
          {messages.map((m, idx) => {
            const isTeacher = m.sender === 'teacher';
            return (
              <div
                key={m.messageId || idx}
                className={`${styles.messageRow} ${isTeacher ? styles.messageRowTeacher : styles.messageRowAi}`}
              >
                <div className={`${styles.avatar} ${isTeacher ? styles.teacherAvatar : styles.aiAvatar}`}>
                  {isTeacher ? '👩‍🏫' : '✨'}
                </div>
                <div className={`${styles.bubble} ${isTeacher ? styles.teacherBubble : styles.aiBubble}`}>
                  {isTeacher ? (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                  ) : (
                    <div>{renderFormattedText(m.text)}</div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    <div className={styles.timestamp}>
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {!isTeacher && (
                      <button
                        onClick={() => handleCopy(m.text, m.messageId)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#7C18D4',
                          cursor: 'pointer',
                          fontSize: '0.74rem',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        {copiedId === m.messageId ? '✓ Copied' : 'Copy Response'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className={`${styles.messageRow} ${styles.messageRowAi}`}>
              <div className={`${styles.avatar} ${styles.aiAvatar}`}>✨</div>
              <div className={`${styles.bubble} ${styles.aiBubble}`}>
                <div className={styles.typingIndicator}>
                  <div className={styles.typingDot} />
                  <div className={styles.typingDot} />
                  <div className={styles.typingDot} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className={styles.inputContainer}>
          <div className={styles.inputCard}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              placeholder="Ask anything: 'Prepare a 45-min lesson plan', 'Draft 5 MCQs on Dijkstra', 'Remedial plan for failing students'..."
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              disabled={loading}
            />
            <div className={styles.inputControls}>
              <span className={styles.inputTip}>
                Press Enter to send, Shift + Enter for new line • Powered by Gemini AI
              </span>
              <button
                className={styles.sendButton}
                onClick={() => handleSendMessage()}
                disabled={loading || !inputVal.trim()}
              >
                <span>Send</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TeacherAiAssistantPage;
