import api from './api';

export interface TeacherChatMessage {
  messageId: string;
  sender: 'teacher' | 'ai';
  text: string;
  timestamp: string;
}

export interface TeacherConversationSummary {
  chatId: string;
  title: string;
  active: boolean;
  updatedAt: string;
  messageCount: number;
  lastMessage: string;
}

export interface TeacherChatHistoryResponse {
  success: boolean;
  chatId: string;
  title: string;
  teacherContext?: {
    name: string;
    department: string;
    email: string;
  };
  messages: TeacherChatMessage[];
  conversations: TeacherConversationSummary[];
}

export interface TeacherSendMessageResponse {
  success: boolean;
  chatId: string;
  title?: string;
  teacherMessage?: TeacherChatMessage;
  responseMessage?: TeacherChatMessage;
  messages: TeacherChatMessage[];
}

export const teacherAiService = {
  // Get active chat and conversation history
  getChatHistory: async (): Promise<TeacherChatHistoryResponse> => {
    const res = await api.get('/teacher/ai/history');
    return res.data;
  },

  // Load a specific conversation by ID
  getConversation: async (conversationId: string): Promise<TeacherChatHistoryResponse> => {
    const res = await api.get(`/teacher/ai/${conversationId}`);
    return res.data;
  },

  // Send message
  sendMessage: async (data: {
    text: string;
    chatId?: string;
  }): Promise<TeacherSendMessageResponse> => {
    const res = await api.post('/teacher/ai/chat', data);
    return res.data;
  },

  // Start new chat session
  newChat: async (): Promise<TeacherChatHistoryResponse> => {
    const res = await api.post('/teacher/ai/new');
    return res.data;
  },

  // Clear current chat
  clearChat: async (chatId?: string): Promise<{ success: boolean; chatId: string; title: string; messages: TeacherChatMessage[] }> => {
    const res = await api.post('/teacher/ai/clear', { chatId });
    return res.data;
  },

  // Delete a conversation by ID
  deleteConversation: async (conversationId: string): Promise<{ success: boolean; message: string }> => {
    const res = await api.delete(`/teacher/ai/${conversationId}`);
    return res.data;
  },
};

export default teacherAiService;
