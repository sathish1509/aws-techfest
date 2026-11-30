import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
  company: string;
  awsAccount: string;
  awsRegion: string;
  authProvider: 'aws_iam' | 'email' | 'github' | 'demo';
  sessionToken: string;
  loginTime: string;
}

interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithAwsIam: (payload: {
    aws_access_key_id: string;
    aws_secret_access_key: string;
    aws_region: string;
  }) => Promise<{ success: boolean; error?: string }>;
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signupWithEmail: (name: string, email: string, pass: string, company: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGithub: () => Promise<{ success: boolean; error?: string }>;
  loginAsDemo: () => Promise<{ success: boolean; error?: string }>;
  sendEmailOtp: (email: string, purpose: 'signin' | 'signup') => Promise<{
    success: boolean;
    message?: string;
    delivery_mode?: 'smtp' | 'aws_ses' | 'dev_preview';
    dev_otp?: string | null;
    error?: string;
  }>;
  verifyEmailOtp: (payload: {
    email: string;
    code: string;
    purpose: 'signin' | 'signup';
    name?: string;
    password?: string;
    company?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateAwsRegion: (region: string) => void;
  refreshUserSession: (updatedSession: UserSession) => void;
  isAuthModalOpen: boolean;
  openAuthModal: (initialTab?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  authModalTab: 'signin' | 'signup';
  setAuthModalTab: (tab: 'signin' | 'signup') => void;
}

const STORAGE_KEY = 'mission_control_user_session';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as UserSession;
          setUser(parsed);
          try {
            const verified = (await api.getMe()) as UserSession;
            if (active) saveUserSession(verified);
          } catch {
            // Backend rejected/expired token: clear stale session
            if (active) {
              setUser(null);
              localStorage.removeItem(STORAGE_KEY);
            }
          }
        }
      } catch (e) {
        console.error('Failed to load session from localStorage', e);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const saveUserSession = (userData: UserSession) => {
    setUser(userData);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    } catch (e) {
      console.error('Failed to persist session to localStorage', e);
    }
  };

  const openAuthModal = (initialTab: 'signin' | 'signup' = 'signin') => {
    setAuthModalTab(initialTab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const loginWithEmail = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const userData = (await api.login(email, pass)) as UserSession;
      saveUserSession(userData);
      setIsLoading(false);
      closeAuthModal();
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err instanceof Error ? err.message : 'Login failed.' };
    }
  };

  const signupWithEmail = async (
    name: string,
    email: string,
    pass: string,
    company: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const userData = (await api.signup(name, email, pass, company)) as UserSession;
      saveUserSession(userData);
      setIsLoading(false);
      closeAuthModal();
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err instanceof Error ? err.message : 'Signup failed.' };
    }
  };

  const loginWithOAuth = async (provider: 'github'): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const userData = (await api.oauthLogin(provider)) as UserSession;
      saveUserSession(userData);
      setIsLoading(false);
      closeAuthModal();
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err instanceof Error ? err.message : `${provider} login failed.` };
    }
  };

  const loginWithGithub = () => loginWithOAuth('github');

  const loginWithAwsIam = async (payload: {
    aws_access_key_id: string;
    aws_secret_access_key: string;
    aws_region: string;
  }): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const userData = (await api.awsIamLogin(payload)) as UserSession;
      saveUserSession(userData);
      setIsLoading(false);
      closeAuthModal();
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'AWS IAM authentication failed.',
      };
    }
  };

  const loginAsDemo = async (): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const session = (await api.demoLogin()) as UserSession;
      saveUserSession(session);
      setIsLoading(false);
      closeAuthModal();
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err instanceof Error ? err.message : 'Demo login failed.' };
    }
  };

  const logout = () => {
    void api.logout().catch(() => {});
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to remove session from localStorage', e);
    }
  };

  const updateAwsRegion = (region: string) => {
    if (user) {
      const updated = { ...user, awsRegion: region };
      saveUserSession(updated);
      void api
        .updateRegion(region)
        .then((res) => saveUserSession(res as UserSession))
        .catch(() => {});
    }
  };

  const refreshUserSession = (updatedSession: UserSession) => {
    saveUserSession(updatedSession);
  };

  const sendEmailOtp = async (email: string, purpose: 'signin' | 'signup') => {
    try {
      const res = await api.sendOTP(email, purpose);
      return {
        success: res.success,
        message: res.message,
        delivery_mode: res.delivery_mode,
        dev_otp: res.dev_otp,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to send verification code.',
      };
    }
  };

  const verifyEmailOtp = async (payload: {
    email: string;
    code: string;
    purpose: 'signin' | 'signup';
    name?: string;
    password?: string;
    company?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const userData = (await api.verifyOTP(payload)) as UserSession;
      saveUserSession(userData);
      setIsLoading(false);
      closeAuthModal();
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err instanceof Error ? err.message : 'OTP verification failed.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        loginWithAwsIam,
        loginWithEmail,
        signupWithEmail,
        loginWithGithub,
        loginAsDemo,
        sendEmailOtp,
        verifyEmailOtp,
        logout,
        updateAwsRegion,
        refreshUserSession,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalTab,
        setAuthModalTab,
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

