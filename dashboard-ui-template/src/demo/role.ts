import type { UserRole } from '../types';

export const DEMO_ROLES: { role: UserRole; label: string; name: string; email: string; home: string }[] = [
  { role: 'student', label: 'Student', name: 'Juan Dela Cruz', email: 'juan.delacruz@student.demo', home: '/dashboard' },
  { role: 'admin', label: 'Admin (QCYDO)', name: 'Maria Santos', email: 'maria.santos@qcydo.demo', home: '/admin/dashboard' },
  { role: 'system_admin', label: 'System admin', name: 'Jose Reyes', email: 'jose.reyes@sysadmin.demo', home: '/system-admin/dashboard' },
  { role: 'supervisor', label: 'Supervisor', name: 'Ana Villanueva', email: 'ana.villanueva@supervisor.demo', home: '/supervisor/dashboard' },
  { role: 'school_coordinator', label: 'School coordinator', name: 'Carlo Mendoza', email: 'carlo.mendoza@school.demo', home: '/school/dashboard' },
  { role: 'treasury', label: 'Treasury', name: 'Liza Garcia', email: 'liza.garcia@treasury.demo', home: '/treasury/dashboard' },
];

const KEY = 'demo.role';

export function readRole(): UserRole {
  try {
    const saved = localStorage.getItem(KEY) as UserRole | null;
    if (saved && DEMO_ROLES.some((r) => r.role === saved)) return saved;
  } catch {}
  return 'student';
}

export function saveRole(role: UserRole) {
  try {
    localStorage.setItem(KEY, role);
  } catch {}
}
