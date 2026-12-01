import api from './api';

export interface LearningReflectionItem {
  _id?: string;
  reflectionId: string;
  studentId: string;
  title: string;
  whatILearned: string;
  whatIUnderstood: string;
  whatIFoundInteresting: string;
  whatIWantToImprove?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KeyTakeawayItem {
  _id?: string;
  takeawayId: string;
  studentId: string;
  title: string;
  keyIdea: string;
  subjectOrTopic?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalNoteItem {
  _id?: string;
  noteId: string;
  studentId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export const myLearningService = {
  // A. Reflections
  getReflections: async (): Promise<LearningReflectionItem[]> => {
    const res = await api.get<{ success: boolean; count: number; reflections: LearningReflectionItem[] }>(
      '/returning-learner/my-learning/reflections'
    );
    return res.data.reflections || [];
  },

  createReflection: async (
    data: Pick<LearningReflectionItem, 'title' | 'whatILearned' | 'whatIUnderstood' | 'whatIFoundInteresting'> & {
      whatIWantToImprove?: string;
    }
  ): Promise<LearningReflectionItem> => {
    const res = await api.post<{ success: boolean; message: string; reflection: LearningReflectionItem }>(
      '/returning-learner/my-learning/reflections',
      data
    );
    return res.data.reflection;
  },

  updateReflection: async (
    id: string,
    data: Partial<LearningReflectionItem>
  ): Promise<LearningReflectionItem> => {
    const res = await api.put<{ success: boolean; message: string; reflection: LearningReflectionItem }>(
      `/returning-learner/my-learning/reflections/${id}`,
      data
    );
    return res.data.reflection;
  },

  deleteReflection: async (id: string): Promise<boolean> => {
    const res = await api.delete<{ success: boolean; message: string }>(
      `/returning-learner/my-learning/reflections/${id}`
    );
    return res.data.success;
  },

  // B. Key Takeaways
  getTakeaways: async (): Promise<KeyTakeawayItem[]> => {
    const res = await api.get<{ success: boolean; count: number; takeaways: KeyTakeawayItem[] }>(
      '/returning-learner/my-learning/takeaways'
    );
    return res.data.takeaways || [];
  },

  createTakeaway: async (
    data: Pick<KeyTakeawayItem, 'title' | 'keyIdea'> & { subjectOrTopic?: string }
  ): Promise<KeyTakeawayItem> => {
    const res = await api.post<{ success: boolean; message: string; takeaway: KeyTakeawayItem }>(
      '/returning-learner/my-learning/takeaways',
      data
    );
    return res.data.takeaway;
  },

  updateTakeaway: async (
    id: string,
    data: Partial<KeyTakeawayItem>
  ): Promise<KeyTakeawayItem> => {
    const res = await api.put<{ success: boolean; message: string; takeaway: KeyTakeawayItem }>(
      `/returning-learner/my-learning/takeaways/${id}`,
      data
    );
    return res.data.takeaway;
  },

  deleteTakeaway: async (id: string): Promise<boolean> => {
    const res = await api.delete<{ success: boolean; message: string }>(
      `/returning-learner/my-learning/takeaways/${id}`
    );
    return res.data.success;
  },

  // C. Personal Notes
  getNotes: async (): Promise<PersonalNoteItem[]> => {
    const res = await api.get<{ success: boolean; count: number; notes: PersonalNoteItem[] }>(
      '/returning-learner/my-learning/notes'
    );
    return res.data.notes || [];
  },

  createNote: async (
    data: Pick<PersonalNoteItem, 'title' | 'content'>
  ): Promise<PersonalNoteItem> => {
    const res = await api.post<{ success: boolean; message: string; note: PersonalNoteItem }>(
      '/returning-learner/my-learning/notes',
      data
    );
    return res.data.note;
  },

  updateNote: async (
    id: string,
    data: Partial<PersonalNoteItem>
  ): Promise<PersonalNoteItem> => {
    const res = await api.put<{ success: boolean; message: string; note: PersonalNoteItem }>(
      `/returning-learner/my-learning/notes/${id}`,
      data
    );
    return res.data.note;
  },

  deleteNote: async (id: string): Promise<boolean> => {
    const res = await api.delete<{ success: boolean; message: string }>(
      `/returning-learner/my-learning/notes/${id}`
    );
    return res.data.success;
  }
};
