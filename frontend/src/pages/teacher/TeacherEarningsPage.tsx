import React, { useState, useEffect } from 'react';
import {
  teacherEarningsService,
  PublicNgoResponse,
  PrivateClassroomPaymentOverview,
  StudentPaymentRecordItem,
  IndividualStudentPaymentHistoryResponse,
} from '../../services/teacherEarningsService';
import styles from './TeacherEarningsPage.module.css';

export const TeacherEarningsPage: React.FC = () => {
  // 1. Two Main Tabs: 'public' (NGO to Teacher) or 'private' (Student to Teacher)
  const [activeTab, setActiveTab] = useState<'public' | 'private'>('public');

  // Loading & Data States
  const [loading, setLoading] = useState<boolean>(true);
  const [publicData, setPublicData] = useState<PublicNgoResponse | null>(null);
  const [privateClassrooms, setPrivateClassrooms] = useState<PrivateClassroomPaymentOverview[]>([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('');
  const [selectedClassroomDetails, setSelectedClassroomDetails] = useState<{
    classroom: any;
    summary: any;
    students: StudentPaymentRecordItem[];
  } | null>(null);

  // Search & Filter for Private Students
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState('ALL');

  // Individual Student Payment History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [studentHistory, setStudentHistory] = useState<IndividualStudentPaymentHistoryResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // NGO Payment Recording Modal State
  const [showNgoModal, setShowNgoModal] = useState(false);
  const [ngoForm, setNgoForm] = useState({
    classroomId: '',
    ngoName: 'Tamil Nadu Inclusive Learning Initiative (NGO Partner)',
    agreementReference: 'NGO-TNEF-2026-088',
    teachingPeriod: 'Aug 2026 – Dec 2026',
    agreedAmount: 25000,
    paymentFrequency: 'Monthly',
    amount: 25000,
    paymentPeriod: 'December 2026',
    paymentReference: '',
    status: 'Paid',
    notes: 'Authorized grant disbursement for public educational services',
  });

  // Student Payment Recording Modal State
  const [showStudentPaymentModal, setShowStudentPaymentModal] = useState(false);
  const [studentPaymentForm, setStudentPaymentForm] = useState({
    studentId: '',
    studentName: '',
    studentEmail: '',
    amountPaid: 1500,
    paymentMethod: 'UPI',
    paymentPeriod: 'Fall Semester 2026',
    status: 'Paid',
    isWaived: false,
    waivedReason: '',
  });

  // Load Public & Private Data
  const loadPublicData = async () => {
    try {
      const data = await teacherEarningsService.getPublicNgoPayments();
      setPublicData(data);
    } catch (err) {
      console.error('Failed to load public classroom NGO payments:', err);
    }
  };

  const loadPrivateData = async () => {
    try {
      const pvtList = await teacherEarningsService.getPrivateClassrooms();
      setPrivateClassrooms(pvtList);
      if (pvtList.length > 0 && !selectedClassroomId) {
        setSelectedClassroomId(pvtList[0].classroomId);
      }
    } catch (err) {
      console.error('Failed to load private classrooms overview:', err);
    }
  };

  const loadSelectedClassroomStudents = async (classroomId: string) => {
    if (!classroomId) return;
    try {
      const res = await teacherEarningsService.getPrivateClassroomStudents(classroomId);
      setSelectedClassroomDetails(res);
    } catch (err) {
      console.error('Failed to load classroom students:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadPublicData(), loadPrivateData()]);
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (selectedClassroomId) {
      loadSelectedClassroomStudents(selectedClassroomId);
    }
  }, [selectedClassroomId]);

  // Open Individual Student Payment History Modal
  const handleOpenStudentHistory = async (studentId: string) => {
    if (!selectedClassroomId) return;
    setHistoryLoading(true);
    setHistoryModalOpen(true);
    try {
      const res = await teacherEarningsService.getStudentPaymentHistory(selectedClassroomId, studentId);
      setStudentHistory(res);
    } catch (err) {
      console.error('Failed to load student payment history:', err);
      alert('Could not fetch student payment history');
      setHistoryModalOpen(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Submit Authorized NGO Payment
  const handleNgoPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await teacherEarningsService.recordNgoPayment({
        ...ngoForm,
        paymentReference: ngoForm.paymentReference || `NGO-TXN-${Date.now()}`,
      });
      alert('Authorized NGO payment recorded successfully in public classroom ledger!');
      setShowNgoModal(false);
      loadPublicData();
    } catch (err: any) {
      alert('Failed to record NGO payment: ' + (err.response?.data?.error || err.message));
    }
  };

  // Submit Student Payment Record
  const handleStudentPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroomId) return;
    try {
      await teacherEarningsService.recordStudentPayment({
        classroomId: selectedClassroomId,
        ...studentPaymentForm,
      });
      alert('Student payment recorded and balance updated successfully!');
      setShowStudentPaymentModal(false);
      loadSelectedClassroomStudents(selectedClassroomId);
      loadPrivateData();
    } catch (err: any) {
      alert('Failed to record student payment: ' + (err.response?.data?.error || err.message));
    }
  };

  // Status Badge Class Resolver
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Paid':
      case 'Active':
      case 'Fully Disbursed':
        return `${styles.statusBadge} ${styles.badgePaid}`;
      case 'Partially Paid':
      case 'Pending':
      case 'Processing':
      case 'Pending Review':
        return `${styles.statusBadge} ${styles.badgePending}`;
      case 'Overdue':
      case 'Failed':
      case 'On Hold':
        return `${styles.statusBadge} ${styles.badgeFailed}`;
      case 'Fee Waived':
        return `${styles.statusBadge} ${styles.badgeWaived}`;
      case 'No Agreement':
      case 'Refunded':
        return `${styles.statusBadge} ${styles.badgeNoAgreement}`;
      default:
        return styles.statusBadge;
    }
  };

  // Filtered Students for selected private classroom
  const filteredStudents = (selectedClassroomDetails?.students || []).filter((s) => {
    const matchesSearch =
      !studentSearch.trim() ||
      s.studentName.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.studentId.toLowerCase().includes(studentSearch.toLowerCase());

    const matchesStatus =
      studentStatusFilter === 'ALL' || s.paymentStatus === studentStatusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className={styles.pageContainer}>
      {/* 1. MAIN PAGE BANNER */}
      <div className={styles.banner}>
        <div className={styles.bannerLeft}>
          <div className={styles.bannerIcon}>💳</div>
          <div>
            <h1 className={styles.bannerTitle}>Earnings &amp; Payments</h1>
            <p className={styles.bannerSubtitle}>
              Manage your public classroom payments from ELARIS partner NGOs and track individual student payments for your private classrooms.
            </p>
          </div>
        </div>
      </div>

      {/* 2. TWO CLEARLY SEPARATED PAYMENT SECTIONS / TABS */}
      <div className={styles.mainTabsContainer}>
        <button
          type="button"
          className={`${styles.mainTabBtn} ${activeTab === 'public' ? styles.mainTabBtnActive : ''}`}
          onClick={() => setActiveTab('public')}
        >
          <span>🏛️ Public Classroom Payments</span>
          <span style={{ fontSize: '0.78rem', opacity: 0.8 }}>(NGO to Teacher)</span>
        </button>
        <button
          type="button"
          className={`${styles.mainTabBtn} ${activeTab === 'private' ? styles.mainTabBtnActive : ''}`}
          onClick={() => setActiveTab('private')}
        >
          <span>🔐 Private Classroom Payments</span>
          <span style={{ fontSize: '0.78rem', opacity: 0.8 }}>(Student to Teacher)</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: PUBLIC CLASSROOM PAYMENTS — NGO TO TEACHER                     */}
      {/* ========================================================================= */}
      {activeTab === 'public' && (
        <div>
          {/* Public Classrooms Overview Card */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>
                  <span>🏛️ Public Classroom Payment Agreements</span>
                </h2>
                <p className={styles.sectionSubtitle}>
                  Public classrooms are completely free for students. Partner NGOs fund teacher services according to configured agreements.
                </p>
              </div>
              <button
                type="button"
                className={styles.btnActionLight}
                onClick={() => {
                  if (publicData?.classrooms && publicData.classrooms.length > 0) {
                    setNgoForm({
                      ...ngoForm,
                      classroomId: publicData.classrooms[0].classroomId,
                    });
                  }
                  setShowNgoModal(true);
                }}
              >
                <span>➕ Record Authorized NGO Grant/Payment</span>
              </button>
            </div>

            {/* Public Classrooms Cards Grid */}
            <div className={styles.publicGrid}>
              {(publicData?.classrooms || []).map((cls) => (
                <div key={cls.classroomId} className={styles.publicClassCard}>
                  <div className={styles.cardTopRow}>
                    <div>
                      <h3 className={styles.classHeading}>{cls.classroomName}</h3>
                      <div className={styles.classSubtext}>
                        Subject: <strong>{cls.subject}</strong> &bull; {cls.department}
                      </div>
                    </div>
                    <span className={getStatusBadgeClass(cls.agreementStatus)}>
                      {cls.agreementStatus}
                    </span>
                  </div>

                  <div className={styles.metaInfoGrid}>
                    <div>
                      <div className={styles.metaItemLabel}>Assigned NGO Partner</div>
                      <div className={styles.metaItemValue}>{cls.ngoName}</div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Teaching Period</div>
                      <div className={styles.metaItemValue}>{cls.teachingPeriod}</div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Assigned Faculty</div>
                      <div className={styles.metaItemValue}>{cls.assignedTeacher}</div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Contract / Agreement Reference</div>
                      <div className={styles.metaItemValue} style={{ wordBreak: 'break-all' }}>
                        <code>{cls.agreementReference}</code>
                      </div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Payment Frequency</div>
                      <div className={styles.metaItemValue}>{cls.paymentFrequency}</div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Last Payment Date</div>
                      <div className={styles.metaItemValue}>
                        {cls.lastPaymentDate
                          ? new Date(cls.lastPaymentDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : 'None'}
                      </div>
                    </div>
                  </div>

                  {/* Financial Breakdown */}
                  <div className={styles.financialRow}>
                    <div>
                      <div className={styles.finVal}>₹{cls.agreedAmount.toLocaleString()}</div>
                      <div className={styles.finLabel}>Agreed Allocation</div>
                    </div>
                    <div>
                      <div className={styles.finVal} style={{ color: '#16A34A' }}>
                        ₹{cls.amountPaid.toLocaleString()}
                      </div>
                      <div className={styles.finLabel}>Amount Paid</div>
                    </div>
                    <div>
                      <div className={styles.finVal} style={{ color: '#D97706' }}>
                        ₹{cls.pendingAmount.toLocaleString()}
                      </div>
                      <div className={styles.finLabel}>Pending Amount</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Public Classroom Payment History */}
            <div style={{ marginTop: '32px' }}>
              <div className={styles.sectionHeader}>
                <div>
                  <h3 className={styles.sectionTitle}>
                    <span>📋 NGO-to-Teacher Payment History</span>
                  </h3>
                  <p className={styles.sectionSubtitle}>
                    Official record of direct educational grants and honoraria transferred by partner NGOs to faculty.
                  </p>
                </div>
              </div>

              {!publicData?.paymentHistory || publicData.paymentHistory.length === 0 ? (
                <div className={styles.zeroStateBox}>
                  <div className={styles.zeroStateIcon}>📄</div>
                  <div className={styles.zeroStateTitle}>No NGO payments recorded yet</div>
                  <p className={styles.zeroStateText}>
                    No NGO payments recorded yet. Public classroom payment information will appear here when an authorized NGO payment is processed.
                  </p>
                </div>
              ) : (
                <div className={styles.tableResponsive}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Transaction ID</th>
                        <th>NGO Name</th>
                        <th>Classroom Name</th>
                        <th>Payment Period</th>
                        <th>Payment Date</th>
                        <th>Amount</th>
                        <th>Payment Reference</th>
                        <th>Payment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {publicData.paymentHistory.map((tx) => (
                        <tr key={tx.transactionId}>
                          <td>
                            <code style={{ fontSize: '0.8rem' }}>{tx.transactionId}</code>
                          </td>
                          <td>
                            <strong>{tx.ngoName}</strong>
                          </td>
                          <td>{tx.classroomName}</td>
                          <td>{tx.paymentPeriod}</td>
                          <td>
                            {tx.paymentDate
                              ? new Date(tx.paymentDate).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })
                              : 'N/A'}
                          </td>
                          <td style={{ fontWeight: 800, color: '#15803D' }}>
                            ₹{tx.amount.toLocaleString()}
                          </td>
                          <td>
                            <code>{tx.paymentReference}</code>
                          </td>
                          <td>
                            <span className={getStatusBadgeClass(tx.status)}>{tx.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: PRIVATE CLASSROOM PAYMENTS — STUDENT TO TEACHER                */}
      {/* ========================================================================= */}
      {activeTab === 'private' && (
        <div>
          {/* A. Private Classroom Selection */}
          <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>
                  <span>🔐 Private Classroom Selection</span>
                </h2>
                <p className={styles.sectionSubtitle}>
                  Select a private classroom to audit individual student fees, payment statuses, and transaction histories.
                </p>
              </div>
              <button
                type="button"
                className={styles.btnActionLight}
                onClick={() => {
                  setStudentPaymentForm({
                    studentId: '',
                    studentName: '',
                    studentEmail: '',
                    amountPaid: selectedClassroomDetails?.classroom?.configuredStudentFee || 1500,
                    paymentMethod: 'UPI',
                    paymentPeriod: 'Fall Semester 2026',
                    status: 'Paid',
                    isWaived: false,
                    waivedReason: '',
                  });
                  setShowStudentPaymentModal(true);
                }}
              >
                <span>➕ Record Student Fee / Installment</span>
              </button>
            </div>

            <div className={styles.classroomSelectRow}>
              {privateClassrooms.map((pcls) => {
                const isSelected = pcls.classroomId === selectedClassroomId;
                return (
                  <div
                    key={pcls.classroomId}
                    className={`${styles.selectClassroomCard} ${
                      isSelected ? styles.selectClassroomCardActive : ''
                    }`}
                    onClick={() => setSelectedClassroomId(pcls.classroomId)}
                  >
                    <div style={{ fontWeight: 800, fontSize: '1rem' }}>{pcls.className}</div>
                    <div className={styles.classSubtext}>
                      Course: <strong>{pcls.subject}</strong> &bull; Code: <code>{pcls.code}</code>
                    </div>
                    <div style={{ marginTop: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Enrolled: <strong>{pcls.totalEnrolledStudents}</strong></span>
                      <span>Fee: <strong>₹{pcls.configuredStudentFee}</strong></span>
                    </div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.85, marginTop: '2px' }}>
                      Period: {pcls.paymentPeriod} ({pcls.paymentFrequency})
                    </div>
                  </div>
                );
              })}
            </div>

            {/* D. Private Classroom Payment Summary (At top of selected classroom) */}
            {selectedClassroomDetails?.summary && (
              <div style={{ marginTop: '14px', marginBottom: '22px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  📊 Classroom Payment Summary ({selectedClassroomDetails.classroom?.className})
                </div>
                <div className={styles.privateSummaryGrid}>
                  <div className={styles.summaryTile}>
                    <span className={styles.summaryTileLabel}>Total Enrolled Students</span>
                    <span className={styles.summaryTileVal}>
                      {selectedClassroomDetails.summary.totalEnrolledStudents}
                    </span>
                  </div>

                  <div className={styles.summaryTile}>
                    <span className={styles.summaryTileLabel}>Fully Paid Students</span>
                    <span className={`${styles.summaryTileVal} ${styles.summaryTileValSuccess}`}>
                      {selectedClassroomDetails.summary.fullyPaidStudents}
                    </span>
                  </div>

                  <div className={styles.summaryTile}>
                    <span className={styles.summaryTileLabel}>Partially Paid Students</span>
                    <span className={`${styles.summaryTileVal} ${styles.summaryTileValAmber}`}>
                      {selectedClassroomDetails.summary.partiallyPaidStudents}
                    </span>
                  </div>

                  <div className={styles.summaryTile}>
                    <span className={styles.summaryTileLabel}>Pending Payments</span>
                    <span className={`${styles.summaryTileVal} ${styles.summaryTileValAmber}`}>
                      {selectedClassroomDetails.summary.pendingPayments}
                    </span>
                  </div>

                  <div className={styles.summaryTile}>
                    <span className={styles.summaryTileLabel}>Total Amount Collected</span>
                    <span className={`${styles.summaryTileVal} ${styles.summaryTileValSuccess}`}>
                      ₹{selectedClassroomDetails.summary.totalAmountCollected.toLocaleString()}
                    </span>
                  </div>

                  <div className={styles.summaryTile}>
                    <span className={styles.summaryTileLabel}>Total Outstanding Amount</span>
                    <span className={`${styles.summaryTileVal} ${styles.summaryTileValPrimary}`}>
                      ₹{selectedClassroomDetails.summary.totalOutstandingAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* B. Individual Student Payment Records Table */}
            <div>
              <div className={styles.sectionHeader}>
                <div>
                  <h3 className={styles.sectionTitle}>
                    <span>👥 Individual Student Payment Records</span>
                  </h3>
                  <p className={styles.sectionSubtitle}>
                    Real-time payment audit for every student enrolled in this private classroom.
                  </p>
                </div>
              </div>

              {/* Filter Row */}
              <div className={styles.filterRow}>
                <input
                  type="text"
                  placeholder="Search student name or ID..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className={styles.searchInput}
                />
                <select
                  value={studentStatusFilter}
                  onChange={(e) => setStudentStatusFilter(e.target.value)}
                  className={styles.selectInput}
                >
                  <option value="ALL">All Payment Statuses</option>
                  <option value="Paid">Paid</option>
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Failed">Failed</option>
                  <option value="Refunded">Refunded</option>
                  <option value="Fee Waived">Fee Waived</option>
                </select>
              </div>

              {/* Student Table */}
              {filteredStudents.length === 0 ? (
                <div className={styles.zeroStateBox}>
                  <div className={styles.zeroStateIcon}>👥</div>
                  <div className={styles.zeroStateTitle}>No student payments recorded yet</div>
                  <p className={styles.zeroStateText}>
                    No student payments recorded yet. Student-wise payment information will appear here when payments are made.
                  </p>
                </div>
              ) : (
                <div className={styles.tableResponsive}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Student Name</th>
                        <th>Student ID</th>
                        <th>Classroom</th>
                        <th>Fee Amount</th>
                        <th>Amount Paid</th>
                        <th>Outstanding Balance</th>
                        <th>Last Payment Date</th>
                        <th>Payment Status</th>
                        <th style={{ textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((st) => (
                        <tr key={st.studentId}>
                          <td>
                            <strong>{st.studentName}</strong>
                            {st.studentEmail && (
                              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                {st.studentEmail}
                              </div>
                            )}
                          </td>
                          <td>
                            <code style={{ fontSize: '0.78rem' }}>{st.studentId}</code>
                          </td>
                          <td>{st.classroom}</td>
                          <td>₹{st.feeAmount}</td>
                          <td style={{ fontWeight: 700, color: st.amountPaid > 0 ? '#15803D' : '#64748B' }}>
                            ₹{st.amountPaid}
                          </td>
                          <td style={{ fontWeight: 700, color: st.outstandingBalance > 0 ? '#B45309' : '#15803D' }}>
                            ₹{st.outstandingBalance}
                          </td>
                          <td>
                            {st.lastPaymentDate
                              ? new Date(st.lastPaymentDate).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })
                              : 'None'}
                          </td>
                          <td>
                            <span className={getStatusBadgeClass(st.paymentStatus)}>
                              {st.paymentStatus}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className={styles.btnViewHistory}
                              onClick={() => handleOpenStudentHistory(st.studentId)}
                            >
                              <span>📜 View Payment History</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* C. INDIVIDUAL STUDENT PAYMENT HISTORY MODAL                                */}
      {/* ========================================================================= */}
      {historyModalOpen && (
        <div className={styles.modalBackdrop} onClick={() => setHistoryModalOpen(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                📜 Student Payment History &bull; {studentHistory?.studentName || 'Student'}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setHistoryModalOpen(false)}
              >
                &times;
              </button>
            </div>

            <div className={styles.modalBody}>
              {historyLoading ? (
                <div style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                  Loading payment history...
                </div>
              ) : studentHistory ? (
                <>
                  <div className={styles.studentMetaGrid}>
                    <div>
                      <div className={styles.metaItemLabel}>Student Name &amp; ID</div>
                      <div className={styles.metaItemValue}>
                        {studentHistory.studentName} (<code>{studentHistory.studentId}</code>)
                      </div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Private Classroom</div>
                      <div className={styles.metaItemValue}>{studentHistory.privateClassroomName}</div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Configured Fee</div>
                      <div className={styles.metaItemValue}>₹{studentHistory.configuredFee}</div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Total Amount Paid</div>
                      <div className={styles.metaItemValue} style={{ color: '#16A34A' }}>
                        ₹{studentHistory.totalAmountPaid}
                      </div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Outstanding Balance</div>
                      <div className={styles.metaItemValue} style={{ color: '#D97706' }}>
                        ₹{studentHistory.outstandingBalance}
                      </div>
                    </div>
                    <div>
                      <div className={styles.metaItemLabel}>Overall Status</div>
                      <div className={styles.metaItemValue}>
                        <span className={getStatusBadgeClass(studentHistory.paymentStatus)}>
                          {studentHistory.paymentStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#1E293B' }}>
                      Transaction Records ({studentHistory.paymentHistory.length})
                    </h4>
                    {studentHistory.paymentHistory.length === 0 ? (
                      <div className={styles.zeroStateBox}>
                        <div className={styles.zeroStateTitle}>No transactions recorded</div>
                        <p className={styles.zeroStateText}>
                          This student has not completed any payment transactions yet.
                        </p>
                      </div>
                    ) : (
                      <div className={styles.tableResponsive}>
                        <table className={styles.dataTable}>
                          <thead>
                            <tr>
                              <th>Transaction ID</th>
                              <th>Payment Date</th>
                              <th>Period</th>
                              <th>Amount Paid</th>
                              <th>Method</th>
                              <th>Reference</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {studentHistory.paymentHistory.map((h, idx) => (
                              <tr key={idx}>
                                <td>
                                  <code>{h.transactionId}</code>
                                </td>
                                <td>
                                  {h.paymentDate
                                    ? new Date(h.paymentDate).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                      })
                                    : 'N/A'}
                                </td>
                                <td>{h.paymentPeriod}</td>
                                <td style={{ fontWeight: 800, color: '#15803D' }}>₹{h.amountPaid}</td>
                                <td>{h.paymentMethod}</td>
                                <td>
                                  <code>{h.paymentReference}</code>
                                </td>
                                <td>
                                  <span className={getStatusBadgeClass(h.status)}>{h.status}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RECORD AUTHORIZED NGO PAYMENT */}
      {showNgoModal && (
        <div className={styles.modalBackdrop} onClick={() => setShowNgoModal(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>🏛️ Record Authorized NGO Grant/Payment</h3>
              <button type="button" className={styles.modalClose} onClick={() => setShowNgoModal(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleNgoPaymentSubmit}>
              <div className={styles.modalBody}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                    Select Public Classroom
                  </label>
                  <select
                    value={ngoForm.classroomId}
                    onChange={(e) => setNgoForm({ ...ngoForm, classroomId: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    required
                  >
                    {(publicData?.classrooms || []).map((c) => (
                      <option key={c.classroomId} value={c.classroomId}>
                        {c.classroomName} ({c.subject})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                    Partner NGO Name
                  </label>
                  <input
                    type="text"
                    value={ngoForm.ngoName}
                    onChange={(e) => setNgoForm({ ...ngoForm, ngoName: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Agreement Reference
                    </label>
                    <input
                      type="text"
                      value={ngoForm.agreementReference}
                      onChange={(e) => setNgoForm({ ...ngoForm, agreementReference: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Teaching Period
                    </label>
                    <input
                      type="text"
                      value={ngoForm.teachingPeriod}
                      onChange={(e) => setNgoForm({ ...ngoForm, teachingPeriod: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Disbursement Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={ngoForm.amount}
                      onChange={(e) => setNgoForm({ ...ngoForm, amount: Number(e.target.value) })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Payment Period
                    </label>
                    <input
                      type="text"
                      value={ngoForm.paymentPeriod}
                      onChange={(e) => setNgoForm({ ...ngoForm, paymentPeriod: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setShowNgoModal(false)}
                    style={{ background: '#E2E8F0', border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ background: '#7C18D4', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Save Authorized NGO Payment
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RECORD STUDENT PAYMENT */}
      {showStudentPaymentModal && (
        <div className={styles.modalBackdrop} onClick={() => setShowStudentPaymentModal(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>🔐 Record Student Payment / Waiver</h3>
              <button type="button" className={styles.modalClose} onClick={() => setShowStudentPaymentModal(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleStudentPaymentSubmit}>
              <div className={styles.modalBody}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                    Student Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Priyadharshini K"
                    value={studentPaymentForm.studentName}
                    onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, studentName: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Student ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. std-1082"
                      value={studentPaymentForm.studentId}
                      onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, studentId: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Payment Method
                    </label>
                    <select
                      value={studentPaymentForm.paymentMethod}
                      onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, paymentMethod: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    >
                      <option value="UPI">UPI (Google Pay / PhonePe)</option>
                      <option value="NET_BANKING">Net Banking</option>
                      <option value="DEBIT_CARD">Debit Card</option>
                      <option value="CREDIT_CARD">Credit Card</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      value={studentPaymentForm.amountPaid}
                      onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, amountPaid: Number(e.target.value) })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      required={!studentPaymentForm.isWaived}
                      disabled={studentPaymentForm.isWaived}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                      Status
                    </label>
                    <select
                      value={studentPaymentForm.status}
                      onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, status: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                      disabled={studentPaymentForm.isWaived}
                    >
                      <option value="Paid">Paid</option>
                      <option value="Partially Paid">Partially Paid</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </div>
                </div>

                <div style={{ background: '#FAF5FF', padding: '12px', borderRadius: '8px', border: '1px solid #E9D5FF' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 700, color: '#581C87', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={studentPaymentForm.isWaived}
                      onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, isWaived: e.target.checked })}
                    />
                    <span>Authorize Official Fee Waiver (Merit / Inclusive Scholarship)</span>
                  </label>
                  {studentPaymentForm.isWaived && (
                    <div style={{ marginTop: '8px' }}>
                      <input
                        type="text"
                        placeholder="Reason for fee waiver (e.g., First Generation Rural Learner Grant)..."
                        value={studentPaymentForm.waivedReason}
                        onChange={(e) => setStudentPaymentForm({ ...studentPaymentForm, waivedReason: e.target.value })}
                        style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                        required
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setShowStudentPaymentModal(false)}
                    style={{ background: '#E2E8F0', border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ background: '#7C18D4', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Save Student Payment Record
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
