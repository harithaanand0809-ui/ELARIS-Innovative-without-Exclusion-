import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

const SCHEME_CATEGORIES = [
  'ALL',
  'NSDC Training Programmes',
  'PMKVY / Skill India',
  'DDU-GKY',
  'NAPS Apprenticeship',
];

export const SkillSchemesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [schemes, setSchemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    skillDevelopmentService
      .getSchemes({ category, search })
      .then((res) => setSchemes(res.schemes || []))
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>🇮🇳 Government &amp; NSDC Schemes</h2>
            <p className={styles.sectionSub}>Verified NSDC, PMKVY / Skill India, DDU-GKY, NAPS Apprenticeship &amp; State Skill programmes with official links.</p>
          </div>
          <input
            type="text"
            className={styles.input}
            style={{ maxWidth: '280px' }}
            placeholder="Search NSDC, PMKVY, NAPS..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {SCHEME_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`${styles.filterPill} ${category === c ? styles.filterPillActive : ''}`}
              onClick={() => setCategory(c)}
            >
              {c === 'ALL' ? 'All Programmes' : c}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className={styles.card}>Loading verified government schemes...</div>
      ) : schemes.length === 0 ? (
        <div className={styles.card}>No matching schemes found.</div>
      ) : (
        <div className={styles.grid2}>
          {schemes.map((s) => (
            <article key={s.schemeId} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <span className={styles.badgeOrange}>{s.schemeCategory}</span>
                <span className={styles.badgePurple}>Verified: {s.lastVerifiedDate}</span>
              </div>
              <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#35106F' }}>{s.schemeName}</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: 1.45 }}>{s.description}</p>
              <div style={{ fontSize: '0.78rem', color: '#334155', display: 'grid', gap: '4px' }}>
                <div><strong>Provider:</strong> {s.provider}</div>
                <div><strong>Eligibility:</strong> {s.eligibility}</div>
                <div><strong>Benefits:</strong> {s.benefits}</div>
                <div><strong>Training Options:</strong> {s.trainingOptions}</div>
                <div><strong>Location:</strong> {s.location}</div>
                <div><strong>Application Process:</strong> {s.applicationProcess}</div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                <a href={s.officialInformationLink} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                  Official Info ↗
                </a>
                <a href={s.officialApplicationLink || s.officialInformationLink} target="_blank" rel="noopener noreferrer" className={styles.primaryBtn}>
                  Official Portal Apply ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
