import React, { createContext, useContext, useState, useEffect } from 'react';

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
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load session from localStorage', e);
    } finally {
      setIsLoading(false);
    }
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
    // Realistic auth delay
    await new Promise((res) => setTimeout(res, 600));

    if (!email || !email.includes('@')) {
      setIsLoading(false);
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (!pass || pass.length < 6) {
      setIsLoading(false);
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    const nameFromEmail = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const domain = email.split('@')[1];
    const companyName = domain ? domain.split('.')[0].toUpperCase() : 'Enterprise Cloud';

    const newUser: UserSession = {
      id: `usr_${Math.random().toString(36).substring(2, 9)}`,
      name: nameFromEmail || 'Engineering Lead',
      email,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(nameFromEmail)}&backgroundColor=0F766E,2DD4BF`,
      role: 'Staff Reliability Engineer',
      company: companyName,
      awsAccount: '7729-1920-5541',
      awsRegion: 'us-east-1',
      authProvider: 'email',
      sessionToken: `mc_sess_${Math.random().toString(36).substring(2, 16)}`,
      loginTime: new Date().toISOString(),
    };

    saveUserSession(newUser);
    setIsLoading(false);
    closeAuthModal();
    return { success: true };
  };

  const signupWithEmail = async (
    name: string,
    email: string,
    pass: string,
    company: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    await new Promise((res) => setTimeout(res, 700));

    if (!name.trim()) {
      setIsLoading(false);
      return { success: false, error: 'Please provide your full name.' };
    }
    if (!email || !email.includes('@')) {
      setIsLoading(false);
      return { success: false, error: 'Please enter a valid work email.' };
    }
    if (!pass || pass.length < 8) {
      setIsLoading(false);
      return { success: false, error: 'Password must be at least 8 characters for enterprise security.' };
    }

    const newUser: UserSession = {
      id: `usr_${Math.random().toString(36).substring(2, 9)}`,
      name,
      email,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=0F766E,2DD4BF`,
      role: 'Principal Cloud Architect',
      company: company || 'Cloud DevOps',
      awsAccount: '9920-4102-1823',
      awsRegion: 'us-east-1',
      authProvider: 'email',
      sessionToken: `mc_sess_${Math.random().toString(36).substring(2, 16)}`,
      loginTime: new Date().toISOString(),
    };

    saveUserSession(newUser);
    setIsLoading(false);
    closeAuthModal();
    return { success: true };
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
    saveUserSession(DEMO_USER);
    closeAuthModal();
  };

  const logout = () => {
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

