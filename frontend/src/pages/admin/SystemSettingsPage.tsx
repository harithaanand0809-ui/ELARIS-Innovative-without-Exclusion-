import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const SystemSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveMsg, setSaveMsg] = useState('');

  // Form State
  const [platformName, setPlatformName] = useState('');
  const [tagline, setTagline] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [publicRegistration, setPublicRegistration] = useState(true);
  const [bplIncomeCeiling, setBplIncomeCeiling] = useState(120000);
  const [aiLiveLingo, setAiLiveLingo] = useState(true);

  useEffect(() => {
    adminService.getSystemSettings()
      .then((data) => {
        setSettings(data);
        setPlatformName(data.platformName || 'ELARIS – Innovation Without Exclusion');
        setTagline(data.tagline || 'Education Without Barriers. Opportunities Without Limits.');
        setMaintenanceMode(data.maintenanceMode || false);
        setPublicRegistration(data.publicRegistrationEnabled !== false);
        setBplIncomeCeiling(data.bplMaxAnnualIncome || 120000);
        setAiLiveLingo(data.aiLiveLingoEnabled !== false);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminService.updateSystemSettings({
        platformName,
        tagline,
        maintenanceMode,
        publicRegistrationEnabled: publicRegistration,
        bplMaxAnnualIncome: Number(bplIncomeCeiling),
        aiLiveLingoEnabled: aiLiveLingo,
      });
      setSaveMsg(res.message);
      setSettings(res.settings);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update system settings.');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>System Configuration & Security Settings</h1>
          <p className={styles.pageDesc}>Centralized platform configuration, access control toggles, and BPL eligibility ceilings</p>
        </div>
      </div>

      {saveMsg && (
        <div style={{ background: '#ECFDF5', border: '1px solid #10B981', color: '#065F46', padding: '10px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.82rem', fontWeight: 700 }}>
          {saveMsg}
        </div>
      )}

      <div className={styles.cardBox} style={{ maxWidth: '750px' }}>
        {loading ? (
          <p style={{ textAlign: 'center', padding: '30px' }}>Loading platform configuration...</p>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Platform Name</label>
              <input
                type="text"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className={styles.searchInput}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Platform Mission Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className={styles.searchInput}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>BPL Maximum Annual Income Ceiling (₹)</label>
                <input
                  type="number"
                  value={bplIncomeCeiling}
                  onChange={(e) => setBplIncomeCeiling(Number(e.target.value))}
                  className={styles.searchInput}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>File Upload Cap (Bytes)</label>
                <input
                  type="text"
                  value="10,485,760 (10 MB)"
                  disabled
                  className={styles.searchInput}
                  style={{ background: '#F8FAFC' }}
                />
              </div>
            </div>

            {/* TOGGLES */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem', color: '#1E293B', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                />
                <span><strong>Maintenance Mode:</strong> Restrict student portal for scheduled infrastructure upgrades</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem', color: '#1E293B', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={publicRegistration}
                  onChange={(e) => setPublicRegistration(e.target.checked)}
                />
                <span><strong>Public Registration:</strong> Allow new students and tutors to register accounts</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem', color: '#1E293B', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={aiLiveLingo}
                  onChange={(e) => setAiLiveLingo(e.target.checked)}
                />
                <span><strong>ELARIA LiveLingo AI Engine:</strong> Enable real-time 23-language classroom subtitle generation</span>
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
              <button type="submit" className={styles.primaryBtn}>
                Save System Settings with Audit Log &rarr;
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
