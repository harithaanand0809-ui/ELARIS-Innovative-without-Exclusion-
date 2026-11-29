import React, { useState, useEffect, useRef } from 'react';
import teacherAiService, { TeacherChatMessage } from '../../services/teacherAiService';
import styles from './TeacherAiChatModal.module.css';

interface TeacherAiChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
}

const QUICK_PROMPTS = [
  { label: '📋 Lesson Plan', prompt: 'Prepare a 45-minute lesson plan for Graph Traversal (BFS & DFS).' },
  { label: '📝 Create 5 MCQs', prompt: 'Create 5 multiple choice questions on Dijkstra\'s Algorithm with explanations and answer key.' },
  { label: '📊 Remedial Plan', prompt: 'Suggest remedial exercises and teaching strategies for students scoring below 60%.' },
  { label: '💡 Class Activity', prompt: 'Design an interactive 15-minute hands-on classroom coding activity for Binary Trees.' },
  { label: '📖 Revision Notes', prompt: 'Draft a quick revision summary of SQL Joins and Normalization for classroom review.' },
];

export const TeacherAiChatModal: React.FC<TeacherAiChatModalProps> = ({
  isOpen,
  onClose,
  initialPrompt,
}) => {
  const [messages, setMessages] = useState<TeacherChatMessage[]>([]);
  const [inputVal, setInputVal] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [activeTitle, setActiveTitle] = useState<string>('Teaching & Classroom Session');
  const [teacherName, setTeacherName] = useState<string>('Teacher');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, loading, isOpen]);

  // Load chat history
  const loadHistory = async () => {
    try {
      const data = await teacherAiService.getChatHistory();
      if (data && data.success) {
        setActiveChatId(data.chatId);
        setActiveTitle(data.title || 'Teaching & Classroom Session');
        setMessages(data.messages || []);
        if (data.teacherContext?.name) {
          setTeacherName(data.teacherContext.name);
        }
      }
    } catch (err) {
      console.warn('Failed to load teacher chat history:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      handleSendMessage(initialPrompt);
    }
  }, [isOpen, initialPrompt]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputVal).trim();
    if (!text || loading) return;

    const tempMsg: TeacherChatMessage = {
      messageId: `temp-${Date.now()}`,
      sender: 'teacher',
      text,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, tempMsg]);
    setInputVal('');
    setLoading(true);

    try {
      const res = await teacherAiService.sendMessage({
        text,
        chatId: activeChatId,
      });

      if (res && res.success) {
        setMessages(res.messages || []);
        if (res.title) setActiveTitle(res.title);
        if (res.chatId) setActiveChatId(res.chatId);
      }
    } catch (err: any) {
      console.error('Failed to send teacher AI message:', err);
      const errorMsg: TeacherChatMessage = {
        messageId: `err-${Date.now()}`,
        sender: 'ai',
        text: 'Sorry, I encountered an error connecting to the AI assistant. Please check your network or try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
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

  // Render text with simple markdown formatting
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

  if (!isOpen) return null;

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modalContainer} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.aiIconWrapper}>
              <span>✨</span>
            </div>
            <div className={styles.headerInfo}>
              <h3>
                Ask ELARIS AI
                <span className={styles.badge}>Teacher Edition</span>
              </h3>
              <p>Assistant for {teacherName} • Context-Aware</p>
            </div>
          </div>
          <div className={styles.headerActions}>
            <button
              className={styles.actionBtn}
              onClick={handleNewChat}
              title="Start New Session"
            >
              + New
            </button>
            <button
              className={styles.actionBtn}
              onClick={handleClearChat}
              title="Clear Current Session"
            >
              Clear
            </button>
            <button
              className={styles.closeBtn}
              onClick={onClose}
              title="Close Assistant"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Quick Prompts Bar */}
        <div className={styles.quickPrompts}>
          {QUICK_PROMPTS.map((qp, idx) => (
            <button
              key={idx}
              className={styles.promptChip}
              onClick={() => handleSendMessage(qp.prompt)}
              disabled={loading}
            >
              {qp.label}
            </button>
          ))}
        </div>

        {/* Messages List */}
        <div className={styles.messagesContainer}>
          {messages.map((m, idx) => {
            const isUser = m.sender === 'teacher';
            return (
              <div
                key={m.messageId || idx}
                className={`${styles.messageRow} ${isUser ? styles.messageRowUser : styles.messageRowAi}`}
              >
                <div className={`${styles.avatar} ${isUser ? styles.userAvatar : styles.aiAvatar}`}>
                  {isUser ? '👩‍🏫' : '✨'}
                </div>
                <div className={`${styles.bubble} ${isUser ? styles.userBubble : styles.aiBubble}`}>
                  {isUser ? (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                  ) : (
                    <div>{renderFormattedText(m.text)}</div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    <div className={styles.timestamp}>
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {!isUser && (
                      <button
                        onClick={() => handleCopy(m.text, m.messageId)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#7C18D4',
                          cursor: 'pointer',
                          fontSize: '0.72rem',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        {copiedId === m.messageId ? '✓ Copied' : 'Copy'}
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

        {/* Footer & Input */}
        <div className={styles.footer}>
          <div className={styles.inputWrapper}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              placeholder="Ask about lesson plans, assessments, exercises..."
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={loading}
            />
            <button
              className={styles.sendBtn}
              onClick={() => handleSendMessage()}
              disabled={loading || !inputVal.trim()}
              title="Send Message"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </div>
          <div className={styles.footerNote}>
            Powered by Gemini • Advisory only • Use portal controls for database changes
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherAiChatModal;
