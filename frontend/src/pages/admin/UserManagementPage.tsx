import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Search,
  Lock,
  Unlock,
  Key,
  Trash2,
  History,
  Users,
  Filter,
  RefreshCw,
  Globe,
  Clock,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  getUsers,
  getAuditLogs,
  createSystemUser,
  updateUserStatus,
  deleteSystemUser,
  resetUserPassword,
  type AuditLogItem
} from '../../api/admin';

interface ManagedUser {
  id: string;
  rawId: number | string;
  name: string;
  email: string;
  role: 'Student' | 'Staff' | 'Admin' | 'Supervisor' | 'School Coordinator';
  department: string;
  status: 'Active' | 'Locked' | 'Pending Approval';
  createdAt: string;
}

export const UserManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'audit_logs'>('users');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingAudits, setLoadingAudits] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<AuditLogItem | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('January10');
  const [role, setRole] = useState<'Student' | 'Staff' | 'Admin' | 'Supervisor' | 'School Coordinator'>('Staff');
  const [department, setDepartment] = useState('Quezon City Youth Development Office (QCYDO)');

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await getUsers();
      const rawData: any = res.data;
      const userList: any[] = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
        ? rawData.data
        : Array.isArray(rawData?.users)
        ? rawData.users
        : [];

      if (Array.isArray(userList)) {
        const roleLabelMap: Record<string, string> = {
          student: 'Student',
          admin: 'Admin',
          supervisor: 'Supervisor',
          school_coordinator: 'School Coordinator',
          treasury: 'Staff',
          system_admin: 'Admin',
        };
        const mapped: ManagedUser[] = userList.map((u: any) => ({
          id: `USR-${String(u.id).padStart(3, '0')}`,
          rawId: u.id,
          name: u.name || 'User Account',
          email: u.email || 'N/A',
          role: (roleLabelMap[u.role] || u.role || 'Staff') as any,
          department: u.department || 'Quezon City Youth Development Office',
          status: (u.status === 'active' || u.is_email_verified ? 'Active' : u.status === 'locked' ? 'Locked' : 'Pending Approval') as any,
          createdAt: u.created_at ? u.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
        }));
        setUsers(mapped);
      }
    } catch (err: any) {
      console.warn('Could not load user accounts:', err);
      toast.error('Failed to load user accounts from database');
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchAuditLogs = async () => {
    setLoadingAudits(true);
    try {
      const res = await getAuditLogs({ limit: 150 });
      const raw: any = res.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.logs) ? raw.logs : (Array.isArray(raw?.data) ? raw.data : []));
      setAuditLogs(list);
    } catch (err: any) {
      console.warn('Could not load audit logs:', err);
    } finally {
      setLoadingAudits(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchAuditLogs();
  }, []);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) {
      toast.error('Please fill in user name and email');
      return;
    }

    try {
      await createSystemUser({
        name,
        email,
        role,
        department,
        password: password || 'January10'
      });
      toast.success(`New ${role} account created for ${name}! Password set to "${password || 'January10'}"`);
      setShowAddModal(false);
      resetForm();
      fetchUsers();
      fetchAuditLogs();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create user account');
    }
  };

  const handleToggleLock = async (user: ManagedUser) => {
    try {
      const newStatus = user.status === 'Locked' ? 'active' : 'locked';
      await updateUserStatus(user.rawId, {
        status: newStatus,
        rationale: `Admin toggled status to ${newStatus}`
      });
      toast.success(`User ${user.name} (${user.email}) is now ${newStatus === 'active' ? 'Active' : 'Locked'}.`);
      fetchUsers();
      fetchAuditLogs();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleResetPassword = async (user: ManagedUser) => {
    try {
      await resetUserPassword(user.rawId, 'January10');
      toast.success(`Password for ${user.email} reset to default: "January10"`);
      fetchAuditLogs();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    }
  };

  const handleDeleteUser = async (user: ManagedUser) => {
    if (!window.confirm(`Are you sure you want to permanently delete user ${user.name} (${user.email})?`)) {
      return;
    }
    try {
      await deleteSystemUser(user.rawId);
      toast.success(`User account ${user.email} permanently removed.`);
      fetchUsers();
      fetchAuditLogs();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete user account');
    }
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('January10');
    setRole('Staff');
    setDepartment('Quezon City Youth Development Office (QCYDO)');
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredAudits = auditLogs.filter((log) => {
    const matchesSearch =
      (log.actor_id && log.actor_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.actor_name && log.actor_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.action && log.action.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.rationale && log.rationale.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.entity_id && log.entity_id.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesAction =
      auditActionFilter === 'all' ||
      (auditActionFilter === 'AUTH' && log.action.includes('LOGIN')) ||
      (auditActionFilter === 'USER_MGMT' && log.action.startsWith('USER_')) ||
      (auditActionFilter === 'APPLICATION' && log.entity_type === 'application');

    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Administration</span>}
        title="User Management & Security Audits"
        description="Manage institutional accounts, role authorizations, and review immutable user audit logs across the portal."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => { fetchUsers(); fetchAuditLogs(); }}
              leftIcon={<RefreshCw className={`h-4 w-4 ${loadingUsers || loadingAudits ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => { resetForm(); setShowAddModal(true); }}
              leftIcon={<UserPlus className="h-4 w-4" />}
            >
              Create New User Account
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-3 border-b border-[var(--line)] pb-2">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all ${
 activeTab === 'users'
              ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)]'
              : 'bg-[var(--surface)]  text-[var(--ink-soft)]  hover:bg-[var(--surface-3)]  border border-[var(--line)] '
          }`}
        >
          <Users className="h-4 w-4" />
          User Accounts ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('audit_logs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all ${
 activeTab === 'audit_logs'
              ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)]'
              : 'bg-[var(--surface)]  text-[var(--ink-soft)]  hover:bg-[var(--surface-3)]  border border-[var(--line)] '
          }`}
        >
          <History className="h-4 w-4" />
          User Audit Logs ({auditLogs.length})
        </button>
      </div>

      {activeTab === 'users' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-[var(--ink-soft)]" />
              <input
                id="admin-user-search-query"
                name="searchQuery"
                type="text"
                placeholder="Search user name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-64 h-9 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-primary shadow-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['all', 'Admin', 'Staff', 'Supervisor', 'School Coordinator', 'Student'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs font-semibold transition-all border ${
 roleFilter === r
 ? 'bg-[var(--brand)] border-transparent text-white shadow-[var(--shadow-sm)] font-bold'
                      : 'bg-[var(--surface)]  border-[var(--line)]  text-[var(--ink)]  shadow-xs hover:bg-[var(--surface-2)]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase font-bold border-b border-border">
                  <tr>
                    <th className="p-3">User ID & Name</th>
                    <th className="p-3">Email Address</th>
                    <th className="p-3">System Role</th>
                    <th className="p-3">Department / Institution</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Security & Action Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)] font-sans">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-[var(--ink-soft)]">
                        No user accounts matched your search.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-[var(--surface-2)] transition-colors">
                        <td className="p-3">
                          <div>
                            <span className="font-mono font-bold text-[var(--brand)] block">{u.id}</span>
                            <span className="font-bold text-[var(--ink)] ">{u.name}</span>
                          </div>
                        </td>
                        <td className="p-3 text-[var(--ink)] font-medium">{u.email}</td>
                        <td className="p-3">
                          <Badge
                            variant={
                              u.role === 'Admin'
                                ? 'destructive'
                                : u.role === 'Supervisor'
                                ? 'warning'
                                : u.role === 'Staff'
                                ? 'info'
                                : 'primary'
                            }
                          >
                            {u.role}
                          </Badge>
                        </td>
                        <td className="p-3 text-[var(--ink-soft)] ">{u.department}</td>
                        <td className="p-3">
                          <Badge
                            variant={u.status === 'Active' ? 'success' : u.status === 'Locked' ? 'destructive' : 'warning'}
                          >
                            {u.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleResetPassword(u)}
                              leftIcon={<Key className="h-3.5 w-3.5 text-[var(--ink-soft)]" />}
                              title="Reset Password to January10"
                            >
                              Reset Pass
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleLock(u)}
                              leftIcon={u.status === 'Locked' ? <Unlock className="h-3.5 w-3.5 text-[var(--ok)]" /> : <Lock className="h-3.5 w-3.5 text-[var(--warn)]" />}
                            >
                              {u.status === 'Locked' ? 'Unlock' : 'Lock'}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteUser(u)}
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                              title="Delete Account"
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'audit_logs' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-[var(--ink-soft)]" />
              <input
                id="admin-audit-search-query"
                name="auditSearchQuery"
                type="text"
                placeholder="Search actor, action, rationale, ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-72 h-9 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-primary shadow-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--ink-soft)] flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" /> Category:
              </span>
              {[
                { label: 'All Activities', value: 'all' },
                { label: 'Login & 2FA Auth', value: 'AUTH' },
                { label: 'User Management', value: 'USER_MGMT' },
                { label: 'Application Workflows', value: 'APPLICATION' },
              ].map((c) => (
                <button
                  key={c.value}
                  onClick={() => setAuditActionFilter(c.value)}
                  className={`px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs font-semibold transition-all border ${
 auditActionFilter === c.value
 ? 'bg-[var(--brand)] border-transparent text-white shadow-[var(--shadow-sm)] font-bold'
                      : 'bg-[var(--surface)]  border-[var(--line)]  text-[var(--ink)]  shadow-xs hover:bg-[var(--surface-2)]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase font-bold border-b border-border">
                  <tr>
                    <th className="p-3">Log ID & Timestamp</th>
                    <th className="p-3">Actor / User</th>
                    <th className="p-3">Action Event</th>
                    <th className="p-3">Entity & Target</th>
                    <th className="p-3">Rationale & Details</th>
                    <th className="p-3">IP / Device</th>
                    <th className="p-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)] font-sans">
                  {filteredAudits.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-[var(--ink-soft)]">
                        {loadingAudits ? 'Loading audit logs...' : 'No audit log records found for this filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredAudits.map((log) => {
                      const isAuth = log.action.includes('LOGIN');
                      const isUserMgmt = log.action.startsWith('USER_');
                      const isLock = log.action.includes('LOCKED');

                      return (
                        <tr key={log.id} className="hover:bg-[var(--surface-2)] transition-colors">
                          <td className="p-3 font-mono">
                            <span className="font-bold text-[var(--ink)] block">#{log.id}</span>
                            <span className="text-[11px] text-[var(--ink-soft)] flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3" />
                              {new Date(log.timestamp).toLocaleString()}
                            </span>
                          </td>

                          <td className="p-3">
                            <div className="font-medium text-[var(--ink)] ">
                              {log.actor_name || log.actor_id}
                            </div>
                            <div className="text-[11px] text-[var(--ink-soft)]">
                              {log.actor_email ? log.actor_email : log.actor_id} •{' '}
                              <span className="uppercase font-bold text-[var(--brand)] ">
                                {log.actor_role}
                              </span>
                            </div>
                          </td>

                          <td className="p-3">
                            <Badge
                              variant={
                                isLock
                                  ? 'destructive'
                                  : isAuth
                                  ? 'success'
                                  : isUserMgmt
                                  ? 'primary'
                                  : 'secondary'
                              }
                              className="font-mono text-[0.72rem]"
                            >
                              {log.action}
                            </Badge>
                          </td>

                          <td className="p-3">
                            <span className="font-bold text-[var(--ink)] block capitalize">
                              {log.entity_type}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--ink-soft)]">
                              {log.entity_id || 'N/A'}
                            </span>
                          </td>

                          <td className="p-3 max-w-[280px]">
                            <p className="truncate text-[var(--ink)] font-medium" title={log.rationale || ''}>
                              {log.rationale || 'System recorded event'}
                            </p>
                            {log.previous_state && log.new_state && (
                              <span className="text-[0.72rem] text-[var(--ink-soft)] block mt-0.5">
                                State: <span className="line-through">{log.previous_state}</span> → <span className="font-bold text-[var(--ok)]">{log.new_state}</span>
                              </span>
                            )}
                          </td>

                          <td className="p-3 font-mono text-[11px] text-[var(--ink-soft)]">
                            <div className="flex items-center gap-1">
                              <Globe className="h-3 w-3 text-[var(--ink-soft)]" />
                              {log.ip_address || '127.0.0.1'}
                            </div>
                          </td>

                          <td className="p-3 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedAudit(log)}
                              leftIcon={<Eye className="h-3.5 w-3.5 text-[var(--brand)]" />}
                              className="text-xs"
                            >
                              View
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedAudit && (
        <Modal
          isOpen={!!selectedAudit}
          onClose={() => setSelectedAudit(null)}
          title={`Audit Event Trail #${selectedAudit.id}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] space-y-2.5">
              <div className="flex justify-between border-b border-[var(--line)] pb-2">
                <span className="text-[var(--ink-soft)]">Action Code:</span>
                <span className="font-mono font-bold text-[var(--brand)] ">{selectedAudit.action}</span>
              </div>
              <div className="flex justify-between border-b border-[var(--line)] pb-2">
                <span className="text-[var(--ink-soft)]">Timestamp:</span>
                <span className="font-medium text-[var(--ink)] ">{new Date(selectedAudit.timestamp).toUTCString()}</span>
              </div>
              <div className="flex justify-between border-b border-[var(--line)] pb-2">
                <span className="text-[var(--ink-soft)]">Actor ID / Email:</span>
                <span className="font-bold text-[var(--ink)] ">{selectedAudit.actor_id} ({selectedAudit.actor_role})</span>
              </div>
              <div className="flex justify-between border-b border-[var(--line)] pb-2">
                <span className="text-[var(--ink-soft)]">Target Entity:</span>
                <span className="font-medium text-[var(--ink)] ">{selectedAudit.entity_type} (ID: {selectedAudit.entity_id})</span>
              </div>
              <div className="flex justify-between border-b border-[var(--line)] pb-2">
                <span className="text-[var(--ink-soft)]">IP Address:</span>
                <span className="font-mono text-[var(--ink)] ">{selectedAudit.ip_address || 'Local / Proxied'}</span>
              </div>
              <div>
                <span className="text-[var(--ink-soft)] block mb-1">Audit Rationale / Event Payload:</span>
                <div className="p-2.5 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] font-mono text-[11px] text-[var(--ink)] whitespace-pre-wrap">
                  {selectedAudit.rationale || 'No additional rationale provided.'}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="primary" size="sm" onClick={() => setSelectedAudit(null)}>
                Close Viewer
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {showAddModal && (
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Create New System Account"
          description="Assign user roles and department access permissions"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveUser} className="font-bold">
                Create User Account
              </Button>
            </>
          }
        >
          <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
            <div>
              <label htmlFor="user-full-name-input" className="block font-bold text-[var(--ink)] mb-1">User Full Name</label>
              <input
                id="user-full-name-input"
                name="userFullName"
                type="text"
                placeholder="e.g. Dr. Robert Vance"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full h-10 px-3 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary shadow-xs "
              />
            </div>

            <div>
              <label htmlFor="user-email-input" className="block font-bold text-[var(--ink)] mb-1">Email Address</label>
              <input
                id="user-email-input"
                name="userEmail"
                type="email"
                placeholder="robert.vance@qc.edu.ph"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-10 px-3 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary shadow-xs "
              />
            </div>

            <div>
              <label htmlFor="user-password-input" className="block font-bold text-[var(--ink)] mb-1">Initial Password</label>
              <input
                id="user-password-input"
                name="userPassword"
                type="text"
                placeholder="January10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-10 px-3 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary shadow-xs "
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="user-role-select" className="block font-bold text-[var(--ink)] mb-1">Assign Role</label>
                <select
                  id="user-role-select"
                  name="userRole"
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full h-10 px-3 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary shadow-xs "
                >
                  <option value="Staff">Financial Aid Staff / Treasury</option>
                  <option value="Admin">Super Admin</option>
                  <option value="Supervisor">Scholarship Validator / Supervisor</option>
                  <option value="School Coordinator">School Coordinator</option>
                  <option value="Student">Student Scholar</option>
                </select>
              </div>

              <div>
                <label htmlFor="user-department-input" className="block font-bold text-[var(--ink)] mb-1">Department / Campus</label>
                <input
                  id="user-department-input"
                  name="userDepartment"
                  type="text"
                  placeholder="QCYDO Aid Office"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                  className="w-full h-10 px-3 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary shadow-xs "
                />
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default UserManagementPage;

