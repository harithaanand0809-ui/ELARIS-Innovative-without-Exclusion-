import React, { useState, useEffect } from 'react';
import api from '../../services/api';

export const AdminFinancePage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [config, setConfig] = useState<any>({
    defaultCommissionRate: 10,
    minimumPayoutThreshold: 500,
    payoutCycle: 'Bi-Weekly',
  });
  const [loading, setLoading] = useState(true);
  const [rejectionModal, setRejectionModal] = useState<{ open: boolean; payoutId: string; reason: string }>({
    open: false,
    payoutId: '',
    reason: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ovRes, tcRes, clRes, poRes, cfRes] = await Promise.all([
        api.get('/admin/finance/overview'),
        api.get('/admin/finance/teachers'),
        api.get('/admin/finance/classrooms'),
        api.get('/admin/finance/payouts'),
        api.get('/admin/finance/config'),
      ]);
      setOverview(ovRes.data.data);
      setTeachers(tcRes.data.data);
      setClassrooms(clRes.data.data);
      setPayouts(poRes.data.data);
      if (cfRes.data.data) setConfig(cfRes.data.data);
    } catch (e) {
      console.error('Failed to load admin finance data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (payoutId: string, status: string, rejectionReason?: string) => {
    try {
      await api.patch(`/admin/finance/payouts/${payoutId}/status`, {
        status,
        rejectionReason,
        transactionReference: status === 'Completed' ? `BANK-REF-${Date.now()}` : undefined,
      });
      alert(`Payout status updated to ${status}`);
      loadData();
    } catch (e: any) {
      alert('Error updating payout: ' + e.message);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/admin/finance/config', config);
      alert('Platform financial settings updated successfully!');
      loadData();
    } catch (e: any) {
      alert('Failed to update config: ' + e.message);
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', overflowY: 'auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E293B', margin: 0 }}>
            💳 Platform Financials &amp; Payouts
          </h1>
          <p style={{ color: '#64748B', margin: '4px 0 0 0', fontSize: '0.9rem' }}>
            Platform-wide gross collections, platform commission, teacher earnings, and payout approvals.
          </p>
        </div>
        <button
          onClick={loadData}
          style={{ background: '#7C18D4', color: '#FFFFFF', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
        >
          🔄 Refresh Ledger
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        <div style={{ background: '#FFFFFF', padding: '18px 20px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Gross Collections</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
            ₹{overview ? overview.totalGrossCollections.toLocaleString() : 0}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>Total paid student tuition</div>
        </div>

        <div style={{ background: '#FFFFFF', padding: '18px 20px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Platform Commission</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#7C18D4', marginTop: '4px' }}>
            ₹{overview ? overview.totalPlatformCommission.toLocaleString() : 0}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>Platform share ({config?.defaultCommissionRate || 10}%)</div>
        </div>

        <div style={{ background: '#FFFFFF', padding: '18px 20px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Net Teacher Earnings</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#16A34A', marginTop: '4px' }}>
            ₹{overview ? overview.totalTeacherEarnings.toLocaleString() : 0}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>Faculty payout pool</div>
        </div>

        <div style={{ background: '#FFFFFF', padding: '18px 20px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Disbursed Payouts</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#2563EB', marginTop: '4px' }}>
            ₹{overview ? overview.totalPayoutsDisbursed.toLocaleString() : 0}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>Pending: ₹{overview ? overview.pendingPayoutsAmount.toLocaleString() : 0} ({overview?.pendingPayoutsCount || 0})</div>
        </div>
      </div>

      {/* Payout Approvals Section */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '24px', marginBottom: '28px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1E293B', margin: '0 0 4px 0' }}>
          🏦 Faculty Payout Requests
        </h3>
        <p style={{ color: '#64748B', fontSize: '0.85rem', margin: '0 0 16px 0' }}>
          Review, approve, or disburse withdrawal requests submitted by verified teachers.
        </p>

        {payouts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px', color: '#94A3B8' }}>
            No faculty payout requests pending at this time.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Payout ID</th>
                  <th style={{ padding: '10px 12px' }}>Teacher</th>
                  <th style={{ padding: '10px 12px' }}>Amount</th>
                  <th style={{ padding: '10px 12px' }}>Method</th>
                  <th style={{ padding: '10px 12px' }}>Destination</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.payoutId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '10px 12px' }}><code>{p.payoutId}</code></td>
                    <td style={{ padding: '10px 12px' }}><strong>{p.teacherName}</strong></td>
                    <td style={{ padding: '10px 12px', fontWeight: 800, color: '#16A34A' }}>₹{p.requestedAmount}</td>
                    <td style={{ padding: '10px 12px' }}>{p.payoutMethod}</td>
                    <td style={{ padding: '10px 12px' }}>
                      {p.accountDetailsMasked?.bankName ? `${p.accountDetailsMasked.bankName} (${p.accountDetailsMasked.accountNumberMasked})` : p.accountDetailsMasked?.upiIdMasked || 'UPI'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ padding: '3px 8px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700, background: p.status === 'Completed' ? '#DCFCE7' : p.status === 'Rejected' ? '#FEE2E2' : '#FEF3C7', color: p.status === 'Completed' ? '#15803D' : p.status === 'Rejected' ? '#991B1B' : '#B45309' }}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      {p.status === 'Requested' && (
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={() => handleUpdateStatus(p.payoutId, 'Processing')}
                            style={{ background: '#7C18D4', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 700 }}
                          >
                            Process
                          </button>
                          <button
                            onClick={() => setRejectionModal({ open: true, payoutId: p.payoutId, reason: '' })}
                            style={{ background: '#EF4444', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 700 }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {p.status === 'Processing' && (
                        <button
                          onClick={() => handleUpdateStatus(p.payoutId, 'Completed')}
                          style={{ background: '#16A34A', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 700 }}
                        >
                          Mark Disbursed (Complete)
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Platform Financial Configuration Form */}
      <div style={{ background: '#FAF5FF', border: '1.5px solid #E9D5FF', borderRadius: '14px', padding: '24px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#581C87', margin: '0 0 4px 0' }}>
          ⚙️ Financial Engine Configuration
        </h3>
        <p style={{ color: '#64748B', fontSize: '0.85rem', margin: '0 0 16px 0' }}>
          Configure default platform commission, minimum withdrawal thresholds, and payout schedules.
        </p>

        <form onSubmit={handleSaveConfig} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
              Platform Commission Rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="50"
              value={config.defaultCommissionRate || 10}
              onChange={(e) => setConfig({ ...config, defaultCommissionRate: Number(e.target.value) })}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
              Minimum Payout Threshold (₹)
            </label>
            <input
              type="number"
              min="100"
              value={config.minimumPayoutThreshold || 500}
              onChange={(e) => setConfig({ ...config, minimumPayoutThreshold: Number(e.target.value) })}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
              Payout Cycle
            </label>
            <input
              type="text"
              value={config.payoutCycle || 'Bi-Weekly (1st and 15th of each month)'}
              onChange={(e) => setConfig({ ...config, payoutCycle: e.target.value })}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <button
              type="submit"
              style={{ width: '100%', background: '#7C18D4', color: '#FFFFFF', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 800, cursor: 'pointer' }}
            >
              Save Configuration
            </button>
          </div>
        </form>
      </div>

      {/* Rejection Modal */}
      {rejectionModal.open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '16px' }}>
          <div style={{ background: '#FFFFFF', padding: '24px', borderRadius: '12px', maxWidth: '440px', width: '100%' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '1.1rem', color: '#991B1B' }}>Reject Payout Request</h4>
            <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '0 0 12px 0' }}>
              Please provide the official administrative reason for rejecting this payout request.
            </p>
            <textarea
              placeholder="e.g. Account number mismatch with KYC records..."
              value={rejectionModal.reason}
              onChange={(e) => setRejectionModal({ ...rejectionModal, reason: e.target.value })}
              style={{ width: '100%', minHeight: '80px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box', marginBottom: '14px' }}
              required
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setRejectionModal({ open: false, payoutId: '', reason: '' })}
                style={{ background: '#E2E8F0', border: 'none', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleUpdateStatus(rejectionModal.payoutId, 'Rejected', rejectionModal.reason);
                  setRejectionModal({ open: false, payoutId: '', reason: '' });
                }}
                style={{ background: '#EF4444', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontWeight: 700, cursor: 'pointer' }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
