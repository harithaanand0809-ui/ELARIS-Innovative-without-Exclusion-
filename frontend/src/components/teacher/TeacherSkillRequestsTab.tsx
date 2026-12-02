import React, { useEffect, useState } from 'react';
import { skillDevelopmentService, SkillTutorRequestItem } from '../../services/skillDevelopmentService';

export const TeacherSkillRequestsTab: React.FC = () => {
  const [requests, setRequests] = useState<SkillTutorRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [scheduleTarget, setScheduleTarget] = useState<SkillTutorRequestItem | null>(null);
  const [className, setClassName] = useState('');
  const [scheduleDay, setScheduleDay] = useState('Sat–Sun');
  const [startTime, setStartTime] = useState('06:00 PM');
  const [endTime, setEndTime] = useState('07:00 PM');
  const [meetUrl, setMeetUrl] = useState('');

  const loadRequests = () => {
    setLoading(true);
    skillDevelopmentService
      .getTeacherSkillRequests()
      .then((res) => setRequests(res.requests || []))
      .catch((err: any) => setError(err?.response?.data?.error || 'Could not load skill tutor requests.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleDecision = async (reqItem: SkillTutorRequestItem, decision: 'Accepted' | 'Rejected') => {
    if (busyId) return;
    setBusyId(reqItem.requestId);
    setError('');
    setFeedback('');
    try {
      await skillDevelopmentService.decideSkillTutorRequest(reqItem.requestId, decision);
      setFeedback(`Request ${decision.toLowerCase()} for ${reqItem.learnerName} (${reqItem.courseTitle}).`);
      loadRequests();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update request.');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyPayment = async (reqItem: SkillTutorRequestItem) => {
    if (busyId) return;
    setBusyId(reqItem.requestId);
    setError('');
    setFeedback('');
    try {
      await skillDevelopmentService.verifySkillPayment(reqItem.requestId);
      setFeedback(`Verified ₹${reqItem.confirmedFee} payment from ${reqItem.learnerName}. You can now schedule their ${reqItem.classroomType} classroom.`);
      loadRequests();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Payment verification failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTarget || busyId) return;
    setBusyId(scheduleTarget.requestId);
    setError('');
    try {
      await skillDevelopmentService.scheduleSkillClassroom(scheduleTarget.requestId, {
        className,
        scheduleDay,
        startTime,
        endTime,
        meetUrl,
      });
      setFeedback(
        `${scheduleTarget.classroomType === 'PUBLIC' ? 'Public Classroom' : 'Private Classroom'} created strictly under ${scheduleTarget.classroomType} records for ${scheduleTarget.learnerName}.`
      );
      setScheduleTarget(null);
      loadRequests();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not schedule classroom.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ background: '#FFFFFF', borderRadius: '16px', padding: '18px', border: '1.5px solid #E9D5FF' }}>
      <h2 style={{ margin: '0 0 4px', color: '#35106F', fontSize: '1.1rem', fontWeight: 800 }}>
        ⚡ Paid Technical Skill Tutor Requests ({requests.length})
      </h2>
      <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: '#64748B' }}>
        Review incoming Public and Private technical course requests, confirm fees, verify learner payment references, and schedule strictly separated Public or Private classrooms.
      </p>

      {feedback && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '10px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.82rem', fontWeight: 700 }}>
          {feedback}
        </div>
      )}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '10px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.82rem', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div>Loading skill requests...</div>
      ) : requests.length === 0 ? (
        <div style={{ color: '#64748B', fontSize: '0.86rem' }}>No paid technical skill requests received yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {requests.map((r) => (
            <div
              key={r.requestId}
              style={{
                border: '1px solid #EDE9FE',
                background: '#FAF8FF',
                borderRadius: '12px',
                padding: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, color: '#35106F', fontSize: '0.9rem' }}>
                  {r.learnerName} &bull; {r.courseTitle}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                  Track: <strong>{r.classroomType}</strong> &bull; Fee: <strong>₹{r.confirmedFee}</strong> &bull; Status: <strong>{r.status}</strong> &bull; Payment: <strong>{r.paymentStatus}</strong>
                </div>
                {r.paymentReference && (
                  <div style={{ fontSize: '0.76rem', color: '#9A3412', fontWeight: 700, marginTop: '2px' }}>
                    Submitted Payment Reference: {r.paymentMethod} — {r.paymentReference}
                  </div>
                )}
                {r.scheduledClassroomId && (
                  <div style={{ fontSize: '0.76rem', color: '#065F46', fontWeight: 700, marginTop: '2px' }}>
                    Scheduled Classroom: {r.scheduledClassName} ({r.classCode})
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {r.status === 'Pending Approval' && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === r.requestId}
                      onClick={() => handleDecision(r, 'Accepted')}
                      style={{ background: '#5B16A8', color: '#FFF', border: 'none', borderRadius: '8px', padding: '7px 12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                    >
                      Accept (₹{r.configuredFee})
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.requestId}
                      onClick={() => handleDecision(r, 'Rejected')}
                      style={{ background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA', borderRadius: '8px', padding: '7px 12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                    >
                      Reject
                    </button>
                  </>
                )}

                {r.status === 'Accepted' && r.paymentStatus === 'Payment Submitted - Pending Teacher Verification' && (
                  <button
                    type="button"
                    disabled={busyId === r.requestId}
                    onClick={() => handleVerifyPayment(r)}
                    style={{ background: '#EA580C', color: '#FFF', border: 'none', borderRadius: '8px', padding: '7px 12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                  >
                    Verify Payment Receipt (₹{r.confirmedFee})
                  </button>
                )}

                {r.status === 'Accepted' && r.paymentStatus === 'Paid' && !r.scheduledClassroomId && (
                  <button
                    type="button"
                    onClick={() => {
                      setScheduleTarget(r);
                      setClassName(`${r.courseTitle} (${r.classroomType === 'PUBLIC' ? 'Public Cohort' : '1-on-1 Private'})`);
                    }}
                    style={{ background: '#059669', color: '#FFF', border: 'none', borderRadius: '8px', padding: '7px 12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                  >
                    Schedule {r.classroomType === 'PUBLIC' ? 'Public' : 'Private'} Classroom
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {scheduleTarget && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(30,10,60,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 95, padding: '16px' }}
          onClick={() => setScheduleTarget(null)}
        >
          <div
            style={{ background: '#FFFFFF', borderRadius: '16px', padding: '20px', maxWidth: '520px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 10px', color: '#35106F' }}>
              Schedule {scheduleTarget.classroomType === 'PUBLIC' ? 'Public Cohort' : 'Private 1-on-1'} Classroom
            </h3>
            <form onSubmit={handleSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Classroom Title"
                required
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #DDD6FE' }}
              />
              <input
                type="text"
                value={scheduleDay}
                onChange={(e) => setScheduleDay(e.target.value)}
                placeholder="Schedule Days (e.g. Sat–Sun)"
                required
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #DDD6FE' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="Start Time"
                  required
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #DDD6FE' }}
                />
                <input
                  type="text"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="End Time"
                  required
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #DDD6FE' }}
                />
              </div>
              <input
                type="url"
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                placeholder="Authorised Google Classroom / Meet URL (optional)"
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #DDD6FE' }}
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setScheduleTarget(null)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFF' }}>
                  Cancel
                </button>
                <button type="submit" disabled={busyId === scheduleTarget.requestId} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#5B16A8', color: '#FFF', fontWeight: 700 }}>
                  Confirm Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
