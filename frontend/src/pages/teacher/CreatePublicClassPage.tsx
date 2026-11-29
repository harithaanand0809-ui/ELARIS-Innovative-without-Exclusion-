import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { classService } from '../../services/classService';
import { PublicClass } from '../../types';
import styles from './CreatePublicClassPage.module.css';

export const CreatePublicClassPage: React.FC = () => {
  const navigate = useNavigate();

  const [className, setClassName] = useState('Data Structures and Algorithms');
  const [description, setDescription] = useState('Comprehensive public course covering arrays, lists, binary trees, dynamic programming, and complexity bounds.');
  const [teacher, setTeacher] = useState('Ms. Anitha R');
  const [subject, setSubject] = useState('Data Structures and Algorithms');
  const [department, setDepartment] = useState('B.E. Computer Science and Engineering');
  const [grade, setGrade] = useState('1st Year');
  const [targetAudience, setTargetAudience] = useState('All Eligible Students');
  const [day, setDay] = useState('Monday – Friday');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('11:00 AM');
  const [capacity, setCapacity] = useState('150');
  const [mode, setMode] = useState<'online' | 'offline'>('online');
  const [meetUrlInput, setMeetUrlInput] = useState('https://meet.google.com/xyz-abcd-efg');
  const [materialsText, setMaterialsText] = useState('Lecture Syllabus & Course Notes, Problem Set 1 (Arrays & Pointers)');
  const [publishStatus, setPublishStatus] = useState<'published' | 'draft'>('published');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Success Modal
  const [createdClass, setCreatedClass] = useState<PublicClass | null>(null);
  const [manualMeetUrl, setManualMeetUrl] = useState('');
  const [meetLinked, setMeetLinked] = useState(false);

  // Time parsing helper
  const parseTimeToMinutes = (tStr: string): number => {
    const match = tStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 0;
    let hrs = parseInt(match[1], 10);
    const mins = parseInt(match[2], 10);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && hrs !== 12) hrs += 12;
    if (ampm === 'AM' && hrs === 12) hrs = 0;
    return hrs * 60 + mins;
  };

  const handleCreateClass = async (e: React.FormEvent, overrideStatus?: 'published' | 'draft') => {
    e.preventDefault();
    setErrorMsg('');

    if (!teacher || !subject || !department || !day || !startTime || !endTime) {
      setErrorMsg('Please fill in all required class details.');
      return;
    }

    const capNum = parseInt(capacity, 10);
    if (isNaN(capNum) || capNum <= 0) {
      setErrorMsg('Total Students (Capacity) must be a positive number greater than 0.');
      return;
    }

    const startMins = parseTimeToMinutes(startTime);
    const endMins = parseTimeToMinutes(endTime);
    if (startMins && endMins && endMins <= startMins) {
      setErrorMsg('Class End Time must be later than Start Time.');
      return;
    }

    const effectiveStatus = overrideStatus || publishStatus;

    // Parse materials
    const materialsList = materialsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title) => ({ title, type: 'Document' }));

    setLoading(true);
    try {
      const newClass = await classService.createPublicClass({
        className: className.trim() || subject.trim(),
        teacher: teacher.trim(),
        subject: subject.trim(),
        department: department.trim(),
        grade: grade.trim(),
        description: description.trim(),
        targetAudience: targetAudience.trim(),
        learningMaterials: materialsList,
        day: day.trim(),
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        capacity: capNum,
        mode,
        meetUrl: mode === 'online' ? (meetUrlInput.trim() || null) : null,
        status: effectiveStatus,
      });

      setCreatedClass(newClass);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error creating class. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLinkMeet = () => {
    if (!manualMeetUrl.trim().startsWith('https://meet.google.com/')) {
      alert('Please enter a valid Google Meet URL starting with https://meet.google.com/');
      return;
    }
    setMeetLinked(true);
    if (createdClass) {
      setCreatedClass({
        ...createdClass,
        meetUrl: manualMeetUrl.trim(),
        hasValidMeetUrl: true,
      });
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* PURPLE TITLE BANNER */}
      <div className={styles.banner}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate('/student/dashboard')}
          title="Return to Dashboard"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <div className={styles.bannerContent}>
          <div className={styles.bannerIcon}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
            </svg>
          </div>
          <h2 className={styles.bannerTitle}>Public Classroom</h2>
          <span className={styles.bannerDivider}>|</span>
          <span className={styles.bannerSubtitle}>Create and manage a class for multiple students</span>
        </div>
      </div>

      {/* FORM CARD CONTAINER */}
      <div className={styles.formCard}>
        <div className={styles.formHeader}>
          <div className={styles.formHeaderIcon}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="#5B16A8">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
            </svg>
          </div>
          <h3 className={styles.formHeading}>Create Public Class</h3>
        </div>

        {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

        <form onSubmit={(e) => handleCreateClass(e, 'published')} className={styles.classForm}>
          {/* Row 1: Classroom Name */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>🏷️</span>
              <label className={styles.rowLabel}>Classroom Name</label>
            </div>
            <input
              type="text"
              className={styles.capacityInput}
              style={{ width: '100%', maxWidth: '100%' }}
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="e.g. Advanced Data Structures & Algorithms"
              required
            />
          </div>

          {/* Row 2: Teacher */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>👤</span>
              <label className={styles.rowLabel}>Teacher Name</label>
            </div>
            <select
              className={styles.rowSelect}
              value={teacher}
              onChange={(e) => setTeacher(e.target.value)}
            >
              <option value="Ms. Anitha R">Ms. Anitha R (Computer Science)</option>
              <option value="Dr. M. Sivaraman">Dr. M. Sivaraman (Mechatronics)</option>
              <option value="Prof. Sundar K">Prof. Sundar K (Mechanical)</option>
              <option value="Dr. A. Ramanathan">Dr. A. Ramanathan (Computer Science)</option>
              <option value="Dr. K. Suresh">Dr. K. Suresh (Information Technology)</option>
            </select>
          </div>

          {/* Row 3: Subject */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>📖</span>
              <label className={styles.rowLabel}>Subject</label>
            </div>
            <select
              className={styles.rowSelect}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="Data Structures and Algorithms">Data Structures and Algorithms</option>
              <option value="Database Management Systems">Database Management Systems</option>
              <option value="Computer Networks">Computer Networks</option>
              <option value="Operating Systems">Operating Systems</option>
              <option value="Discrete Mathematics">Discrete Mathematics</option>
              <option value="Microcontrollers and PLC">Microcontrollers and PLC</option>
              <option value="Robotics and Automation">Robotics and Automation</option>
            </select>
          </div>

          {/* Row 4: Class / Grade & Department */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>🏛️</span>
              <label className={styles.rowLabel}>Class / Grade</label>
            </div>
            <div style={{ display: 'flex', gap: '10px', width: '100%', flexWrap: 'wrap' }}>
              <select
                className={styles.rowSelect}
                style={{ flex: 1, minWidth: 140 }}
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
              >
                <option value="1st Year">1st Year (Semester 1 & 2)</option>
                <option value="2nd Year">2nd Year (Semester 3 & 4)</option>
                <option value="3rd Year">3rd Year (Semester 5 & 6)</option>
                <option value="4th Year">4th Year (Semester 7 & 8)</option>
                <option value="All Years">All Academic Years</option>
              </select>

              <select
                className={styles.rowSelect}
                style={{ flex: 2, minWidth: 200 }}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                <option value="B.E. Computer Science and Engineering">B.E. Computer Science and Engineering</option>
                <option value="B.Tech Information Technology">B.Tech Information Technology</option>
                <option value="B.E. Mechatronics Engineering">B.E. Mechatronics Engineering</option>
                <option value="B.E. Mechanical Engineering">B.E. Mechanical Engineering</option>
                <option value="All Engineering Departments">All Engineering Departments</option>
              </select>
            </div>
          </div>

          {/* Row 5: Class Description */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>📝</span>
              <label className={styles.rowLabel}>Class Description</label>
            </div>
            <textarea
              className={styles.capacityInput}
              style={{ width: '100%', maxWidth: '100%', minHeight: 65, borderRadius: 10, padding: 8 }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what students will learn, prerequisites, and learning goals..."
            />
          </div>

          {/* Row 6: Target Audience / Eligible Students */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>🎯</span>
              <label className={styles.rowLabel}>Eligible Students</label>
            </div>
            <select
              className={styles.rowSelect}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
            >
              <option value="All Eligible Students">All Eligible Students (Open Enrollment)</option>
              <option value="B.E. CSE Students Only">Department Specific (CSE Only)</option>
              <option value="1st & 2nd Year Students">Undergraduate Juniors (1st & 2nd Year)</option>
              <option value="BPL Access Scheme Students">India Access – BPL Free Scheme Students</option>
            </select>
          </div>

          {/* Row 7: Learning Materials */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>📚</span>
              <label className={styles.rowLabel}>Learning Materials</label>
            </div>
            <input
              type="text"
              className={styles.capacityInput}
              style={{ width: '100%', maxWidth: '100%' }}
              value={materialsText}
              onChange={(e) => setMaterialsText(e.target.value)}
              placeholder="Comma-separated titles e.g. Lecture Notes 1, Syllabus PDF, Practice Problems"
            />
          </div>

          {/* Row 8: Class Day */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>📅</span>
              <label className={styles.rowLabel}>Class Schedule Day</label>
            </div>
            <select
              className={styles.rowSelect}
              value={day}
              onChange={(e) => setDay(e.target.value)}
            >
              <option value="Monday – Friday">Monday – Friday</option>
              <option value="Monday, Wednesday, Friday">Monday, Wednesday, Friday</option>
              <option value="Tuesday & Thursday">Tuesday & Thursday</option>
              <option value="Saturday & Sunday">Saturday & Sunday</option>
              <option value="Saturday">Saturday</option>
              <option value="Sunday">Sunday</option>
            </select>
          </div>

          {/* Row 9: Class Time */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>⏰</span>
              <label className={styles.rowLabel}>Class Time</label>
            </div>
            <div className={styles.timeInputsWrap}>
              <select
                className={styles.timeSelect}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              >
                <option value="09:00 AM">09:00 AM</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="02:00 PM">02:00 PM</option>
                <option value="03:00 PM">03:00 PM</option>
              </select>
              <span className={styles.timeToLabel}>to</span>
              <select
                className={styles.timeSelect}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              >
                <option value="10:00 AM">10:00 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="12:00 PM">12:00 PM</option>
                <option value="03:00 PM">03:00 PM</option>
                <option value="03:30 PM">03:30 PM</option>
                <option value="04:00 PM">04:00 PM</option>
                <option value="05:00 PM">05:00 PM</option>
              </select>
            </div>
          </div>

          {/* Row 10: Mode & Meet Link */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>📹</span>
              <label className={styles.rowLabel}>Classroom Mode</label>
            </div>
            <div style={{ display: 'flex', gap: '10px', width: '100%', flexWrap: 'wrap' }}>
              <select
                className={styles.rowSelect}
                style={{ width: '160px' }}
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
              >
                <option value="online">Online (Google Meet)</option>
                <option value="offline">Offline (In-person)</option>
              </select>
              {mode === 'online' && (
                <input
                  type="url"
                  className={styles.capacityInput}
                  style={{ flex: 1, minWidth: 220 }}
                  value={meetUrlInput}
                  onChange={(e) => setMeetUrlInput(e.target.value)}
                  placeholder="https://meet.google.com/xyz-abcd-efg"
                />
              )}
            </div>
          </div>

          {/* Row 11: Capacity */}
          <div className={styles.formRow}>
            <div className={styles.labelGroup}>
              <span className={styles.rowIcon}>👥</span>
              <label className={styles.rowLabel}>Maximum Seats</label>
            </div>
            <input
              type="number"
              min="1"
              max="1000"
              className={styles.capacityInput}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Enter maximum number of students"
            />
          </div>

          {/* Actions */}
          <div className={styles.actionsRow} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => navigate('/teacher/public-classroom')}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => handleCreateClass(e, 'draft')}
              disabled={loading}
              style={{
                background: '#F1F5F9',
                color: '#475569',
                border: '1px solid #CBD5E1',
                borderRadius: '9999px',
                padding: '8px 18px',
                fontSize: '0.86rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Save as Draft (Unpublished)
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
              <span>{loading ? 'Publishing Class...' : '✓ Publish & Assign Class'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* CREATED CLASS & GOOGLE MEET MODAL */}
      {createdClass && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.4rem' }}>✅</span>
                <h3 className={styles.modalHeading}>Public Class Created Successfully</h3>
              </div>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setCreatedClass(null)}
              >
                &times;
              </button>
            </div>

            <div className={styles.summaryTable}>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Subject:</span>
                <span className={styles.summaryValue}>{createdClass.subject}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Faculty:</span>
                <span className={styles.summaryValue}>{createdClass.teacher}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Schedule:</span>
                <span className={styles.summaryValue}>{createdClass.day} &bull; {createdClass.startTime} &ndash; {createdClass.endTime}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Capacity:</span>
                <span className={styles.summaryValue}>{createdClass.capacity} Students Maximum</span>
              </div>
            </div>

            <div className={styles.meetNoticeBox}>
              <h4 style={{ fontSize: '0.84rem', color: '#92400E', marginBottom: '4px' }}>
                Google Meet Integration Notice
              </h4>
              <p style={{ fontSize: '0.78rem', color: '#78350F', lineHeight: '1.4' }}>
                Automated Google Meet room creation requires institutional Google Workspace API / OAuth credentials. You can launch a meeting manually via <strong>meet.new</strong> and paste the link below to link it to this class.
              </p>
              <div style={{ marginTop: '8px' }}>
                <a
                  href="https://meet.new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.meetNewLink}
                >
                  📹 Launch Google Meet (meet.new) &rarr;
                </a>
              </div>
            </div>

            <div className={styles.linkMeetInputRow}>
              <input
                type="url"
                placeholder="Paste Google Meet URL (e.g. https://meet.google.com/xyz-abcd-efg)"
                className={styles.meetUrlInput}
                value={manualMeetUrl}
                onChange={(e) => setManualMeetUrl(e.target.value)}
              />
              <button
                type="button"
                className={styles.linkBtn}
                onClick={handleLinkMeet}
              >
                {meetLinked ? 'Linked ✓' : 'Link to Class'}
              </button>
            </div>

            <div className={styles.modalFooterActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => {
                  setCreatedClass(null);
                  setManualMeetUrl('');
                  setMeetLinked(false);
                }}
              >
                Create Another Class
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => navigate('/student/explore-classes')}
              >
                View in Explore Classes &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
