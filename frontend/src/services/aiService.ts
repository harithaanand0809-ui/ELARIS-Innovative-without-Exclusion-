import api, { resolveApiUrl } from './api';

export interface ChatMessage {
  messageId: string;
  sender: 'student' | 'assistant' | 'ai';
  text: string;
  imageUrl?: string;
  audioUrl?: string;
  timestamp: string;
}

export interface ConversationSummary {
  chatId: string;
  title: string;
  active: boolean;
  updatedAt: string;
  messageCount: number;
  lastMessage: string;
}

export interface ChatHistoryResponse {
  success: boolean;
  chatId: string;
  title?: string;
  studentContext: {
    name: string;
    department: string;
    academicYear: string | number;
    semester?: string | number;
  };
  messages: ChatMessage[];
  conversations: ConversationSummary[];
}

export interface SendMessageResponse {
  success: boolean;
  chatId: string;
  title?: string;
  reply?: string;
  studentMessage?: ChatMessage;
  responseMessage?: ChatMessage;
  messages: ChatMessage[];
}

export const aiService = {
  // Get active chat and conversation history
  getChatHistory: async (): Promise<ChatHistoryResponse> => {
    const res = await api.get('/ai/chat/history');
    return res.data;
  },

  // Load a specific conversation by ID
  getConversation: async (conversationId: string): Promise<ChatHistoryResponse> => {
    const res = await api.get(`/ai/chat/${conversationId}`);
    return res.data;
  },

  // Delete a conversation by ID
  deleteConversation: async (conversationId: string): Promise<{ success: boolean; message: string }> => {
    const res = await api.delete(`/ai/chat/${conversationId}`);
    return res.data;
  },

  // Send message (text and/or image file or base64 or audioText)
  sendMessage: async (data: {
    text: string;
    image?: File | null;
    imageBase64?: string;
    imageMimeType?: string;
    audioText?: string;
    chatId?: string;
  }): Promise<SendMessageResponse> => {
    const isReturning = typeof window !== 'undefined' && window.location.pathname.includes('returning-learner');
    const portalHeader = isReturning ? 'returning_learner' : 'student';

    if (data.image) {
      const formData = new FormData();
      formData.append('text', data.text);
      formData.append('image', data.image);
      formData.append('portalType', portalHeader);
      if (data.chatId) formData.append('chatId', data.chatId);
      if (data.audioText) formData.append('audioText', data.audioText);
      const res = await api.post('/ai/chat', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-portal-type': portalHeader
        },
        timeout: 60000,
      });
      return res.data;
    } else {
      const res = await api.post(
        '/ai/chat',
        {
          text: data.text,
          imageBase64: data.imageBase64,
          imageMimeType: data.imageMimeType,
          audioText: data.audioText,
          chatId: data.chatId,
          portalType: portalHeader,
        },
        {
          headers: {
            'x-portal-type': portalHeader
          },
          timeout: 60000,
        }
      );
      return res.data;
    }
  },

  // Start a fresh chat
  newChat: async (): Promise<{ success: boolean; chatId: string; title: string; messages: ChatMessage[] }> => {
    const res = await api.post('/ai/chat/new');
    return res.data;
  },

  // Clear current chat history
  clearChat: async (chatId?: string): Promise<{ success: boolean; messages: ChatMessage[] }> => {
    const res = await api.post('/ai/chat/clear', { chatId });
    return res.data;
  },

  // Regenerate last assistant response
  regenerateMessage: async (chatId: string): Promise<SendMessageResponse> => {
    const res = await api.post('/ai/chat/regenerate', { chatId }, { timeout: 60000 });
    return res.data;
  },

  // Live Real-Time Token Streaming (SSE)
  streamMessage: async (
    data: {
      text: string;
      image?: File | null;
      chatId?: string;
    },
    callbacks: {
      onStart?: (data: { chatId: string; title?: string; studentMessage: ChatMessage; aiMessageId: string }) => void;
      onChunk: (token: string) => void;
      onDone?: (data: { chatId: string; title?: string; messageId: string; fullText: string; messages: ChatMessage[] }) => void;
      onError?: (err: any) => void;
      signal?: AbortSignal;
    }
  ): Promise<void> => {
    const token = localStorage.getItem('elaris_token');
    const savedUser = localStorage.getItem('elaris_user');
    let uid = 'usr-student-001';
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        uid = u.userId || u.id || uid;
      } catch (e) {}
    }

    const isReturning = typeof window !== 'undefined' && window.location.pathname.includes('returning-learner');
    const portalHeader = isReturning ? 'returning_learner' : 'student';

    const headers: Record<string, string> = {
      'x-student-id': uid,
      'x-user-id': uid,
      'x-portal-type': portalHeader,
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let body: BodyInit;
    if (data.image) {
      const formData = new FormData();
      formData.append('text', data.text);
      formData.append('image', data.image);
      formData.append('portalType', portalHeader);
      if (data.chatId) formData.append('chatId', data.chatId);
      body = formData;
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify({
        text: data.text,
        chatId: data.chatId,
        portalType: portalHeader,
      });
    }

    try {
      const response = await fetch(resolveApiUrl('/api/ai/chat/stream'), {
        method: 'POST',
        headers,
        body,
        signal: callbacks.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Server error (${response.status}): ${errText}`);
      }

      if (!response.body) {
        throw new Error('No readable response stream received.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;
            try {
              const eventData = JSON.parse(jsonStr);
              if (eventData.type === 'start') {
                callbacks.onStart?.(eventData);
              } else if (eventData.type === 'chunk') {
                callbacks.onChunk(eventData.text || '');
              } else if (eventData.type === 'done') {
                callbacks.onDone?.(eventData);
              } else if (eventData.type === 'error') {
                throw new Error(eventData.error || 'Streaming error');
              }
            } catch (pErr: any) {
              if (pErr.message && !pErr.message.includes('JSON')) {
                throw pErr;
              }
            }
          }
        }
      }
    } catch (err: any) {
      if (callbacks.signal?.aborted) {
        // Interrupted by Stop Generating - expected abort
        return;
      }
      callbacks.onError?.(err);
      throw err;
    }
  },
};

export default aiService;
