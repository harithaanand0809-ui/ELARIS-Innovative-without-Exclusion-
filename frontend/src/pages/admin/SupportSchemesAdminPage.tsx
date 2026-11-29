import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const SupportSchemesAdminPage: React.FC = () => {
  // Top-level Admin Section Tab
  const [activeAdminTab, setActiveAdminTab] = useState<'health' | 'food' | 'transport'>('health');

  // ─────────────────────────────────────────────────────────────
  // 1. HEALTH & WELLNESS SCHEMES STATE
  // ─────────────────────────────────────────────────────────────
  const [schemes, setSchemes] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Student Welfare Requests State
  const [welfareRequests, setWelfareRequests] = useState<any[]>([]);
  const [welfareLoading, setWelfareLoading] = useState<boolean>(true);

  // Filters State
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string>('All');
  const [sector, setSector] = useState<string>('All');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState<string>('All');

  // Add / Edit Health Scheme Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [categoryVal, setCategoryVal] = useState('Student Healthcare');
  const [subCategoryVal, setSubCategoryVal] = useState('College Healthcare Support');
  const [sectorVal, setSectorVal] = useState('State Government');
  const [coverageTypeVal, setCoverageTypeVal] = useState('Free Healthcare');
  const [financialAssistance, setFinancialAssistance] = useState('Free Diagnostics & Consultation');
  const [description, setDescription] = useState('');
  const [benefits, setBenefits] = useState('Comprehensive healthcare evaluation and preventive care');
  const [eligibility, setEligibility] = useState('Enrolled student in recognized educational institution');
  const [officialUrl, setOfficialUrl] = useState('https://tnhealth.org');
  const [emergencyContact, setEmergencyContact] = useState('108 / 104');
  const [stateVal, setStateVal] = useState('Tamil Nadu');

  // Bulk CSV Import Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importData, setImportData] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Welfare Request Review Modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [reviewStatus, setReviewStatus] = useState<string>('Approved');
  const [adminRemarks, setAdminRemarks] = useState<string>('');
  const [requiredFollowup, setRequiredFollowup] = useState<string>('');

  // ─────────────────────────────────────────────────────────────
  // 2. CAMPUS FOOD & NUTRITION STATE
  // ─────────────────────────────────────────────────────────────
  const [foodSchemes, setFoodSchemes] = useState<any[]>([]);
  const [foodAnalytics, setFoodAnalytics] = useState<any>(null);
  const [foodTotalCount, setFoodTotalCount] = useState<number>(0);
  const [foodPage, setFoodPage] = useState<number>(1);
  const [foodTotalPages, setFoodTotalPages] = useState<number>(1);
  const [foodLoading, setFoodLoading] = useState<boolean>(true);

  const [foodSearch, setFoodSearch] = useState<string>('');
  const [foodCategory, setFoodCategory] = useState<string>('All');
  const [foodProviderType, setFoodProviderType] = useState<string>('All');
  const [foodIsVerifiedFilter, setFoodIsVerifiedFilter] = useState<string>('All');

  const [foodRequests, setFoodRequests] = useState<any[]>([]);
  const [foodRequestsLoading, setFoodRequestsLoading] = useState<boolean>(true);

  // Food Add/Edit Modal
  const [foodModalOpen, setFoodModalOpen] = useState<boolean>(false);
  const [foodEditingId, setFoodEditingId] = useState<string | null>(null);
  const [foodTitle, setFoodTitle] = useState('');
  const [foodProvider, setFoodProvider] = useState('');
  const [foodCategoryVal, setFoodCategoryVal] = useState('Campus Meal Support');
  const [foodProviderTypeVal, setFoodProviderTypeVal] = useState('State Government');
  const [foodCoverageTypeVal, setFoodCoverageTypeVal] = useState('Free Meals');
  const [foodFinancialVal, setFoodFinancialVal] = useState('Free Wholesome Daily Lunch');
  const [foodDesc, setFoodDesc] = useState('');
  const [foodBenefits, setFoodBenefits] = useState('Daily wholesome nutritious meal for students');
  const [foodEligibility, setFoodEligibility] = useState('Enrolled student with valid ID');
  const [foodUrl, setFoodUrl] = useState('https://nfsa.gov.in');
  const [foodHotline, setFoodHotline] = useState('1967 / 1800-180-2087');
  const [foodStateVal, setFoodStateVal] = useState('Tamil Nadu');

  // Food Request Review Modal
  const [foodReviewModalOpen, setFoodReviewModalOpen] = useState<boolean>(false);
  const [selectedFoodRequest, setSelectedFoodRequest] = useState<any | null>(null);
  const [foodReviewStatus, setFoodReviewStatus] = useState<string>('Approved');
  const [foodAdminRemarks, setFoodAdminRemarks] = useState<string>('');
  const [foodFollowup, setFoodFollowup] = useState<string>('');

  // ─────────────────────────────────────────────────────────────
  // 3. TRANSPORT CONCESSIONS & TRAVEL PASSES STATE
  // ─────────────────────────────────────────────────────────────
  const [transportSchemes, setTransportSchemes] = useState<any[]>([]);
  const [transportAnalytics, setTransportAnalytics] = useState<any>(null);
  const [transportTotalCount, setTransportTotalCount] = useState<number>(0);
  const [transportPage, setTransportPage] = useState<number>(1);
  const [transportTotalPages, setTransportTotalPages] = useState<number>(1);
  const [transportLoading, setTransportLoading] = useState<boolean>(true);

  const [transportSearch, setTransportSearch] = useState<string>('');
  const [transportCategory, setTransportCategory] = useState<string>('All');
  const [transportStateFilter, setTransportStateFilter] = useState<string>('All');
  const [transportIsFreeFilter, setTransportIsFreeFilter] = useState<string>('All');
  const [transportIsVerifiedFilter, setTransportIsVerifiedFilter] = useState<string>('All');

  const [transportApplications, setTransportApplications] = useState<any[]>([]);
  const [transportApplicationsLoading, setTransportApplicationsLoading] = useState<boolean>(true);

  // Transport Add/Edit Modal
  const [transportModalOpen, setTransportModalOpen] = useState<boolean>(false);
  const [transportEditingId, setTransportEditingId] = useState<string | null>(null);
  const [transportTitle, setTransportTitle] = useState('');
  const [transportProvider, setTransportProvider] = useState('');
  const [transportCategoryVal, setTransportCategoryVal] = useState('Government Bus Passes');
  const [transportStateVal, setTransportStateVal] = useState('Tamil Nadu');
  const [transportTypeVal, setTransportTypeVal] = useState('Bus');
  const [transportBenefitTypeVal, setTransportBenefitTypeVal] = useState('FREE TRAVEL');
  const [transportCostVal, setTransportCostVal] = useState('100% Free / Zero Cost');
  const [transportDesc, setTransportDesc] = useState('');
  const [transportBenefits, setTransportBenefits] = useState('Free daily commuter bus pass');
  const [transportEligibility, setTransportEligibility] = useState('Enrolled student with valid ID');
  const [transportUrl, setTransportUrl] = useState('https://www.tnstc.in');
  const [transportHotline, setTransportHotline] = useState('044-23455801 / 1800-425-6151');

  // Transport Application Review Modal
  const [transportReviewModalOpen, setTransportReviewModalOpen] = useState<boolean>(false);
  const [selectedTransportApp, setSelectedTransportApp] = useState<any | null>(null);
  const [transportReviewStatus, setTransportReviewStatus] = useState<string>('Approved');
  const [transportAdminRemarks, setTransportAdminRemarks] = useState<string>('');
  const [transportValidity, setTransportValidity] = useState<string>('Academic Year 2026-27');

  // ─────────────────────────────────────────────────────────────
  // FETCH HANDLERS
  // ─────────────────────────────────────────────────────────────
  const fetchAnalytics = useCallback(async () => {
    try {
      const data = await adminService.getHealthWellnessAnalytics();
      setAnalytics(data);
    } catch (e) {
      console.error('Failed to fetch health wellness analytics:', e);
    }
  }, []);

  const fetchSchemes = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      try {
        const res = await adminService.getHealthWellnessSchemes({
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          sector: sector !== 'All' ? sector : undefined,
          isVerified: isVerifiedFilter !== 'All' ? isVerifiedFilter === 'true' : undefined,
          page: targetPage,
          limit: 12,
        });
        if (res && res.schemes) {
          setSchemes(res.schemes);
          setTotalCount(res.total || 0);
          setPage(res.page || targetPage);
          setTotalPages(res.totalPages || 1);
        }
      } catch (e) {
        console.error('Failed to fetch health schemes:', e);
      } finally {
        setLoading(false);
      }
    },
    [search, category, sector, isVerifiedFilter]
  );

  const fetchWelfareRequests = useCallback(async () => {
    setWelfareLoading(true);
    try {
      const res = await adminService.getAdminWelfareRequests({ limit: 50 });
      if (res && res.requests) {
        setWelfareRequests(res.requests);
      }
    } catch (e) {
      console.error('Failed to fetch welfare requests:', e);
    } finally {
      setWelfareLoading(false);
    }
  }, []);

  const fetchFoodAnalytics = useCallback(async () => {
    try {
      const data = await adminService.getFoodNutritionAnalytics();
      setFoodAnalytics(data);
    } catch (e) {
      console.error('Failed to fetch food analytics:', e);
    }
  }, []);

  const fetchFoodSchemes = useCallback(
    async (targetPage = 1) => {
      setFoodLoading(true);
      try {
        const res = await adminService.getFoodNutritionSchemes({
          search: foodSearch.trim() || undefined,
          category: foodCategory !== 'All' ? foodCategory : undefined,
          providerType: foodProviderType !== 'All' ? foodProviderType : undefined,
          isVerified: foodIsVerifiedFilter !== 'All' ? foodIsVerifiedFilter === 'true' : undefined,
          page: targetPage,
          limit: 12,
        });
        if (res && res.schemes) {
          setFoodSchemes(res.schemes);
          setFoodTotalCount(res.total || 0);
          setFoodPage(res.page || targetPage);
          setFoodTotalPages(res.totalPages || 1);
        }
      } catch (e) {
        console.error('Failed to fetch food schemes:', e);
      } finally {
        setFoodLoading(false);
      }
    },
    [foodSearch, foodCategory, foodProviderType, foodIsVerifiedFilter]
  );

  const fetchFoodRequests = useCallback(async () => {
    setFoodRequestsLoading(true);
    try {
      const res = await adminService.getAdminFoodSupportRequests({ limit: 50 });
      if (res && res.requests) {
        setFoodRequests(res.requests);
      }
    } catch (e) {
      console.error('Failed to fetch food requests:', e);
    } finally {
      setFoodRequestsLoading(false);
    }
  }, []);

  const fetchTransportAnalytics = useCallback(async () => {
    try {
      const data = await adminService.getTransportAnalytics();
      setTransportAnalytics(data);
    } catch (e) {
      console.error('Failed to fetch transport analytics:', e);
    }
  }, []);

  const fetchTransportSchemes = useCallback(
    async (targetPage = 1) => {
      setTransportLoading(true);
      try {
        const res = await adminService.getTransportSchemes({
          search: transportSearch.trim() || undefined,
          category: transportCategory !== 'All' ? transportCategory : undefined,
          state: transportStateFilter !== 'All' ? transportStateFilter : undefined,
          isFree: transportIsFreeFilter !== 'All' ? transportIsFreeFilter === 'true' : undefined,
          isVerified: transportIsVerifiedFilter !== 'All' ? transportIsVerifiedFilter === 'true' : undefined,
          page: targetPage,
          limit: 12,
        });
        if (res && res.schemes) {
          setTransportSchemes(res.schemes);
          setTransportTotalCount(res.total || 0);
          setTransportPage(res.page || targetPage);
          setTransportTotalPages(res.totalPages || 1);
        }
      } catch (e) {
        console.error('Failed to fetch transport schemes:', e);
      } finally {
        setTransportLoading(false);
      }
    },
    [transportSearch, transportCategory, transportStateFilter, transportIsFreeFilter, transportIsVerifiedFilter]
  );

  const fetchTransportApplications = useCallback(async () => {
    setTransportApplicationsLoading(true);
    try {
      const res = await adminService.getAdminTransportApplications({ limit: 50 });
      if (res && res.applications) {
        setTransportApplications(res.applications);
      }
    } catch (e) {
      console.error('Failed to fetch transport applications:', e);
    } finally {
      setTransportApplicationsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
    fetchSchemes(1);
    fetchWelfareRequests();

    fetchFoodAnalytics();
    fetchFoodSchemes(1);
    fetchFoodRequests();

    fetchTransportAnalytics();
    fetchTransportSchemes(1);
    fetchTransportApplications();
  }, [
    fetchAnalytics,
    fetchSchemes,
    fetchWelfareRequests,
    fetchFoodAnalytics,
    fetchFoodSchemes,
    fetchFoodRequests,
    fetchTransportAnalytics,
    fetchTransportSchemes,
    fetchTransportApplications,
  ]);

  // ─────────────────────────────────────────────────────────────
  // HEALTH ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setProvider('');
    setCategoryVal('Student Healthcare');
    setSubCategoryVal('College Healthcare Support');
    setSectorVal('State Government');
    setCoverageTypeVal('Free Healthcare');
    setFinancialAssistance('Free Healthcare');
    setDescription('');
    setBenefits('Comprehensive healthcare evaluation and preventive care');
    setEligibility('Enrolled student');
    setOfficialUrl('https://tnhealth.org');
    setEmergencyContact('108 / 104');
    setStateVal('Tamil Nadu');
    setModalOpen(true);
  };

  const handleOpenEdit = (s: any) => {
    setEditingId(s.id || s.schemeId);
    setTitle(s.title || '');
    setProvider(s.provider || '');
    setCategoryVal(s.category || 'Student Healthcare');
    setSubCategoryVal(s.subCategory || 'College Healthcare Support');
    setSectorVal(s.sector || 'State Government');
    setCoverageTypeVal(s.coverageType || 'Free Healthcare');
    setFinancialAssistance(s.financialAssistance || 'Free Healthcare');
    setDescription(s.description || '');
    setBenefits(s.benefits || '');
    setEligibility(s.eligibilityCriteria?.join(', ') || 'Enrolled student');
    setOfficialUrl(s.officialApplicationUrl || s.officialSourceUrl || 'https://nha.gov.in');
    setEmergencyContact(s.emergencyContact || '108 / 104');
    setStateVal(s.states?.[0] || 'Tamil Nadu');
    setModalOpen(true);
  };

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !provider.trim()) return;
    try {
      const payload = {
        title: title.trim(),
        provider: provider.trim(),
        category: categoryVal,
        subCategory: subCategoryVal,
        sector: sectorVal,
        coverageType: coverageTypeVal,
        financialAssistance,
        description: description.trim(),
        benefits: benefits.trim(),
        eligibilityCriteria: [eligibility.trim()],
        states: [stateVal, 'All India'],
        officialApplicationUrl: officialUrl.trim(),
        officialSourceUrl: officialUrl.trim(),
        emergencyContact: emergencyContact.trim(),
      };

      if (editingId) {
        await adminService.updateHealthWellnessScheme(editingId, payload);
        alert('Scheme updated successfully.');
      } else {
        await adminService.createHealthWellnessScheme(payload);
        alert('Health & Wellness scheme published to student explorer!');
      }
      setModalOpen(false);
      fetchSchemes(page);
      fetchAnalytics();
    } catch (err: any) {
      alert('Failed to save scheme.');
    }
  };

  const handleToggleVerification = async (schemeId: string, currentStatus: boolean) => {
    try {
      await adminService.updateHealthWellnessSchemeStatus(schemeId, {
        isVerified: !currentStatus,
        verificationStatus: !currentStatus ? 'VERIFIED' : 'UNDER_REVIEW',
      });
      fetchSchemes(page);
      fetchAnalytics();
    } catch (err) {
      alert('Action failed.');
    }
  };

  const handleDeleteScheme = async (schemeId: string, schemeName: string) => {
    if (!window.confirm(`Permanently delete scheme: "${schemeName}"?`)) return;
    try {
      await adminService.deleteHealthWellnessScheme(schemeId);
      fetchSchemes(page);
      fetchAnalytics();
    } catch (err) {
      alert('Failed to delete scheme.');
    }
  };

  const handleOpenReview = (reqItem: any) => {
    setSelectedRequest(reqItem);
    setReviewStatus(reqItem.requestStatus || reqItem.status || 'Approved');
    setAdminRemarks(reqItem.adminRemarks || 'Approved based on student medical documentation.');
    setRequiredFollowup(reqItem.requiredFollowup || '');
    setReviewModalOpen(true);
  };

  const handleSaveReview = async () => {
    if (!selectedRequest) return;
    try {
      const requestId = selectedRequest.requestId || selectedRequest.id;
      await adminService.updateAdminWelfareRequestStatus(requestId, {
        status: reviewStatus,
        requestStatus: reviewStatus,
        adminRemarks,
        requiredFollowup,
      });
      alert(`Welfare request updated to: ${reviewStatus}`);
      setReviewModalOpen(false);
      fetchWelfareRequests();
      fetchAnalytics();
    } catch (err) {
      alert('Failed to update request.');
    }
  };

  // ─────────────────────────────────────────────────────────────
  // FOOD ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleOpenCreateFood = () => {
    setFoodEditingId(null);
    setFoodTitle('');
    setFoodProvider('');
    setFoodCategoryVal('Campus Meal Support');
    setFoodProviderTypeVal('State Government');
    setFoodCoverageTypeVal('Free Meals');
    setFoodFinancialVal('Free Wholesome Daily Lunch');
    setFoodDesc('');
    setFoodBenefits('Daily wholesome nutritious meal for students');
    setFoodEligibility('Enrolled student with valid ID');
    setFoodUrl('https://nfsa.gov.in');
    setFoodHotline('1967 / 1800-180-2087');
    setFoodStateVal('Tamil Nadu');
    setFoodModalOpen(true);
  };

  const handleOpenEditFood = (s: any) => {
    setFoodEditingId(s.id || s.schemeId);
    setFoodTitle(s.title || '');
    setFoodProvider(s.provider || '');
    setFoodCategoryVal(s.category || 'Campus Meal Support');
    setFoodProviderTypeVal(s.providerType || 'State Government');
    setFoodCoverageTypeVal(s.coverageType || 'Free Meals');
    setFoodFinancialVal(s.financialAssistance || 'Free Wholesome Daily Lunch');
    setFoodDesc(s.description || '');
    setFoodBenefits(s.benefits || '');
    setFoodEligibility(s.eligibilityCriteria?.join(', ') || 'Enrolled student');
    setFoodUrl(s.officialApplicationUrl || s.officialSourceUrl || 'https://nfsa.gov.in');
    setFoodHotline(s.emergencyContact || '1967');
    setFoodStateVal(s.states?.[0] || 'Tamil Nadu');
    setFoodModalOpen(true);
  };

  const handleSaveFoodScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodTitle.trim() || !foodProvider.trim()) return;
    try {
      const payload = {
        title: foodTitle.trim(),
        provider: foodProvider.trim(),
        category: foodCategoryVal,
        providerType: foodProviderTypeVal,
        coverageType: foodCoverageTypeVal,
        financialAssistance: foodFinancialVal,
        description: foodDesc.trim(),
        benefits: foodBenefits.trim(),
        eligibilityCriteria: [foodEligibility.trim()],
        states: [foodStateVal, 'All India'],
        officialApplicationUrl: foodUrl.trim(),
        officialSourceUrl: foodUrl.trim(),
        emergencyContact: foodHotline.trim(),
      };

      if (foodEditingId) {
        await adminService.updateFoodNutritionScheme(foodEditingId, payload);
        alert('Food scheme updated successfully.');
      } else {
        await adminService.createFoodNutritionScheme(payload);
        alert('Food & Nutrition scheme published to student explorer!');
      }
      setFoodModalOpen(false);
      fetchFoodSchemes(foodPage);
      fetchFoodAnalytics();
    } catch (err: any) {
      alert('Failed to save food scheme.');
    }
  };

  const handleToggleFoodVerification = async (schemeId: string, currentStatus: boolean) => {
    try {
      await adminService.updateFoodNutritionSchemeStatus(schemeId, {
        isVerified: !currentStatus,
        verificationStatus: !currentStatus ? 'VERIFIED' : 'UNDER_REVIEW',
      });
      fetchFoodSchemes(foodPage);
      fetchFoodAnalytics();
    } catch (err) {
      alert('Action failed.');
    }
  };

  const handleDeleteFoodScheme = async (schemeId: string, schemeName: string) => {
    if (!window.confirm(`Permanently delete food scheme: "${schemeName}"?`)) return;
    try {
      await adminService.deleteFoodNutritionScheme(schemeId);
      fetchFoodSchemes(foodPage);
      fetchFoodAnalytics();
    } catch (err) {
      alert('Failed to delete food scheme.');
    }
  };

  const handleOpenReviewFood = (reqItem: any) => {
    setSelectedFoodRequest(reqItem);
    setFoodReviewStatus(reqItem.requestStatus || reqItem.status || 'Approved');
    setFoodAdminRemarks(reqItem.adminRemarks || 'Approved. Student allocated monthly campus dining voucher.');
    setFoodFollowup(reqItem.requiredFollowup || '');
    setFoodReviewModalOpen(true);
  };

  const handleSaveFoodReview = async () => {
    if (!selectedFoodRequest) return;
    try {
      const requestId = selectedFoodRequest.requestId || selectedFoodRequest.id;
      await adminService.updateAdminFoodSupportRequestStatus(requestId, {
        status: foodReviewStatus,
        requestStatus: foodReviewStatus,
        adminRemarks: foodAdminRemarks,
        requiredFollowup: foodFollowup,
      });
      alert(`Food support request updated to: ${foodReviewStatus}`);
      setFoodReviewModalOpen(false);
      fetchFoodRequests();
      fetchFoodAnalytics();
    } catch (err) {
      alert('Failed to update request.');
    }
  };

  // ─────────────────────────────────────────────────────────────
  // TRANSPORT ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleOpenCreateTransport = () => {
    setTransportEditingId(null);
    setTransportTitle('');
    setTransportProvider('TNSTC');
    setTransportCategoryVal('Government Bus Passes');
    setTransportStateVal('Tamil Nadu');
    setTransportTypeVal('Bus');
    setTransportBenefitTypeVal('FREE TRAVEL');
    setTransportCostVal('100% Free / Zero Cost');
    setTransportDesc('');
    setTransportBenefits('Free daily commuter bus pass');
    setTransportEligibility('Enrolled student with valid ID');
    setTransportUrl('https://www.tnstc.in');
    setTransportHotline('044-23455801 / 1800-425-6151');
    setTransportModalOpen(true);
  };

  const handleOpenEditTransport = (s: any) => {
    setTransportEditingId(s.id || s.schemeId);
    setTransportTitle(s.title || '');
    setTransportProvider(s.provider || '');
    setTransportCategoryVal(s.category || 'Government Bus Passes');
    setTransportStateVal(s.state || 'Tamil Nadu');
    setTransportTypeVal(s.transportType || 'Bus');
    setTransportBenefitTypeVal(s.benefitType || 'FREE TRAVEL');
    setTransportCostVal(s.studentTravelCost || '100% Free / Zero Cost');
    setTransportDesc(s.description || '');
    setTransportBenefits(s.benefits || '');
    setTransportEligibility(s.eligibilityCriteria?.join(', ') || 'Enrolled student');
    setTransportUrl(s.officialApplicationUrl || s.officialSourceUrl || 'https://www.tnstc.in');
    setTransportHotline(s.emergencyContact || '1800-425-6151');
    setTransportModalOpen(true);
  };

  const handleSaveTransportScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transportTitle.trim() || !transportProvider.trim()) return;
    try {
      const isFree = transportBenefitTypeVal === 'FREE TRAVEL';
      const payload = {
        title: transportTitle.trim(),
        provider: transportProvider.trim(),
        category: transportCategoryVal,
        state: transportStateVal,
        transportType: transportTypeVal,
        benefitType: transportBenefitTypeVal,
        isFree,
        studentTravelCost: transportCostVal,
        description: transportDesc.trim(),
        benefits: transportBenefits.trim(),
        eligibilityCriteria: [transportEligibility.trim()],
        officialApplicationUrl: transportUrl.trim(),
        officialSourceUrl: transportUrl.trim(),
        emergencyContact: transportHotline.trim(),
      };

      if (transportEditingId) {
        await adminService.updateTransportScheme(transportEditingId, payload);
        alert('Transport scheme updated successfully.');
      } else {
        await adminService.createTransportScheme(payload);
        alert('Transport scheme published to student explorer!');
      }
      setTransportModalOpen(false);
      fetchTransportSchemes(transportPage);
      fetchTransportAnalytics();
    } catch (err: any) {
      alert('Failed to save transport scheme.');
    }
  };

  const handleToggleTransportVerification = async (schemeId: string, currentStatus: boolean) => {
    try {
      await adminService.updateTransportSchemeStatus(schemeId, {
        isVerified: !currentStatus,
        verificationStatus: !currentStatus ? 'VERIFIED' : 'UNDER_REVIEW',
      });
      fetchTransportSchemes(transportPage);
      fetchTransportAnalytics();
    } catch (err) {
      alert('Action failed.');
    }
  };

  const handleDeleteTransportScheme = async (schemeId: string, schemeName: string) => {
    if (!window.confirm(`Permanently delete transport scheme: "${schemeName}"?`)) return;
    try {
      await adminService.deleteTransportScheme(schemeId);
      fetchTransportSchemes(transportPage);
      fetchTransportAnalytics();
    } catch (err) {
      alert('Failed to delete transport scheme.');
    }
  };

  const handleOpenReviewTransport = (appItem: any) => {
    setSelectedTransportApp(appItem);
    setTransportReviewStatus(appItem.applicationStatus || appItem.status || 'Approved');
    setTransportAdminRemarks(appItem.adminRemarks || 'Approved. Student transit pass endorsed for current academic session.');
    setTransportValidity(appItem.validityPeriod || 'Academic Year 2026-27');
    setTransportReviewModalOpen(true);
  };

  const handleSaveTransportReview = async () => {
    if (!selectedTransportApp) return;
    try {
      const appId = selectedTransportApp.applicationId || selectedTransportApp.id;
      await adminService.updateAdminTransportApplicationStatus(appId, {
        status: transportReviewStatus,
        applicationStatus: transportReviewStatus,
        adminRemarks: transportAdminRemarks,
        validityPeriod: transportValidity,
      });
      alert(`Travel pass application updated to: ${transportReviewStatus}`);
      setTransportReviewModalOpen(false);
      fetchTransportApplications();
      fetchTransportAnalytics();
    } catch (err) {
      alert('Failed to update application.');
    }
  };

  return (
    <div>
      {/* Top Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Campus Welfare & Support Administration</h1>
          <p className={styles.pageDesc}>
            Manage 1,000+ Health Schemes, 1,000+ Food Programs, and 1,000+ Transport Concessions & Travel Passes
          </p>
        </div>
      </div>

      {/* TOP-LEVEL TAB SWITCHER */}
      <div style={{ display: 'flex', gap: '12px', borderBottom: '2px solid #E2E8F0', marginBottom: '24px' }}>
        <button
          type="button"
          onClick={() => setActiveAdminTab('health')}
          style={{
            padding: '12px 20px',
            fontSize: '0.94rem',
            fontWeight: 800,
            color: activeAdminTab === 'health' ? '#7C18D4' : '#64748B',
            background: 'transparent',
            border: 'none',
            borderBottom: activeAdminTab === 'health' ? '3px solid #7C18D4' : '3px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          🏥 Health & Welfare Schemes (1,050+)
        </button>
        <button
          type="button"
          onClick={() => setActiveAdminTab('food')}
          style={{
            padding: '12px 20px',
            fontSize: '0.94rem',
            fontWeight: 800,
            color: activeAdminTab === 'food' ? '#7C18D4' : '#64748B',
            background: 'transparent',
            border: 'none',
            borderBottom: activeAdminTab === 'food' ? '3px solid #7C18D4' : '3px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          🍴 Campus Food & Nutrition Schemes (1,050+)
        </button>
        <button
          type="button"
          onClick={() => setActiveAdminTab('transport')}
          style={{
            padding: '12px 20px',
            fontSize: '0.94rem',
            fontWeight: 800,
            color: activeAdminTab === 'transport' ? '#7C18D4' : '#64748B',
            background: 'transparent',
            border: 'none',
            borderBottom: activeAdminTab === 'transport' ? '3px solid #7C18D4' : '3px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          🚌 Transport Concessions & Travel Passes (1,050+)
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: HEALTH & WELLNESS ADMINISTRATION
          ───────────────────────────────────────────────────────────── */}
      {activeAdminTab === 'health' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBottom: '16px' }}>
            <button type="button" className={styles.secondaryBtn} onClick={() => setImportModalOpen(true)}>
              📥 Bulk CSV Import
            </button>
            <button type="button" className={styles.primaryBtn} onClick={handleOpenCreate}>
              + Add New Health Scheme
            </button>
          </div>

          {/* KPI Stats Grid */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>TOTAL HEALTH SCHEMES</div>
              <div className={styles.statVal} style={{ color: '#7C18D4' }}>
                {analytics?.totalSchemes || totalCount || 1050}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Across all 28 States & Central Ministries
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>VERIFIED & ACTIVE</div>
              <div className={styles.statVal} style={{ color: '#059669' }}>
                {analytics?.verifiedSchemes || 1050}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Official health portals & hotlines verified
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>STUDENT WELFARE REQUESTS</div>
              <div className={styles.statVal} style={{ color: '#D97706' }}>
                {welfareRequests.length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Pending review: <strong>{analytics?.activeRequests || 0}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>APPROVED AID GRANTS</div>
              <div className={styles.statVal} style={{ color: '#0284C7' }}>
                {analytics?.approvedRequests || 0}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Direct institution assistance provided
              </div>
            </div>
          </div>

          {/* SECTION: HEALTH REQUESTS REVIEW TABLE */}
          <div className={styles.cardBox} style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Student Health & Welfare Requests</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Review and act on official student requests for medical aid, mental health support, and assistive devices
                </p>
              </div>
              <span className={`${styles.badge} ${styles.badgePurple}`}>
                {welfareRequests.length} Total Submissions
              </span>
            </div>

            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Student Name</th>
                    <th>Scheme / Support</th>
                    <th>Urgency</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Remarks</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {welfareLoading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '24px' }}>Loading requests...</td>
                    </tr>
                  ) : welfareRequests.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                        No welfare requests submitted yet.
                      </td>
                    </tr>
                  ) : (
                    welfareRequests.map((r) => (
                      <tr key={r.requestId || r.id}>
                        <td><code>{r.requestId || r.id}</code></td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{r.studentName}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{r.studentDepartment}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.schemeTitle}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{r.supportType}</div>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: r.urgencyLevel === 'Emergency' ? '#DC2626' : '#2563EB' }}>
                            {r.urgencyLevel}
                          </span>
                        </td>
                        <td>{new Date(r.submittedAt || r.createdAt).toLocaleDateString()}</td>
                        <td>
                          <span className={`${styles.badge} ${r.requestStatus === 'Approved' ? styles.badgeGreen : styles.badgeOrange}`}>
                            {r.requestStatus || r.status || 'Submitted'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.76rem', color: '#334155', maxWidth: '200px' }}>
                          {r.adminRemarks || '—'}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.primaryBtn}
                            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                            onClick={() => handleOpenReview(r)}
                          >
                            Review & Act
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION: 1,000+ HEALTH SCHEMES DIRECTORY */}
          <div className={styles.cardBox}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Health & Wellness Schemes Directory</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  {totalCount.toLocaleString()} Verified schemes active in ELARIS Student Portal
                </p>
              </div>
            </div>

            {/* Filter Row */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <input
                type="text"
                placeholder="Search health schemes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
                style={{ flex: 1, minWidth: '220px' }}
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
              >
                <option value="All">All Categories</option>
                <option value="Government Health Insurance">Government Health Insurance</option>
                <option value="Student Healthcare">Student Healthcare</option>
                <option value="Mental Health and Wellness">Mental Health and Wellness</option>
                <option value="Disability and Special Medical Support">Disability Support</option>
                <option value="Financial Medical Assistance">Financial Medical Assistance</option>
                <option value="Women and Girls' Health">Women and Girls' Health</option>
                <option value="Nutrition and Wellness">Nutrition and Wellness</option>
                <option value="State and District-Level Schemes">State & District-Level Schemes</option>
                <option value="Private and NGO Healthcare Support">Private & NGO Support</option>
              </select>
            </div>

            {/* Schemes Table */}
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Scheme ID</th>
                    <th>Scheme Name & Category</th>
                    <th>Provider</th>
                    <th>Assistance</th>
                    <th>Coverage Area</th>
                    <th>Verification</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '30px' }}>Loading health schemes...</td>
                    </tr>
                  ) : (
                    schemes.map((s) => (
                      <tr key={s.id || s.schemeId}>
                        <td><code>{s.id || s.schemeId}</code></td>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0F172A' }}>{s.title}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.category}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{s.provider}</div>
                          <span className={`${styles.badge} ${styles.badgePurple}`} style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
                            {s.sector}
                          </span>
                        </td>
                        <td style={{ color: '#059669', fontWeight: 800 }}>{s.financialAssistance}</td>
                        <td>{s.states?.slice(0, 2).join(', ') || 'All India'}</td>
                        <td>
                          <span className={`${styles.badge} ${s.isVerified ? styles.badgeGreen : styles.badgeOrange}`}>
                            {s.isVerified ? 'VERIFIED ✓' : 'UNVERIFIED'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              className={s.isVerified ? styles.dangerBtn : styles.successBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleToggleVerification(s.id || s.schemeId, s.isVerified)}
                            >
                              {s.isVerified ? 'Revoke' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleOpenEdit(s)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={styles.dangerBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#FEE2E2', color: '#DC2626' }}
                              onClick={() => handleDeleteScheme(s.id || s.schemeId, s.title)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={page <= 1}
                  onClick={() => fetchSchemes(page - 1)}
                >
                  &larr; Previous
                </button>
                <span style={{ fontSize: '0.82rem', color: '#475569' }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={page >= totalPages}
                  onClick={() => fetchSchemes(page + 1)}
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: CAMPUS FOOD & NUTRITION ADMINISTRATION
          ───────────────────────────────────────────────────────────── */}
      {activeAdminTab === 'food' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBottom: '16px' }}>
            <button type="button" className={styles.primaryBtn} onClick={handleOpenCreateFood}>
              + Add New Food Scheme
            </button>
          </div>

          {/* Food KPI Stats Grid */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>TOTAL FOOD SCHEMES</div>
              <div className={styles.statVal} style={{ color: '#7C18D4' }}>
                {foodAnalytics?.totalSchemes || foodTotalCount || 1050}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                16 Verified Categories across all 28 States
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>VERIFIED & ACTIVE</div>
              <div className={styles.statVal} style={{ color: '#059669' }}>
                {foodAnalytics?.verifiedSchemes || 1050}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Sourced from NFSA, PM POSHAN & State PDS
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>FOOD SUPPORT REQUESTS</div>
              <div className={styles.statVal} style={{ color: '#D97706' }}>
                {foodRequests.length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Active pending: <strong>{foodAnalytics?.activeRequests || 0}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>APPROVED MEAL WAIVERS</div>
              <div className={styles.statVal} style={{ color: '#0284C7' }}>
                {foodAnalytics?.approvedRequests || 0}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Mess fees & cafeteria passes allocated
              </div>
            </div>
          </div>

          {/* SECTION: STUDENT FOOD REQUESTS REVIEW TABLE */}
          <div className={styles.cardBox} style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Student Campus Food Support Requests</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Review student applications for hostel mess concessions, digital canteen vouchers, and emergency food relief
                </p>
              </div>
              <span className={`${styles.badge} ${styles.badgePurple}`}>
                {foodRequests.length} Total Submissions
              </span>
            </div>

            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Student Name</th>
                    <th>Scheme / Category</th>
                    <th>Support Type</th>
                    <th>Urgency</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Admin Remarks</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {foodRequestsLoading ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '24px' }}>Loading food support requests...</td>
                    </tr>
                  ) : foodRequests.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                        No food support requests submitted yet.
                      </td>
                    </tr>
                  ) : (
                    foodRequests.map((r) => (
                      <tr key={r.requestId || r.id}>
                        <td><code>{r.requestId || r.id}</code></td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{r.studentName}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{r.studentDepartment}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.schemeTitle}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{r.category}</div>
                        </td>
                        <td>{r.supportType}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: r.urgencyLevel === 'Emergency' ? '#DC2626' : '#2563EB' }}>
                            {r.urgencyLevel}
                          </span>
                        </td>
                        <td>{new Date(r.submittedAt || r.createdAt).toLocaleDateString()}</td>
                        <td>
                          <span className={`${styles.badge} ${r.requestStatus === 'Approved' ? styles.badgeGreen : styles.badgeOrange}`}>
                            {r.requestStatus || r.status || 'Submitted'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.76rem', color: '#334155', maxWidth: '200px' }}>
                          {r.adminRemarks || '—'}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.primaryBtn}
                            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                            onClick={() => handleOpenReviewFood(r)}
                          >
                            Review & Act
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION: 1,000+ FOOD SCHEMES DIRECTORY */}
          <div className={styles.cardBox}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Campus Food & Nutrition Schemes Directory</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  {foodTotalCount.toLocaleString()} Verified schemes active across all 16 categories
                </p>
              </div>
            </div>

            {/* Filter Row */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <input
                type="text"
                placeholder="Search food & nutrition schemes..."
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                className={styles.searchInput}
                style={{ flex: 1, minWidth: '220px' }}
              />
            </div>

            {/* Food Schemes Table */}
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Scheme ID</th>
                    <th>Scheme Name & Category</th>
                    <th>Provider</th>
                    <th>Food Benefit</th>
                    <th>Financial Value</th>
                    <th>Verification</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {foodLoading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '30px' }}>Loading food schemes...</td>
                    </tr>
                  ) : (
                    foodSchemes.map((s) => (
                      <tr key={s.id || s.schemeId}>
                        <td><code>{s.id || s.schemeId}</code></td>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0F172A' }}>{s.title}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.category}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{s.provider}</div>
                          <span className={`${styles.badge} ${styles.badgePurple}`} style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
                            {s.providerType || 'Government'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: '#334155', maxWidth: '240px' }}>
                          {s.benefits}
                        </td>
                        <td style={{ color: '#059669', fontWeight: 800 }}>{s.financialAssistance}</td>
                        <td>
                          <span className={`${styles.badge} ${s.isVerified ? styles.badgeGreen : styles.badgeOrange}`}>
                            {s.isVerified ? 'VERIFIED ✓' : 'UNVERIFIED'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              className={s.isVerified ? styles.dangerBtn : styles.successBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleToggleFoodVerification(s.id || s.schemeId, s.isVerified)}
                            >
                              {s.isVerified ? 'Revoke' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleOpenEditFood(s)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={styles.dangerBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#FEE2E2', color: '#DC2626' }}
                              onClick={() => handleDeleteFoodScheme(s.id || s.schemeId, s.title)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {foodTotalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={foodPage <= 1}
                  onClick={() => fetchFoodSchemes(foodPage - 1)}
                >
                  &larr; Previous
                </button>
                <span style={{ fontSize: '0.82rem', color: '#475569' }}>
                  Page {foodPage} of {foodTotalPages}
                </span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={foodPage >= foodTotalPages}
                  onClick={() => fetchFoodSchemes(foodPage + 1)}
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: TRANSPORT CONCESSIONS & TRAVEL PASSES (TAMIL NADU FIRST)
          ───────────────────────────────────────────────────────────── */}
      {activeAdminTab === 'transport' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBottom: '16px' }}>
            <button type="button" className={styles.primaryBtn} onClick={handleOpenCreateTransport}>
              + Add New Transport Scheme
            </button>
          </div>

          {/* Transport KPI Stats Grid */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>TOTAL TRANSPORT SCHEMES</div>
              <div className={styles.statVal} style={{ color: '#7C18D4' }}>
                {transportAnalytics?.totalSchemes || transportTotalCount || 1050}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                16 Transport Categories & National Networks
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>100% FREE TRAVEL SCHEMES</div>
              <div className={styles.statVal} style={{ color: '#15803D' }}>
                {transportAnalytics?.freeSchemes || 459}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Priority 1 Zero-Cost Travel Passes
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>TAMIL NADU SCHEMES</div>
              <div className={styles.statVal} style={{ color: '#D97706' }}>
                {transportAnalytics?.tnSchemes || 695}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                TNSTC, MTC, SETC, CMRL & All 38 Districts
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>STUDENT TRAVEL PASS APPLICATIONS</div>
              <div className={styles.statVal} style={{ color: '#0284C7' }}>
                {transportApplications.length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
                Pending review: <strong>{transportAnalytics?.activeApplications || 0}</strong>
              </div>
            </div>
          </div>

          {/* SECTION: STUDENT TRAVEL APPLICATIONS REVIEW TABLE */}
          <div className={styles.cardBox} style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Student Travel Pass & Concession Applications</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Review student requests for TNSTC / MTC free bus passes, railway season concessions, and campus mobility aid
                </p>
              </div>
              <span className={`${styles.badge} ${styles.badgePurple}`}>
                {transportApplications.length} Total Applications
              </span>
            </div>

            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Application ID</th>
                    <th>Student Name</th>
                    <th>Transport Scheme</th>
                    <th>Pass Type</th>
                    <th>Route / Commute</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Remarks</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {transportApplicationsLoading ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '24px' }}>Loading travel pass applications...</td>
                    </tr>
                  ) : transportApplications.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                        No travel pass applications submitted yet.
                      </td>
                    </tr>
                  ) : (
                    transportApplications.map((app) => (
                      <tr key={app.applicationId || app.id}>
                        <td><code>{app.applicationId || app.id}</code></td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{app.studentName}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{app.studentDepartment}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{app.schemeTitle}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{app.provider}</div>
                        </td>
                        <td>{app.passType}</td>
                        <td>
                          <div style={{ fontSize: '0.78rem', color: '#0F172A', fontWeight: 600 }}>
                            {app.sourceLocation ? `${app.sourceLocation} → ${app.destinationLocation}` : 'Home → Campus'}
                          </div>
                        </td>
                        <td>{new Date(app.submittedAt || app.createdAt).toLocaleDateString()}</td>
                        <td>
                          <span className={`${styles.badge} ${app.applicationStatus === 'Approved' ? styles.badgeGreen : styles.badgeOrange}`}>
                            {app.applicationStatus || app.status || 'Submitted'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.76rem', color: '#334155', maxWidth: '200px' }}>
                          {app.adminRemarks || '—'}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.primaryBtn}
                            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                            onClick={() => handleOpenReviewTransport(app)}
                          >
                            Review & Endorse
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION: 1,000+ TRANSPORT SCHEMES DIRECTORY */}
          <div className={styles.cardBox}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Transport Concessions Directory (Tamil Nadu First)</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  {transportTotalCount.toLocaleString()} Verified schemes active &bull; Free schemes & Tamil Nadu prioritized
                </p>
              </div>
            </div>

            {/* Filter Row */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <input
                type="text"
                placeholder="Search transport schemes (TNSTC, MTC, SETC, Railways, District)..."
                value={transportSearch}
                onChange={(e) => setTransportSearch(e.target.value)}
                className={styles.searchInput}
                style={{ flex: 1, minWidth: '220px' }}
              />

              <select
                value={transportCategory}
                onChange={(e) => setTransportCategory(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
              >
                <option value="All">All 16 Categories</option>
                <option value="Government Bus Passes">Government Bus Passes</option>
                <option value="Free Student Bus Travel">Free Student Bus Travel</option>
                <option value="Subsidized Bus Passes">Subsidized Bus Passes</option>
                <option value="MTC Student Concessions">MTC Student Concessions</option>
                <option value="TNSTC Student Concessions">TNSTC Student Concessions</option>
                <option value="SETC Travel Assistance">SETC Travel Assistance</option>
                <option value="Railway Student Concessions">Railway Student Concessions</option>
                <option value="Metro Rail Concessions">Metro Rail Concessions</option>
                <option value="Suburban Train Passes">Suburban Train Passes</option>
                <option value="Rural Student Transportation">Rural Student Transportation</option>
                <option value="Intercity Student Travel">Intercity Student Travel</option>
                <option value="Hostel Transportation Assistance">Hostel Transportation Assistance</option>
                <option value="Differently-Abled Student Mobility Support">Differently-Abled Mobility Support</option>
              </select>

              <select
                value={transportStateFilter}
                onChange={(e) => setTransportStateFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
              >
                <option value="All">All States (Tamil Nadu First)</option>
                <option value="Tamil Nadu">Tamil Nadu (Primary)</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Kerala">Kerala</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Telangana">Telangana</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
              </select>
            </div>

            {/* Transport Schemes Table */}
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Scheme ID</th>
                    <th>Scheme Name & Mode</th>
                    <th>Provider</th>
                    <th>Travel Benefit</th>
                    <th>Student Fare</th>
                    <th>Verification</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transportLoading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '30px' }}>Loading transport schemes...</td>
                    </tr>
                  ) : (
                    transportSchemes.map((s) => (
                      <tr key={s.id || s.schemeId}>
                        <td><code>{s.id || s.schemeId}</code></td>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0F172A' }}>{s.title}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                            {s.category} &bull; Mode: <strong>{s.transportType}</strong>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{s.provider}</div>
                          <span className={`${styles.badge} ${s.isTamilNadu ? styles.badgePurple : styles.badgeBlue}`} style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
                            {s.state}
                          </span>
                        </td>
                        <td>
                          <span className={`${styles.badge} ${s.isFree ? styles.badgeGreen : styles.badgeOrange}`}>
                            {s.benefitType}
                          </span>
                        </td>
                        <td style={{ color: s.isFree ? '#15803D' : '#B45309', fontWeight: 800 }}>
                          {s.studentTravelCost}
                        </td>
                        <td>
                          <span className={`${styles.badge} ${s.isVerified ? styles.badgeGreen : styles.badgeOrange}`}>
                            {s.isVerified ? 'VERIFIED ✓' : 'UNVERIFIED'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              className={s.isVerified ? styles.dangerBtn : styles.successBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleToggleTransportVerification(s.id || s.schemeId, s.isVerified)}
                            >
                              {s.isVerified ? 'Revoke' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleOpenEditTransport(s)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={styles.dangerBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#FEE2E2', color: '#DC2626' }}
                              onClick={() => handleDeleteTransportScheme(s.id || s.schemeId, s.title)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {transportTotalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={transportPage <= 1}
                  onClick={() => fetchTransportSchemes(transportPage - 1)}
                >
                  &larr; Previous
                </button>
                <span style={{ fontSize: '0.82rem', color: '#475569' }}>
                  Page {transportPage} of {transportTotalPages}
                </span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={transportPage >= transportTotalPages}
                  onClick={() => fetchTransportSchemes(transportPage + 1)}
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODALS FOR ALL SECTIONS
          ───────────────────────────────────────────────────────────── */}
      {/* HEALTH ADD/EDIT MODAL */}
      {modalOpen && (
        <div className={styles.modalOverlay} onClick={() => setModalOpen(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{editingId ? 'Edit Health Scheme' : 'Add New Health & Welfare Scheme'}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleSaveScheme} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Scheme Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Free Campus Student Dental & Vision Screening"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Provider Agency *</label>
                  <input
                    type="text"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>State Coverage</label>
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  {editingId ? 'Update Health Scheme' : 'Save & Publish Scheme →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HEALTH REVIEW REQUEST MODAL */}
      {reviewModalOpen && selectedRequest && (
        <div className={styles.modalOverlay} onClick={() => setReviewModalOpen(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Review Student Welfare Request</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setReviewModalOpen(false)}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedRequest.studentName}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  {selectedRequest.studentDepartment} &bull; Phone: {selectedRequest.contactPhone || 'Not provided'}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#1E293B', marginTop: '6px' }}>
                  <strong>Scheme:</strong> {selectedRequest.schemeTitle}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Resolution Status *</label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                >
                  <option value="Approved">Approved</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Additional Information Required">Additional Information Required</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Official Administrative Remarks *</label>
                <textarea
                  rows={3}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setReviewModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className={styles.primaryBtn} onClick={handleSaveReview}>
                  Confirm & Update Status →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOD REVIEW REQUEST MODAL */}
      {foodReviewModalOpen && selectedFoodRequest && (
        <div className={styles.modalOverlay} onClick={() => setFoodReviewModalOpen(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Review Student Food Support Request</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setFoodReviewModalOpen(false)}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedFoodRequest.studentName}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  {selectedFoodRequest.studentDepartment} &bull; Phone: {selectedFoodRequest.contactPhone || 'Not provided'}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#1E293B', marginTop: '6px' }}>
                  <strong>Scheme:</strong> {selectedFoodRequest.schemeTitle}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Resolution Status *</label>
                <select
                  value={foodReviewStatus}
                  onChange={(e) => setFoodReviewStatus(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                >
                  <option value="Approved">Approved</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Official Administrative Remarks *</label>
                <textarea
                  rows={3}
                  value={foodAdminRemarks}
                  onChange={(e) => setFoodAdminRemarks(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setFoodReviewModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className={styles.primaryBtn} onClick={handleSaveFoodReview}>
                  Confirm & Update Status →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRANSPORT ADD/EDIT SCHEME MODAL */}
      {transportModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setTransportModalOpen(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{transportEditingId ? 'Edit Transport Scheme' : 'Add New Transport Scheme'}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setTransportModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleSaveTransportScheme} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Scheme Title *</label>
                <input
                  type="text"
                  placeholder="e.g. TNSTC Free Student Commuter Bus Pass"
                  value={transportTitle}
                  onChange={(e) => setTransportTitle(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Transport Provider *</label>
                  <input
                    type="text"
                    placeholder="e.g. TNSTC / MTC / Southern Railway"
                    value={transportProvider}
                    onChange={(e) => setTransportProvider(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>State / Region</label>
                  <select
                    value={transportStateVal}
                    onChange={(e) => setTransportStateVal(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Tamil Nadu">Tamil Nadu (Primary Focus)</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Kerala">Kerala</option>
                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Delhi">Delhi</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Benefit Priority Tier</label>
                  <select
                    value={transportBenefitTypeVal}
                    onChange={(e) => {
                      setTransportBenefitTypeVal(e.target.value);
                      if (e.target.value === 'FREE TRAVEL') setTransportCostVal('100% Free / Zero Cost');
                    }}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="FREE TRAVEL">🟢 Priority 1: 100% Free Travel</option>
                    <option value="HIGHLY SUBSIDIZED">🟡 Priority 2: Highly Subsidized (50-75% Off)</option>
                    <option value="LOW-COST PASS">🔵 Priority 3: Low-Cost Pass</option>
                    <option value="TRAVEL ASSISTANCE">🟣 Priority 4: Travel Assistance</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Transport Mode</label>
                  <select
                    value={transportTypeVal}
                    onChange={(e) => setTransportTypeVal(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Bus">Government & City Bus</option>
                    <option value="Suburban Train">Suburban Train</option>
                    <option value="Metro">Metro Rail</option>
                    <option value="Intercity">Intercity Express</option>
                    <option value="Rural Transport">Rural Feeder Transit</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Student Travel Cost / Concession *</label>
                  <input
                    type="text"
                    value={transportCostVal}
                    onChange={(e) => setTransportCostVal(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Emergency Helpline</label>
                  <input
                    type="text"
                    value={transportHotline}
                    onChange={(e) => setTransportHotline(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Official Information Portal</label>
                <input
                  type="url"
                  value={transportUrl}
                  onChange={(e) => setTransportUrl(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Description & Transit Scope</label>
                <textarea
                  value={transportDesc}
                  onChange={(e) => setTransportDesc(e.target.value)}
                  style={{ width: '100%', minHeight: '60px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setTransportModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  {transportEditingId ? 'Update Transport Scheme' : 'Save & Publish Scheme →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TRANSPORT REVIEW APPLICATION MODAL */}
      {transportReviewModalOpen && selectedTransportApp && (
        <div className={styles.modalOverlay} onClick={() => setTransportReviewModalOpen(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Review Student Travel Pass Application</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setTransportReviewModalOpen(false)}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedTransportApp.studentName}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  {selectedTransportApp.studentDepartment} &bull; Phone: {selectedTransportApp.contactPhone || 'Not provided'}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#1E293B', marginTop: '6px' }}>
                  <strong>Scheme:</strong> {selectedTransportApp.schemeTitle}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px' }}>
                  <strong>Commuting Route:</strong> {selectedTransportApp.sourceLocation || 'Home'} → {selectedTransportApp.destinationLocation || 'Campus'}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px' }}>
                  <strong>Requirements:</strong> {selectedTransportApp.travelRequirements}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Resolution Status *</label>
                <select
                  value={transportReviewStatus}
                  onChange={(e) => setTransportReviewStatus(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                >
                  <option value="Approved">Approved</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Additional Information Required">Additional Information Required</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Validity Period</label>
                <input
                  type="text"
                  value={transportValidity}
                  onChange={(e) => setTransportValidity(e.target.value)}
                  className={styles.searchInput}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Official Administrative Remarks *</label>
                <textarea
                  rows={3}
                  value={transportAdminRemarks}
                  onChange={(e) => setTransportAdminRemarks(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setTransportReviewModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className={styles.primaryBtn} onClick={handleSaveTransportReview}>
                  Confirm & Endorse Pass →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
