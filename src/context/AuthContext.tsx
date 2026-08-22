import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  AuthUser,
  AuthSession,
  AuthResult,
  LoginFormData,
  RegisterFormData,
  DeviceSession,
  OtpChallenge,
  UserStatus,
} from '../types/auth';
import { UserRole } from '../constants/roles';
import { KycStatus } from '../types/user';
import { authService } from '../services/auth/auth.service';
import { deviceSessionService } from '../services/auth/device-session.service';
import { supabaseConfig } from '../config/supabase';
import { getSupabaseBrowserClient } from '../lib/supabase/client';

export interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  role: UserRole;
  kycStatus: KycStatus;
  status: UserStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  deviceSessions: DeviceSession[];
  login: (formData: LoginFormData) => Promise<AuthResult>;
  register: (formData: RegisterFormData) => Promise<AuthResult>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  sendOtp: (params: { identifier: string; type?: OtpChallenge['type']; channel?: OtpChallenge['channel'] }) => Promise<OtpChallenge>;
  verifyOtp: (params: { code: string; challengeId?: string; identifier?: string }) => Promise<{ success: boolean; message?: string; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message: string }>;
  resetPassword: (formData: { newPassword: string; confirmPassword: string; token?: string }) => Promise<{ success: boolean; message?: string; error?: string }>;
  revokeDeviceSession: (sessionId: string) => Promise<boolean>;
  refreshDevices: () => Promise<void>;
  switchRoleDemo: (newRole: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const AUTH_STORAGE_KEY = 'smartpay_auth_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    // Default initial user for instant sandbox interactive exploration
    return {
      id: 'usr_cust_01',
      email: 'customer@gmail.com',
      phone: '+6281234567890',
      fullName: 'Ahmad Fauzi Pratama',
      role: UserRole.CUSTOMER,
      kycStatus: KycStatus.VERIFIED,
      status: 'active',
      emailVerified: true,
      phoneVerified: true,
      twoFactorEnabled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [deviceSessions, setDeviceSessions] = useState<DeviceSession[]>([]);

  // Load active session from storage or Supabase client
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (supabaseConfig.isConfigured) {
          const supabase = getSupabaseBrowserClient();
          const { data } = await supabase.auth.getSession();
          if (data.session && data.session.user) {
            const sbUser: AuthUser = {
              id: data.session.user.id,
              email: data.session.user.email || '',
              fullName: (data.session.user.user_metadata?.full_name as string) || 'Pengguna SmartPay',
              role: UserRole.CUSTOMER,
              kycStatus: KycStatus.UNVERIFIED,
              status: 'active',
              emailVerified: Boolean(data.session.user.email_confirmed_at),
              phoneVerified: Boolean(data.session.user.phone_confirmed_at),
              twoFactorEnabled: false,
              createdAt: data.session.user.created_at,
              updatedAt: new Date().toISOString(),
            };
            setUser(sbUser);
            setSession({
              accessToken: data.session.access_token,
              refreshToken: data.session.refresh_token,
              expiresAt: data.session.expires_at ? data.session.expires_at * 1000 : Date.now() + 3600 * 1000 * 24,
              tokenType: 'bearer',
              user: sbUser,
            });
          }
        } else {
          // Check local stored session if any
          const stored = localStorage.getItem(AUTH_STORAGE_KEY);
          if (stored) {
            try {
              const parsed: AuthSession = JSON.parse(stored);
              if (parsed && parsed.user) {
                setUser(parsed.user);
                setSession(parsed);
              }
            } catch (e) {
              // ignore json parse error
            }
          }
        }

        if (user) {
          const devices = await deviceSessionService.getUserDevices(user.id);
          setDeviceSessions(devices);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      }
    };

    initAuth();
  }, []);

  // Sync user state changes with device sessions
  useEffect(() => {
    if (user?.id) {
      deviceSessionService.getUserDevices(user.id).then(setDeviceSessions);
    }
  }, [user?.id]);

  const login = async (formData: LoginFormData): Promise<AuthResult> => {
    setIsLoading(true);
    try {
      const result = await authService.login(formData);
      if (result.success && result.user && result.session) {
        setUser(result.user);
        setSession(result.session);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(result.session));
        const devices = await deviceSessionService.getUserDevices(result.user.id);
        setDeviceSessions(devices);
      }
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (formData: RegisterFormData): Promise<AuthResult> => {
    setIsLoading(true);
    try {
      const result = await authService.register(formData);
      if (result.success && result.user && result.session) {
        setUser(result.user);
        setSession(result.session);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(result.session));
      }
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await authService.logout(session?.accessToken);
      setUser(null);
      setSession(null);
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  };

  const logoutAllDevices = async (): Promise<void> => {
    if (!user) return;
    setIsLoading(true);
    try {
      await authService.logoutAllDevices(user.id, 'dev_sess_current');
      const updated = await deviceSessionService.getUserDevices(user.id);
      setDeviceSessions(updated);
    } finally {
      setIsLoading(false);
    }
  };

  const sendOtp = async (params: {
    identifier: string;
    type?: OtpChallenge['type'];
    channel?: OtpChallenge['channel'];
  }): Promise<OtpChallenge> => {
    return authService.sendOtp(params);
  };

  const verifyOtp = async (params: {
    code: string;
    challengeId?: string;
    identifier?: string;
  }): Promise<{ success: boolean; message?: string; error?: string }> => {
    const res = await authService.verifyOtp(params);
    if (res.success && user) {
      // Mark verified
      const updatedUser = { ...user, phoneVerified: true, emailVerified: true };
      setUser(updatedUser);
      if (session) {
        const updatedSession = { ...session, user: updatedUser };
        setSession(updatedSession);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedSession));
      }
    }
    return res;
  };

  const requestPasswordReset = async (email: string): Promise<{ success: boolean; message: string }> => {
    return authService.requestPasswordReset(email);
  };

  const resetPassword = async (formData: {
    newPassword: string;
    confirmPassword: string;
    token?: string;
  }): Promise<{ success: boolean; message?: string; error?: string }> => {
    return authService.resetPassword(formData);
  };

  const revokeDeviceSession = async (sessionId: string): Promise<boolean> => {
    if (!user) return false;
    const success = await deviceSessionService.revokeDevice(sessionId, user.id);
    if (success) {
      setDeviceSessions((prev) => prev.filter((s) => s.id !== sessionId));
    }
    return success;
  };

  const refreshDevices = async (): Promise<void> => {
    if (user?.id) {
      const devices = await deviceSessionService.getUserDevices(user.id);
      setDeviceSessions(devices);
    }
  };

  // Sandbox Role Switcher (Preserves auth session but simulates permissions)
  const switchRoleDemo = (newRole: UserRole) => {
    if (!user) {
      setUser({
        id: `usr_${newRole.toLowerCase()}_01`,
        email: `${newRole.toLowerCase()}@smartpay.id`,
        fullName: `Demo ${newRole}`,
        role: newRole,
        kycStatus: KycStatus.VERIFIED,
        status: 'active',
        emailVerified: true,
        phoneVerified: true,
        twoFactorEnabled: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    const updated = { ...user, role: newRole };
    setUser(updated);
    if (session) {
      const updatedSession = { ...session, user: updated };
      setSession(updatedSession);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedSession));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        role: user?.role || UserRole.CUSTOMER,
        kycStatus: user?.kycStatus || KycStatus.UNVERIFIED,
        status: user?.status || 'active',
        isAuthenticated: Boolean(user && user.status === 'active'),
        isLoading,
        deviceSessions,
        login,
        register,
        logout,
        logoutAllDevices,
        sendOtp,
        verifyOtp,
        requestPasswordReset,
        resetPassword,
        revokeDeviceSession,
        refreshDevices,
        switchRoleDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
