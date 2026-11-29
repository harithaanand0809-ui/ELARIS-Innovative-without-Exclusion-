import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { classService } from '../../services/classService';
import styles from './PublicClassroomLandingPage.module.css';

export const PublicClassroomLandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeCount, setActiveCount] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    classService
      .getPublicClasses()
      .then((classes) => {
        if (isMounted) {
          setActiveCount(Array.isArray(classes) ? classes.length : 0);
        }
      })
      .catch(() => {
        if (isMounted) setActiveCount(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className={styles.wrapper}>
      {/* TOP TITLE BANNER */}
      <div className={styles.banner}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate('/student/dashboard')}
          title="Back to Dashboard"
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
          <span className={styles.bannerSubtitle}>Join open classes, learn from expert mentors</span>
        </div>
      </div>

      {/* MAIN HERO CARD */}
      <div className={styles.mainCard}>
        <div className={styles.illustrationWrapper}>
          <img
            src="/assets/student-public-classroom-illustration.png"
            alt="Public Classroom Illustration"
            className={styles.illustrationImg}
          />
        </div>

        <h1 className={styles.heading}>Public Classroom</h1>

        <p className={styles.description}>
          Explore open classes, learn new skills and join classes from expert mentors.
        </p>

        <NavLink to="/student/explore-classes" className={styles.exploreBtn}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
          </svg>
          <span>Explore Classes</span>
        </NavLink>

        <div className={styles.metaBadge}>
          <span className={styles.pulseDot} />
          <span>
            {activeCount !== null
              ? activeCount === 0
                ? '0 Public Classes Published • Check Back Soon'
                : `${activeCount} Active Public ${activeCount === 1 ? 'Class' : 'Classes'} Ready to Join`
              : 'Public Classes Online'}
          </span>
        </div>
      </div>
    </div>
  );
};
