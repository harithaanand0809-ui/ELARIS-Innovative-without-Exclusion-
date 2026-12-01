import React, { useState, useEffect, useRef } from 'react';
import styles from './DoubtClearingPage.module.css';
import {
  doubtClearingService,
  TeacherOption,
  DoubtConversation,
} from '../../services/doubtClearingService';

export const DoubtClearingPage: React.FC = () => {
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [conversations, setConversations] = useState<DoubtConversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<DoubtConversation | null>(null);
  const [filter, setFilter] = useState<'all' | 'awaiting' | 'replied' | 'resolved'>('all');

  // Form State
  const [subject, setSubject] = useState('Computer Science');
  const [customSubject, setCustomSubject] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formAlert, setFormAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal / Thread State
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [resolving, setResolving] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [teacherList, convList] = await Promise.all([
        doubtClearingService.getTeachers(),
        doubtClearingService.getStudentDoubts(),
      ]);
      setTeachers(teacherList);
      if (teacherList.length > 0 && !teacherId) {
        setTeacherId(teacherList[0].userId);
      }
      setConversations(convList);
    } catch (err) {
      console.error('Error loading doubt data:', err);
    }
  };

  const handleCreateDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setFormAlert({ type: 'error', text: 'Please fill in both the doubt title and question.' });
      return;
    }

    setSubmitting(true);
    setFormAlert(null);

    const chosenSubject = subject === 'Other' && customSubject.trim() ? customSubject.trim() : subject;
    const res = await doubtClearingService.createDoubt({
      teacherId,
      subject: chosenSubject,
      title: title.trim(),
      message: message.trim(),
    });

    setSubmitting(false);

    if (res.success && res.conversation) {
      setFormAlert({
        type: 'success',
        text: 'Your doubt has been forwarded to the teacher! You will receive a notification when they reply.',
      });
      setTitle('');
      setMessage('');
      setCustomSubject('');
      // Prepend or refresh conversations
      setConversations((prev) => [res.conversation!, ...prev.filter((c) => c.id !== res.conversation!.id)]);
    } else {
      setFormAlert({
        type: 'error',
        text: res.error || 'Failed to submit doubt. Please try again.',
      });
    }
  };

  const handleOpenConversation = async (conv: DoubtConversation) => {
    setSelectedConversation(conv);
    setReplyText('');
    // Refresh conversation data from server (marks as read for student)
    const freshConv = await doubtClearingService.getDoubtById(conv.id);
    if (freshConv) {
      setSelectedConversation(freshConv);
      setConversations((prev) => prev.map((c) => (c.id === freshConv.id ? freshConv : c)));
    }
  };

  useEffect(() => {
    if (selectedConversation && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConversation?.messages]);

  const handleSendReply = async () => {
    if (!selectedConversation || !replyText.trim()) return;

    setSendingReply(true);
    const res = await doubtClearingService.sendReply(selectedConversation.id, replyText.trim());
    setSendingReply(false);

    if (res.success && res.conversation) {
      setSelectedConversation(res.conversation);
      setReplyText('');
      setConversations((prev) => prev.map((c) => (c.id === res.conversation!.id ? res.conversation! : c)));
    } else {
      alert(res.error || 'Failed to send reply');
    }
  };

  const handleResolve = async () => {
    if (!selectedConversation) return;

    setResolving(true);
    const res = await doubtClearingService.resolveDoubt(selectedConversation.id);
    setResolving(false);

    if (res.success && res.conversation) {
      setSelectedConversation(res.conversation);
      setConversations((prev) => prev.map((c) => (c.id === res.conversation!.id ? res.conversation! : c)));
    } else {
      alert(res.error || 'Failed to resolve doubt');
    }
  };

  // Filtered conversations
  const filteredConversations = conversations.filter((c) => {
    if (filter === 'awaiting') return c.status === 'Awaiting Teacher Reply' || c.status === 'Sent';
    if (filter === 'replied') return c.status === 'Replied';
    if (filter === 'resolved') return c.status === 'Resolved';
    return true;
  });

  // Stats
  const totalCount = conversations.length;
  const awaitingCount = conversations.filter((c) => c.status === 'Awaiting Teacher Reply' || c.status === 'Sent').length;
  const repliedCount = conversations.filter((c) => c.status === 'Replied').length;
  const resolvedCount = conversations.filter((c) => c.status === 'Resolved').length;

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Doubt Clearing</h1>
        <p className={styles.subtitle}>Have a question? Send your doubt to a teacher and get guidance.</p>
      </div>

      {/* Summary Stats Cards */}
      <div className={styles.statsBar}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>❓</div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{totalCount}</span>
            <span className={styles.statLabel}>Total Doubts</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: '#FFF7ED', color: '#EA580C' }}>⏳</div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{awaitingCount}</span>
            <span className={styles.statLabel}>Awaiting Reply</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: '#ECFDF5', color: '#059669' }}>💬</div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{repliedCount}</span>
            <span className={styles.statLabel}>Teacher Replied</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: '#F1F5F9', color: '#475569' }}>✅</div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{resolvedCount}</span>
            <span className={styles.statLabel}>Resolved</span>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className={styles.mainGrid}>
        {/* Form: Ask Your Doubt */}
        <div className={styles.formCard}>
          <div className={styles.formHeader}>
            <div className={styles.formHeaderIcon}>✍️</div>
            <h2 className={styles.formTitle}>Ask Your Doubt</h2>
          </div>

          {formAlert && (
            <div
              className={`${styles.alertBox} ${
                formAlert.type === 'success' ? styles.alertSuccess : styles.alertError
              }`}
            >
              <span>{formAlert.type === 'success' ? '✓' : '⚠️'}</span>
              <span>{formAlert.text}</span>
            </div>
          )}

          <form onSubmit={handleCreateDoubt}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Subject</label>
              <select
                className={styles.formSelect}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="Computer Science">Computer Science & Programming</option>
                <option value="Mathematics">Mathematics & Statistics</option>
                <option value="Physics">Physics & Applied Sciences</option>
                <option value="Electronics">Electrical & Electronics</option>
                <option value="Data Structures">Data Structures & Algorithms</option>
                <option value="Database Systems">Database Systems & SQL</option>
                <option value="General Academics">General Academics</option>
                <option value="Other">Other Subject...</option>
              </select>
            </div>

            {subject === 'Other' && (
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Specify Subject</label>
                <input
                  type="text"
                  className={styles.formInput}
                  placeholder="Enter subject name..."
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                />
              </div>
            )}

            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Select Teacher (Optional)</label>
              <select
                className={styles.formSelect}
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                {teachers.map((t) => (
                  <option key={t.userId} value={t.userId}>
                    {t.name} {t.department ? `(${t.department})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Doubt Title</label>
              <input
                type="text"
                className={styles.formInput}
                placeholder="e.g., Clarification on Tree Traversal Base Case"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Type Your Question</label>
              <textarea
                className={styles.formTextarea}
                placeholder="Explain what concept you are studying, what you understood, and exactly where you have a doubt..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={submitting}
            >
              {submitting ? 'Sending Question...' : 'Send Message ✉️'}
            </button>
          </form>
        </div>

        {/* List: My Doubt Conversations */}
        <div className={styles.conversationsCard}>
          <div className={styles.conversationsHeader}>
            <h2 className={styles.conversationsTitle}>My Doubt Conversations</h2>
            <div className={styles.filterTabs}>
              <button
                type="button"
                className={`${styles.filterTab} ${filter === 'all' ? styles.filterTabActive : ''}`}
                onClick={() => setFilter('all')}
              >
                All ({totalCount})
              </button>
              <button
                type="button"
                className={`${styles.filterTab} ${filter === 'awaiting' ? styles.filterTabActive : ''}`}
                onClick={() => setFilter('awaiting')}
              >
                Awaiting Reply ({awaitingCount})
              </button>
              <button
                type="button"
                className={`${styles.filterTab} ${filter === 'replied' ? styles.filterTabActive : ''}`}
                onClick={() => setFilter('replied')}
              >
                Replied ({repliedCount})
              </button>
              <button
                type="button"
                className={`${styles.filterTab} ${filter === 'resolved' ? styles.filterTabActive : ''}`}
                onClick={() => setFilter('resolved')}
              >
                Resolved ({resolvedCount})
              </button>
            </div>
          </div>

          {filteredConversations.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>💬</span>
              <h3>No Doubt Conversations Found</h3>
              <p>
                {filter === 'all'
                  ? "You haven't asked any doubts yet. Use the form on the left to ask your first question!"
                  : `No conversations in '${filter}' status.`}
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const statusClass =
                conv.status === 'Replied'
                  ? styles.statusReplied
                  : conv.status === 'Resolved'
                  ? styles.statusResolved
                  : conv.status === 'Awaiting Teacher Reply'
                  ? styles.statusAwaiting
                  : styles.statusSent;

              const isUnread = conv.unreadByStudent;

              return (
                <div
                  key={conv.id}
                  className={`${styles.conversationItem} ${isUnread ? styles.conversationItemUnread : ''}`}
                  onClick={() => handleOpenConversation(conv)}
                >
                  <div className={styles.convTopRow}>
                    <div>
                      <h3 className={styles.convTitle}>{conv.title}</h3>
                      <div className={styles.convMeta}>
                        <span className={styles.badgeSubject}>{conv.subject}</span>
                        <span>•</span>
                        <span className={styles.teacherTag}>
                          👨‍🏫 {conv.teacherName}
                        </span>
                      </div>
                    </div>
                    <span className={`${styles.badgeStatus} ${statusClass}`}>
                      {conv.status === 'Replied' && '✓ Teacher Replied'}
                      {conv.status === 'Resolved' && '✅ Resolved'}
                      {conv.status === 'Awaiting Teacher Reply' && '⏳ Awaiting Reply'}
                      {conv.status === 'Sent' && '📬 Sent'}
                    </span>
                  </div>

                  <p className={styles.convSnippet}>
                    {conv.lastSenderRole === 'teacher' ? (
                      <strong>Teacher: </strong>
                    ) : (
                      <strong>You: </strong>
                    )}
                    {conv.lastMessage || (conv.messages && conv.messages[0]?.text) || 'No messages yet.'}
                  </p>

                  <div className={styles.convBottomRow}>
                    <span>Updated: {new Date(conv.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    <button type="button" className={styles.viewThreadBtn}>
                      View Conversation ({conv.messages?.length || 1} msg) →
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Interactive Conversation Thread Modal */}
      {selectedConversation && (
        <div className={styles.modalOverlay} onClick={() => setSelectedConversation(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderDetails}>
                <h2>{selectedConversation.title}</h2>
                <div className={styles.convMeta}>
                  <span className={styles.badgeSubject}>{selectedConversation.subject}</span>
                  <span>•</span>
                  <span>Teacher: <strong>{selectedConversation.teacherName}</strong></span>
                  <span>•</span>
                  <span
                    className={`${styles.badgeStatus} ${
                      selectedConversation.status === 'Replied'
                        ? styles.statusReplied
                        : selectedConversation.status === 'Resolved'
                        ? styles.statusResolved
                        : selectedConversation.status === 'Awaiting Teacher Reply'
                        ? styles.statusAwaiting
                        : styles.statusSent
                    }`}
                  >
                    {selectedConversation.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setSelectedConversation(null)}
              >
                ✕
              </button>
            </div>

            {/* Messages Thread */}
            <div className={styles.threadMessagesContainer}>
              {selectedConversation.messages?.map((msg) => {
                const isStudent = msg.senderRole === 'student';
                return (
                  <div
                    key={msg.messageId}
                    className={`${styles.messageBubble} ${
                      isStudent ? styles.messageStudent : styles.messageTeacher
                    }`}
                  >
                    <div className={styles.messageSender}>
                      {isStudent ? '🙋 You (Returning Learner)' : `👨‍🏫 ${msg.senderName} (Faculty)`}
                    </div>
                    <div className={styles.messageText}>{msg.text}</div>
                    <div className={styles.messageTime}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {' · '}
                      {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Reply and Actions Box */}
            <div className={styles.modalReplyBox}>
              {selectedConversation.status === 'Resolved' ? (
                <div style={{ marginBottom: '12px' }}>
                  <div className={styles.resolvedNotice}>
                    <span>✅</span>
                    <span>This doubt has been marked as <strong>Resolved</strong>. You can ask follow-ups below if you need more clarification.</span>
                  </div>
                </div>
              ) : null}

              <textarea
                className={styles.modalReplyInput}
                placeholder="Type your follow-up question or clarification for the teacher..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    handleSendReply();
                  }
                }}
              />

              <div className={styles.modalFooterActions}>
                {selectedConversation.status !== 'Resolved' ? (
                  <button
                    type="button"
                    className={styles.resolveBtn}
                    onClick={handleResolve}
                    disabled={resolving}
                  >
                    {resolving ? 'Marking...' : '✓ Mark as Resolved'}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.84rem', color: '#64748B' }}>Doubt Resolved</span>
                )}

                <button
                  type="button"
                  className={styles.sendReplyBtn}
                  onClick={handleSendReply}
                  disabled={sendingReply || !replyText.trim()}
                >
                  {sendingReply ? 'Sending...' : 'Send Reply 📤'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoubtClearingPage;
