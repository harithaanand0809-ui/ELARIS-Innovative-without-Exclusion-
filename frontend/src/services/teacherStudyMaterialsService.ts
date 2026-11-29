import api from './api';

export interface StudyMaterialItem {
  id: string;
  title: string;
  subject: string;
  classroomId: string;
  classroomName: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  materialType: string;
  description?: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  teacherId: string;
  teacherName: string;
  downloadCount: number;
  uploadedAt: string;
}

export interface ClassroomOption {
  id?: string;
  classroomId?: string;
  title?: string;
  classroomName?: string;
  subject: string;
  type?: 'PUBLIC' | 'PRIVATE';
  classroomType?: 'PUBLIC' | 'PRIVATE';
}

export interface TeacherStudyMaterialsResponse {
  success: boolean;
  count: number;
  classrooms: ClassroomOption[];
  materials: StudyMaterialItem[];
}

export interface UploadStudyMaterialPayload {
  title: string;
  subject: string;
  classroomId: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  materialType: string;
  description?: string;
  file: File;
}

export const teacherStudyMaterialsService = {
  // Fetch all materials uploaded by teacher (supports filters)
  getMaterials: async (params?: { classroomId?: string; materialType?: string; search?: string }): Promise<TeacherStudyMaterialsResponse> => {
    const res = await api.get('/teacher/study-materials', { params });
    return res.data;
  },

  // Upload study material with progress callback
  uploadMaterial: async (
    payload: UploadStudyMaterialPayload,
    onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void
  ) => {
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('subject', payload.subject);
    formData.append('classroomId', payload.classroomId);
    formData.append('classroomType', payload.classroomType);
    formData.append('materialType', payload.materialType);
    if (payload.description) {
      formData.append('description', payload.description);
    }
    formData.append('file', payload.file);

    const res = await api.post('/teacher/study-materials', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return res.data;
  },

  // Delete uploaded study material
  deleteMaterial: async (materialId: string) => {
    const res = await api.delete(`/teacher/study-materials/${materialId}`);
    return res.data;
  },

  // Student view: get materials for an enrolled classroom
  getStudentClassroomMaterials: async (classroomId: string) => {
    const res = await api.get(`/student/classroom-materials/${classroomId}`);
    return res.data;
  },
};

export default teacherStudyMaterialsService;
