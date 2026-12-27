// Demo build: a fake signed-in user. Switch roles with the "Demo role" pill.
import React, { createContext, useContext, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { User, UserRole } from '../types';
import { DEMO_ROLES, readRole, saveRole } from '../demo/role';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  setRole: (role: UserRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRoleState] = useState<UserRole>(readRole);
  const value = useMemo<AuthContextType>(() => {
    const info = DEMO_ROLES.find((r) => r.role === role) ?? DEMO_ROLES[0];
    const user = { id: '42', name: info.name, email: info.email, role, application_code: 'APP-2026-0042' } as User;
    return {
      user,
      role,
      setRole: (next) => {
        saveRole(next);
        setRoleState(next);
      },
      logout: () => toast('Sign out is turned off in this demo.'),
    };
  }, [role]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
