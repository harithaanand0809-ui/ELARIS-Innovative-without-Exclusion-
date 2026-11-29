import React from 'react';

interface TestDetailsModalProps {
  test: any;
  onClose: () => void;
  onStartTest?: (test: any) => void;
}

export const TestDetailsModal: React.FC<TestDetailsModalProps> = ({ test, onClose, onStartTest }) => {
  if (!test) return null;

  const isAvailable = test.studentStatus === 'AVAILABLE';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#FFFFFF',
          width: '100%',
          maxWidth: '640px',
          borderRadius: '16px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #E9D5FF',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '18px 24px', background: '#FAF5FF', borderBottom: '1px solid #E9D5FF', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#7C18D4', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Official Assessment Specifications
            </span>
            <h3 style={{ margin: '2px 0 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#1E1B4B' }}>
              {test.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', fontSize: '1.6rem', color: '#64748B', cursor: 'pointer' }}
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Key specs grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', background: '#F8FAFC', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Subject & Dept</span>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', fontWeight: 700, color: '#1E293B' }}>
                {test.subject} ({test.department || 'CSE'})
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Instructor</span>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', fontWeight: 700, color: '#1E293B' }}>
                {test.teacherName || 'Faculty Instructor'}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Scheduled Window</span>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', fontWeight: 700, color: '#1E293B' }}>
                {test.startDate} {test.startTime} &ndash; {test.endDate || test.startDate} {test.endTime || ''}
              </p>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Duration & Marks</span>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', fontWeight: 700, color: '#1E293B' }}>
                ⏱️ {test.durationMinutes || 30} mins • 🎯 {test.totalMarks || 20} Marks
              </p>
            </div>
          </div>

          {/* Instructions */}
          <div>
            <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', fontWeight: 800, color: '#334155' }}>
              📋 Student Instructions & Regulations:
            </h5>
            <div style={{ background: '#FAF5FF', padding: '14px', borderRadius: '10px', border: '1px solid #E9D5FF', fontSize: '0.85rem', color: '#4C1D95', lineHeight: 1.5 }}>
              {test.instructions || 'Read each question carefully. Your answers are auto-saved in real-time. Make sure to complete and submit before the timer expires.'}
            </div>
          </div>

          {/* Description */}
          {test.description && (
            <div>
              <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', fontWeight: 800, color: '#334155' }}>
                📝 Syllabus & Scope:
              </h5>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569' }}>
                {test.description}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
          >
            Close
          </button>
          {isAvailable && onStartTest && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartTest(test);
              }}
              style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', background: '#7C18D4', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', boxShadow: '0 4px 12px rgba(124, 24, 212, 0.25)' }}
            >
              Start Assessment Now &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
