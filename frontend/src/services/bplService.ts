import api from './api';
import { BplStatusRecord, BplDocMeta } from '../types';

export interface BplBenefitItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  active: boolean;
}

export const bplService = {
  async getStatus(): Promise<BplStatusRecord> {
    const res = await api.get<BplStatusRecord>('/bpl/status');
    return res.data;
  },

  async getMyApplication(): Promise<{
    success: boolean;
    hasApplication: boolean;
    status: string;
    record: BplStatusRecord | null;
  }> {
    const res = await api.get('/bpl/my-application');
    return res.data;
  },

  async resetApplication(): Promise<{ success: boolean; message: string }> {
    const res = await api.post('/bpl/reset');
    return res.data;
  },

  async getBenefits(): Promise<{ success: boolean; benefits: BplBenefitItem[] }> {
    const res = await api.get('/bpl/benefits');
    return res.data;
  },

  async uploadSingle(file: File): Promise<{ success: boolean; file: BplDocMeta }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post<{ success: boolean; file: BplDocMeta }>('/bpl/upload-single', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async saveStep(
    step: number,
    data: any
  ): Promise<{
    success: boolean;
    message: string;
    step: number;
    nextStep: number;
    completedSteps: number[];
    draftStep: number;
    record: BplStatusRecord;
  }> {
    const res = await api.post('/bpl/save-step', { step, data });
    return res.data;
  },

  async saveDraft(payload: any): Promise<{ success: boolean; message: string; draftStep: number; record: BplStatusRecord }> {
    const res = await api.post('/bpl/save-draft', payload);
    return res.data;
  },

  async submitApplication(
    payload: FormData | any
  ): Promise<{ success: boolean; message: string; applicationId: string; record: BplStatusRecord }> {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
    const res = await api.post(
      '/bpl/applications',
      payload,
      isFormData
        ? {
            headers: { 'Content-Type': 'multipart/form-data' },
          }
        : undefined
    );
    return res.data;
  },

  // Backward compatibility aliases
  async uploadDocuments(payload: any): Promise<{ success: boolean; record: BplStatusRecord }> {
    const res = await api.post('/bpl/upload', payload);
    return res.data;
  },

  async verifyEligibility(): Promise<{ success: boolean; verified: boolean; message: string; record: BplStatusRecord }> {
    const res = await api.post('/bpl/verify');
    return res.data;
  },
};

export default bplService;
