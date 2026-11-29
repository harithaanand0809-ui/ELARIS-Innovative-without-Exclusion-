import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from './ProfileSetupPage.module.css';

interface ProfileOption {
  id: UserRole;
  title: string;
  badge: string;
  desc: string;
  pillText: string;
}

const PROFILE_OPTIONS: ProfileOption[] = [
  {
    id: 'student',
    title: 'Student',
    badge: '🎓',
    desc: 'For school or college students in their current studies looking for learning resources and classrooms.',
    pillText: 'Standard Student Portal',
  },
  {
    id: 'isl_student',
    title: 'ISL Student',
    badge: '✋',
    desc: 'For deaf or hard-of-hearing learners and Indian Sign Language (ISL) video interpretations.',
    pillText: 'Accessible ISL Portal',
  },
  {
    id: 'teacher',
    title: 'Teacher',
    badge: '👨‍🏫',
    desc: 'For educators, professors, mentors, and trainers creating and scheduling public classes.',
    pillText: 'Teacher Educator Portal',
  },
  {
    id: 'returning_learner',
    title: 'Returning Learner',
    badge: '🎓',
    desc: 'Resume Your Education • Rebuild Your Future',
    pillText: 'Education Restart Mode',
  },
  {
    id: 'skill_learner',
    title: 'Skill Development Learner',
    badge: '⚙️',
    desc: 'For vocational learners seeking job-ready industry certifications, technical and soft skills.',
    pillText: 'Career Growth Portal',
  },
];

export const ProfileSetupPage: React.FC = () => {
  const { role, selectRole, logout } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<UserRole>(role || 'student');

  const handleContinue = () => {
    selectRole(selectedRole);
    if (selectedRole === 'teacher') {
      navigate('/teacher/create-class');
    } else {
      navigate('/student/dashboard');
    }
  };

  return (
    <div className={styles.container}>
      <SwitcherBar />

      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.logo} />
          <div className={styles.headerDivider} />
          <div className={styles.headerUserIcon}>👤</div>
          <div>
            <h1 className={styles.headerTitle}>Set Up Your Profile</h1>
            <p className={styles.headerSubtitle}>Select your primary role to customize your ELARIS learning environment</p>
          </div>
        </div>
        <button
          type="button"
          className={styles.logoutBtn}
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Logout
        </button>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.cardsGrid}>
          {PROFILE_OPTIONS.map((opt) => {
            const isSelected = selectedRole === opt.id;
            return (
              <div
                key={opt.id}
                className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                onClick={() => setSelectedRole(opt.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSelectedRole(opt.id);
                  }
                }}
              >
                {isSelected && (
                  <div className={styles.checkmarkBadge}>✓</div>
                )}
                <div className={styles.badgeEmoji}>{opt.badge}</div>
                <h3 className={styles.cardTitle}>{opt.title}</h3>
                <p className={styles.cardDesc}>{opt.desc}</p>
                <div className={`${styles.cardPill} ${isSelected ? styles.cardPillSelected : ''}`}>
                  {opt.pillText}
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.footerAction}>
          <button
            type="button"
            className={styles.continueBtn}
            onClick={handleContinue}
          >
            Continue as {PROFILE_OPTIONS.find((p) => p.id === selectedRole)?.title} →
          </button>
        </div>
      </main>
    </div>
  );
};
