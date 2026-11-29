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
  authProvider: 'google' | 'email' | 'github' | 'demo';
  sessionToken: string;
  loginTime: string;
}

interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signupWithEmail: (name: string, email: string, pass: string, company: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  loginWithGithub: () => Promise<{ success: boolean; error?: string }>;
  loginAsDemo: () => void;
  logout: () => void;
  updateAwsRegion: (region: string) => void;
  isAuthModalOpen: boolean;
  openAuthModal: (initialTab?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  authModalTab: 'signin' | 'signup';
  setAuthModalTab: (tab: 'signin' | 'signup') => void;
}

const STORAGE_KEY = 'mission_control_user_session';

const DEMO_USER: UserSession = {
  id: 'usr_8f2930a',
  name: 'Alex Rivers',
  email: 'alex.rivers@cloudscale.io',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
  role: 'Lead Platform SRE',
  company: 'CloudScale Technologies',
  awsAccount: '8492-3810-4491',
  awsRegion: 'us-east-1',
  authProvider: 'demo',
  sessionToken: 'mc_sess_live_99f381ad7209ec1b',
  loginTime: new Date().toISOString(),
};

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

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    // Simulate real OAuth flow handshake delay
    await new Promise((res) => setTimeout(res, 900));

    const googleUser: UserSession = {
      id: 'usr_g_4910283',
      name: 'Sarah Chen',
      email: 'sarah.chen@googleworkspace.dev',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
      role: 'VP of Cloud Infrastructure',
      company: 'Apex Cloud Systems',
      awsAccount: '4819-2091-8832',
      awsRegion: 'us-east-1',
      authProvider: 'google',
      sessionToken: 'mc_sess_google_auth_token_99a8',
      loginTime: new Date().toISOString(),
    };

    saveUserSession(googleUser);
    setIsLoading(false);
    closeAuthModal();
    return { success: true };
  };

  const loginWithGithub = async (): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    await new Promise((res) => setTimeout(res, 850));

    const githubUser: UserSession = {
      id: 'usr_gh_991823',
      name: 'Marcus Vance',
      email: 'm.vance@github-enterprise.org',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      role: 'Senior DevOps Architect',
      company: 'Vance Data Dynamics',
      awsAccount: '3182-9901-4421',
      awsRegion: 'us-west-2',
      authProvider: 'github',
      sessionToken: 'mc_sess_gh_sso_oauth_55b2',
      loginTime: new Date().toISOString(),
    };

    saveUserSession(githubUser);
    setIsLoading(false);
    closeAuthModal();
    return { success: true };
  };

  const loginAsDemo = () => {
    setIsLoading(true);
    void api
      .demoLogin()
      .then((session) => {
        saveUserSession(session as UserSession);
        closeAuthModal();
      })
      .catch(() => {
        saveUserSession(DEMO_USER);
        closeAuthModal();
      })
      .finally(() => setIsLoading(false));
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

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        loginWithGithub,
        loginAsDemo,
        logout,
        updateAwsRegion,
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

