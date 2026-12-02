import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import api from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  role: UserRole;
  loading: boolean;
  studentLogin: (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user: User }>;
  teacherLogin: (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user: User }>;
  adminLogin: (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user: User }>;
  returningLearnerLogin: (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user: User; portalProfile?: any }>;
  skillLearnerLogin: (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user: User; portalProfile?: any }>;
  islLearnerLogin: (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user: User; portalProfile?: any }>;
  studentRegister: (data: any) => Promise<{ success: boolean; message: string; user: User }>;
  teacherRegister: (data: any) => Promise<{ success: boolean; message: string; pendingApproval?: boolean }>;
  returningLearnerRegister: (data: any) => Promise<{ success: boolean; message: string; user: User; portalProfile?: any }>;
  skillLearnerRegister: (data: any) => Promise<{ success: boolean; message: string; user: User; portalProfile?: any }>;
  islLearnerRegister: (data: any) => Promise<{ success: boolean; message: string; user: User; portalProfile?: any }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message: string; demoResetToken?: string }>;
  resetPassword: (data: { resetToken: string; newPassword: string; confirmPassword: string }) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  selectRole: (role: UserRole) => void;
  updateUser: (updates: Partial<User>) => void;
  login: (emailOrPhone: string, role?: UserRole) => Promise<boolean>;
}

const defaultUser: User = {
  id: 'usr-student-001',
  userId: 'usr-student-001',
  name: 'Janu Shree L.S',
  email: 'janushree.cs@elaris.edu',
  phone: '+91 98765 43210',
  role: 'student',
  avatar: '/assets/student -icons.png.jpeg',
  department: 'B.E. Computer Science and Engineering',
  academicYear: '1st Year',
  motherTongue: 'ta',
  teachingLanguage: 'en',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('elaris_token'));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('elaris_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return defaultUser;
  });

  const [loading, setLoading] = useState(false);
  const [role, setRoleState] = useState<UserRole>(user?.role || 'student');

  // Verify and hydrate current user from backend on load
  useEffect(() => {
    const storedToken = localStorage.getItem('elaris_token');
    if (storedToken) {
      api.get<{ success: boolean; user: any }>('/auth/me')
        .then((res) => {
          if (res.data?.user) {
            const mappedUser: User = {
              id: res.data.user.userId,
              userId: res.data.user.userId,
              name: res.data.user.name,
              email: res.data.user.email,
              phone: res.data.user.phone,
              role: res.data.user.role,
              adminRole: res.data.user.adminRole,
              status: res.data.user.status,
              verificationStatus: res.data.user.verificationStatus,
              studentId: res.data.user.studentId,
              employeeId: res.data.user.employeeId,
              adminId: res.data.user.adminId,
              department: res.data.user.department,
              designation: res.data.user.designation,
              yearOfStudy: res.data.user.yearOfStudy,
              permissions: res.data.user.permissions,
            };
            setUser(mappedUser);
            setRoleState(mappedUser.role);
            localStorage.setItem('elaris_user', JSON.stringify(mappedUser));
          }
        })
        .catch(() => {
          // Token might be expired or server offline; preserve cached state
        });
    }
  }, []);

  const handleAuthSuccess = (resData: { token: string; refreshToken?: string; user: any }) => {
    const mappedUser: User = {
      id: resData.user.userId,
      userId: resData.user.userId,
      name: resData.user.name,
      email: resData.user.email,
      phone: resData.user.phone,
      role: resData.user.role,
      adminRole: resData.user.adminRole,
      status: resData.user.status,
      verificationStatus: resData.user.verificationStatus,
      studentId: resData.user.studentId,
      employeeId: resData.user.employeeId,
      adminId: resData.user.adminId,
      department: resData.user.department,
      designation: resData.user.designation,
      yearOfStudy: resData.user.yearOfStudy,
      permissions: resData.user.permissions,
      avatar: resData.user.avatar || '/assets/student -icons.png.jpeg',
    };

    setToken(resData.token);
    setUser(mappedUser);
    setRoleState(mappedUser.role);

    localStorage.setItem('elaris_token', resData.token);
    if (resData.refreshToken) {
      localStorage.setItem('elaris_refresh_token', resData.refreshToken);
    }
    localStorage.setItem('elaris_user', JSON.stringify(mappedUser));

    return mappedUser;
  };

  // 1. Student Login
  const studentLogin = async (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; token: string; refreshToken: string; user: any }>(
        '/auth/student/login',
        credentials
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, user: mappedUser };
    } finally {
      setLoading(false);
    }
  };

  // 2. Teacher Login
  const teacherLogin = async (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; token: string; refreshToken: string; user: any }>(
        '/auth/teacher/login',
        credentials
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, user: mappedUser };
    } finally {
      setLoading(false);
    }
  };

  // 3. Admin Login
  const adminLogin = async (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; token: string; refreshToken: string; user: any }>(
        '/auth/admin/login',
        credentials
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, user: mappedUser };
    } finally {
      setLoading(false);
    }
  };

  // 3a. Returning Learner Login
  const returningLearnerLogin = async (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; token: string; refreshToken: string; user: any; portalProfile?: any }>(
        '/auth/returning-learner/login',
        credentials
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, user: mappedUser, portalProfile: res.data.portalProfile };
    } finally {
      setLoading(false);
    }
  };

  // 3b. Skill Learner Login
  const skillLearnerLogin = async (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; token: string; refreshToken: string; user: any; portalProfile?: any }>(
        '/auth/skill-development/login',
        credentials
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, user: mappedUser, portalProfile: res.data.portalProfile };
    } finally {
      setLoading(false);
    }
  };

  // 3c. ISL Learner Login
  const islLearnerLogin = async (credentials: { emailOrPhone: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; token: string; refreshToken: string; user: any; portalProfile?: any }>(
        '/auth/isl/login',
        credentials
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, user: mappedUser, portalProfile: res.data.portalProfile };
    } finally {
      setLoading(false);
    }
  };

  // 4. Student Register
  const studentRegister = async (data: any) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string; token: string; refreshToken: string; user: any }>(
        '/auth/student/register',
        data
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, message: res.data.message, user: mappedUser };
    } finally {
      setLoading(false);
    }
  };

  // 5. Teacher Register
  const teacherRegister = async (data: any) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string; pendingApproval?: boolean; user: any }>(
        '/auth/teacher/register',
        data
      );
      return { success: true, message: res.data.message, pendingApproval: res.data.pendingApproval };
    } finally {
      setLoading(false);
    }
  };

  // 5a. Returning Learner Register
  const returningLearnerRegister = async (data: any) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string; token: string; refreshToken: string; user: any; portalProfile?: any }>(
        '/auth/returning-learner/register',
        data
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, message: res.data.message, user: mappedUser, portalProfile: res.data.portalProfile };
    } finally {
      setLoading(false);
    }
  };

  // 5b. Skill Learner Register
  const skillLearnerRegister = async (data: any) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string; token: string; refreshToken: string; user: any; portalProfile?: any }>(
        '/auth/skill-development/register',
        data
      );
      const mappedUser = handleAuthSuccess(res.data);
      return { success: true, message: res.data.message, user: mappedUser, portalProfile: res.data.portalProfile };
    } finally {
      setLoading(false);
    }
  };

  // 5c. ISL Learner Register (saves account and lets user sign in on ISL Login page)
  const islLearnerRegister = async (data: any) => {
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string; user: User; portalProfile?: any }>(
        '/auth/isl/register',
        data
      );
      return {
        success: true,
        message: res.data.message,
        user: res.data.user,
        portalProfile: res.data.portalProfile,
      };
    } finally {
      setLoading(false);
    }
  };

  // 6. Forgot Password
  const forgotPassword = async (email: string) => {
    const res = await api.post<{ success: boolean; message: string; demoResetToken?: string }>(
      '/auth/forgot-password',
      { email }
    );
    return res.data;
  };

  // 7. Reset Password
  const resetPassword = async (data: { resetToken: string; newPassword: string; confirmPassword: string }) => {
    const res = await api.post<{ success: boolean; message: string }>(
      '/auth/reset-password',
      data
    );
    return res.data;
  };

  // 8. Logout
  const logout = () => {
    api.post('/auth/logout').catch(() => {});
    setUser(null);
    setToken(null);
    localStorage.removeItem('elaris_token');
    localStorage.removeItem('elaris_refresh_token');
    localStorage.removeItem('elaris_user');
  };

  // 9. Legacy / Switcher compatibility
  const selectRole = (newRole: UserRole) => {
    setRoleState(newRole);
    if (user) {
      const updated = { ...user, role: newRole };
      setUser(updated);
      localStorage.setItem('elaris_user', JSON.stringify(updated));
    }
  };

  const updateUser = (updates: Partial<User>) => {
    if (user) {
      const updated = { ...user, ...updates };
      setUser(updated);
      localStorage.setItem('elaris_user', JSON.stringify(updated));
    }
  };

  const login = async (emailOrPhone: string, chosenRole: UserRole = 'student'): Promise<boolean> => {
    const newUser: User = {
      ...defaultUser,
      email: emailOrPhone.includes('@') ? emailOrPhone : defaultUser.email,
      phone: !emailOrPhone.includes('@') ? emailOrPhone : defaultUser.phone,
      role: chosenRole,
    };
    setUser(newUser);
    setRoleState(chosenRole);
    localStorage.setItem('elaris_user', JSON.stringify(newUser));
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        role,
        loading,
        studentLogin,
        teacherLogin,
        adminLogin,
        returningLearnerLogin,
        skillLearnerLogin,
        islLearnerLogin,
        studentRegister,
        teacherRegister,
        returningLearnerRegister,
        skillLearnerRegister,
        islLearnerRegister,
        forgotPassword,
        resetPassword,
        logout,
        selectRole,
        updateUser,
        login,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
