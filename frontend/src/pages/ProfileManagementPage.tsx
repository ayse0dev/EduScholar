import React, { useState } from 'react';
import {
  User as UserIcon,
  ShieldCheck,
  Palette,
  Lock,
  Bell,
  CheckCircle2,
  Sparkles,
  Camera,
  RefreshCw,
  Sun,
  Moon,
  Smartphone,
  Mail,
  MapPin,
  Building2,
  Phone,
  KeyRound,
  Eye,
  EyeOff,
  ShieldAlert,
  Globe,
  Sliders,
  Award,
  Check,
  Settings
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, ACCENT_COLOR_PRESETS } from '../context/ThemeContext';
import type { AccentColor, FontSizeOption } from '../context/ThemeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { toast } from 'sonner';
import { useSearchParams, useLocation, Link, Navigate } from 'react-router-dom';

const SETTINGS_TABS = ['appearance', 'security', 'notifications'] as const;

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=250&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=250&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=250&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=250&q=80',
];

function StaffInfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 text-[var(--ink-soft)] shrink-0">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-bold text-[var(--ink-soft)]">{label}</dt>
        <dd className={`m-0 mt-0.5 text-sm font-semibold break-words ${value ? 'text-[var(--ink)]' : 'text-[var(--ink-soft)] italic font-normal'}`}>
          {value || 'Not on file'}
        </dd>
      </div>
    </div>
  );
}

const initialsOf = (name?: string) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

export const ProfileManagementPage: React.FC = () => {
  const { user, updateUserProfile, changePassword } = useAuth();
  const {
    theme,
    setTheme,
    accentColor,
    setAccentColor,
    customHex,
    fontSize,
    setFontSize,
    resetPreferences
  } = useTheme();

  const [searchParams, setSearchParams] = useSearchParams();
  const { pathname } = useLocation();
  const isSettings = pathname === '/settings';
  const tabParam = searchParams.get('tab') || '';
  const settingsTab = (SETTINGS_TABS as readonly string[]).includes(tabParam) ? tabParam : 'appearance';
  const activeTab = isSettings ? settingsTab : 'profile';
  const isStaff = !!user && user.role !== 'student';

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '0917-889-1234');
  const [address, setAddress] = useState(user?.address || '123 Katipunan Ave');
  const [barangay, setBarangay] = useState(user?.barangay || 'Barangay Batasan Hills, Quezon City');
  const [department, setDepartment] = useState(user?.department || (user?.role === 'student' ? 'College of Computer Studies' : 'Quezon City Youth Development Office'));
  const [avatar, setAvatar] = useState(user?.avatar || AVATAR_PRESETS[0]);
  const [bio, setBio] = useState('Passionate Quezon City Scholar pursuing academic excellence and community development.');

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);

  const [customHexInput, setCustomHexInput] = useState(customHex || '#2563eb');

  const [emailNotifs, setEmailNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(true);
  const [twoFactor, setTwoFactor] = useState(false);

  const handleTabChange = (tabId: string) => {
    setSearchParams({ tab: tabId });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile({
      name,
      email,
      phone,
      address,
      barangay,
      department,
      avatar,
    });
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPwd) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPwd.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error('New passwords do not match.');
      return;
    }

    setIsUpdatingPwd(true);
    const success = await changePassword(currentPwd, newPwd);
    setIsUpdatingPwd(false);
    if (success) {
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    }
  };

  const getRoleLabel = () => {
    switch (user?.role) {
      case 'student': return 'QC Verified Scholar';
      case 'admin': return 'QCYDO Administrator';
      case 'supervisor': return 'Academic Supervisor';
      case 'school_coordinator': return 'Partner School Coordinator';
      case 'treasury': return 'Treasury Officer';
      case 'system_admin': return 'System Administrator';
      default: return 'Authenticated User';
    }
  };

  if (!isSettings && (SETTINGS_TABS as readonly string[]).includes(tabParam)) {
    return <Navigate to={`/settings?tab=${tabParam}`} replace />;
  }

  const settingsTabs = [
    { id: 'appearance', label: 'Customize UI & Colors', icon: <Palette className="h-4 w-4 text-[var(--brand)]" /> },
    { id: 'security', label: 'Security & Password', icon: <Lock className="h-4 w-4 text-[var(--ok)]" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4 text-[var(--warn)]" /> },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {isSettings ? (
        <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
          <div className="px-6 py-5 flex items-start gap-3">
            <span className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Settings</h1>
              <p className="m-0 mt-1 text-[0.95rem] text-[var(--ink-soft)]">Choose how the portal looks, keep your account secure, and pick which alerts you get.</p>
            </div>
          </div>
          <div role="tablist" aria-label="Settings sections" className="border-t border-[var(--line)] bg-[var(--surface-2)] px-4 sm:px-6 flex overflow-x-auto gap-1 sm:gap-2">
            {settingsTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-[var(--brand)] text-[var(--brand)] bg-[var(--surface)] shadow-xs rounded-t-xl'
                    : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
      <div className="relative overflow-hidden rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div className="h-36 sm:h-44 bg-[linear-gradient(120deg,var(--navy)_0%,var(--brand-dark)_55%,var(--brand)_100%)] relative p-6 flex justify-between items-start">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/20 via-transparent to-black/30 pointer-events-none" />
          <div className="relative z-10 flex items-center gap-2">
            <Badge variant="primary" size="md" className="bg-white/20 text-white backdrop-blur-md border border-white/30 font-bold">
              <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-300" /> Account & Profile Portal
            </Badge>
          </div>
          <div className="relative z-10 hidden sm:block text-right text-white/80 text-xs font-mono font-medium">
            <span>QC GovServe Platform • ID: {user?.id || 'USR-2026'}</span>
          </div>
        </div>

        <div className="px-6 pb-6 pt-0 relative flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-14 sm:-mt-16 z-20">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            {isStaff ? (
              user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name || 'Profile photo'}
                  className="h-24 w-24 sm:h-28 sm:w-28 rounded-[var(--gs-radius)] object-cover border-4 border-white shadow-[var(--shadow)] bg-[var(--surface-3)]"
                />
              ) : (
                <span
                  className="h-24 w-24 sm:h-28 sm:w-28 rounded-[var(--gs-radius)] border-4 border-white shadow-[var(--shadow)] bg-[var(--brand)] text-white flex items-center justify-center text-3xl font-bold"
                  aria-label={`${user?.name || 'Staff'} profile`}
                >
                  {initialsOf(user?.name)}
                </span>
              )
            ) : (
            <div className="relative group">
              <img
                src={avatar}
                alt={user?.name || 'User Profile Avatar'}
                className="h-24 w-24 sm:h-28 sm:w-28 rounded-[var(--gs-radius)] object-cover border-4 border-white shadow-[var(--shadow)] bg-[var(--surface-3)] "
              />
              <button
                type="button"
                onClick={() => handleTabChange('profile')}
                className="absolute bottom-1 right-1 p-2 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] hover:bg-[var(--brand-dark)] transition-all cursor-pointer"
                title="Change Avatar"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            )}

            <div className="space-y-1 sm:pt-[4.6rem]">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
                  {name || user?.name || 'PIA MARIE FANER'}
                </h1>
                <Badge variant="success" size="sm" className="font-bold">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Active
                </Badge>
              </div>
              <p className="text-xs font-bold text-[var(--brand)] flex items-center justify-center sm:justify-start gap-1">
                <ShieldCheck className="h-4 w-4" /> {getRoleLabel()}
              </p>
              <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
                {isStaff ? [user?.email, user?.barangay].filter(Boolean).join(' • ') : `${email || user?.email || 'student@qc.gov.ph'} • ${barangay}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 md:pt-0">
            {user?.role === 'student' && (
              <Link to="/student/profile">
                <Button variant="outline" size="sm" leftIcon={<Award className="h-4 w-4 text-[var(--warn)]" />}>
                  View Registry Certificate
                </Button>
              </Link>
            )}
            <Link to="/settings">
              <Button variant="primary" size="sm" leftIcon={<Settings className="h-4 w-4" />}>
                Settings
              </Button>
            </Link>
          </div>
        </div>
      </div>
      )}

      {activeTab === 'profile' && isStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          <Card className="lg:col-span-2 bg-[var(--surface)] border-[var(--line)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[var(--ink)]">
                <UserIcon className="h-5 w-5 text-[var(--brand)]" /> Account information
              </CardTitle>
              <CardDescription className="text-[var(--ink-soft)]">
                Staff account details are set when the account is created and can't be changed here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="m-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-[var(--line-soft)]">
                <StaffInfoRow icon={<UserIcon className="h-4 w-4" />} label="Full name" value={user?.name} />
                <StaffInfoRow icon={<Mail className="h-4 w-4" />} label="Email address" value={user?.email} />
                <StaffInfoRow icon={<ShieldCheck className="h-4 w-4" />} label="Role" value={getRoleLabel()} />
                <StaffInfoRow icon={<Building2 className="h-4 w-4" />} label="Office / department" value={user?.department} />
                <StaffInfoRow icon={<Phone className="h-4 w-4" />} label="Mobile number" value={user?.phone} />
                <StaffInfoRow icon={<MapPin className="h-4 w-4" />} label="Office address" value={user?.address} />
                <StaffInfoRow icon={<Globe className="h-4 w-4" />} label="Barangay" value={user?.barangay} />
              </dl>
              <div className="mt-4 flex items-start gap-2.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] p-3 text-xs text-[var(--ink-soft)]">
                <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[var(--ink-soft)]" aria-hidden="true" />
                <p className="m-0 leading-relaxed">
                  These details are fixed. If something is wrong, contact the System Administrator. Your profile photo comes from the QC Citizen Registry. You can still change your password in{' '}
                  <Link to="/settings?tab=security" className="font-bold text-[var(--brand)]">Settings</Link>.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[linear-gradient(135deg,var(--navy),var(--brand-dark))] text-white border-transparent self-start">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="success" size="sm" className="bg-emerald-500/20 text-emerald-300 border-emerald-400/30">
                  VERIFIED STAFF
                </Badge>
                <ShieldCheck className="h-5 w-5 text-blue-300" />
              </div>
              <div>
                <p className="text-[0.72rem] text-blue-200 uppercase font-mono tracking-wider">Account standing</p>
                <h4 className="font-heading font-bold text-base text-white">{getRoleLabel()}</h4>
              </div>
              <p className="text-xs text-blue-200/80 leading-relaxed">
                Access is managed by the System Administrator through User management.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'profile' && !isStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
                  <UserIcon className="h-5 w-5 text-[var(--brand)]" /> Personal & Account Information
                </CardTitle>
                <CardDescription className="text-[var(--ink-soft)] ">
                  Update your contact details, address, and profile photo used across GovServe services.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-3 h-4 w-4 text-[var(--ink-soft)]" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-9 pr-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          placeholder="Your Full Legal Name"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-[var(--ink-soft)]" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-9 pr-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          placeholder="name@qc.gov.ph"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Mobile Phone Number
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-3 h-4 w-4 text-[var(--ink-soft)]" />
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-9 pr-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          placeholder="09XX-XXX-XXXX"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Institution / Department
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-3 h-4 w-4 text-[var(--ink-soft)]" />
                        <input
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-9 pr-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          placeholder="Department name"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Street Address
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 h-4 w-4 text-[var(--ink-soft)]" />
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-9 pr-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          placeholder="House No., Street Name"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        QC Barangay Location
                      </label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-3 h-4 w-4 text-[var(--ink-soft)]" />
                        <input
                          type="text"
                          value={barangay}
                          onChange={(e) => setBarangay(e.target.value)}
                          className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-9 pr-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          placeholder="Barangay, Quezon City"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                      Bio / Short Introduction
                    </label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] p-3 text-xs font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      placeholder="Share a short bio or statement..."
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button type="submit" variant="primary" size="md">
                      Save Profile Updates
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-[var(--ink)] flex items-center gap-2">
                  <Camera className="h-4 w-4 text-[var(--brand)]" /> Profile Picture & Swatches
                </CardTitle>
                <CardDescription className="text-xs text-[var(--ink-soft)]">
                  Select a high-resolution avatar swatch or paste a custom image URL.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-center py-2">
                  <img
                    src={avatar}
                    alt="Current Avatar"
                    className="h-24 w-24 rounded-[var(--gs-radius)] object-cover border-2 border-[var(--brand)] shadow-[var(--shadow-sm)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[var(--ink-soft)] mb-2">
                    Preset Avatar Swatches
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {AVATAR_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAvatar(preset)}
                        className={`relative rounded-[var(--gs-radius-sm)] overflow-hidden border-2 transition-all p-0.5 cursor-pointer ${
 avatar === preset ? 'border-[var(--brand)] scale-105 shadow-[var(--shadow-sm)]' : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={preset} alt={`Avatar Preset ${idx + 1}`} className="h-14 w-full object-cover rounded-lg" />
                        {avatar === preset && (
                          <span className="absolute top-1 right-1 bg-[var(--brand)] text-white rounded-full p-0.5 shadow-xs">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                    Custom Image URL
                  </label>
                  <input
                    type="url"
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] p-2.5 text-xs font-mono text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    placeholder="https://example.com/avatar.jpg"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[linear-gradient(135deg,var(--navy),var(--brand-dark))] text-white border-transparent">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="success" size="sm" className="bg-emerald-500/20 text-emerald-300 border-emerald-400/30">
                    VERIFIED USER
                  </Badge>
                  <ShieldCheck className="h-5 w-5 text-blue-300" />
                </div>
                <div>
                  <p className="text-[0.72rem] text-blue-200 uppercase font-mono tracking-wider">Account Standing</p>
                  <h4 className="font-heading font-bold text-base text-white">Full Access Granted</h4>
                </div>
                <p className="text-xs text-blue-200/80 leading-relaxed">
                  Your identity is cryptographically registered with Quezon City Citizens Charter database.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'appearance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
                  <Palette className="h-5 w-5 text-[var(--brand)] " /> Theme Color Accents
                </CardTitle>
                <CardDescription className="text-[var(--ink-soft)] ">
                  Select your preferred primary color theme. Buttons, active highlights, and indicators will immediately update.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-[var(--ink)] mb-3">
                    Curated QC Theme Color Swatches
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ACCENT_COLOR_PRESETS.map((preset) => {
                      const isSelected = accentColor === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAccentColor(preset.id as AccentColor)}
                          className={`flex items-center gap-3 p-3 rounded-[var(--gs-radius)] border text-left transition-all cursor-pointer group ${
 isSelected
 ? 'border-slate-900  bg-[var(--surface-2)]  shadow-[var(--shadow-sm)] ring-2 ring-slate-900/10 '
                              : 'border-[var(--line)]  hover:border-[var(--line)]  hover:bg-[var(--surface-2)]'
                          }`}
                        >
                          <span
                            className={`h-7 w-7 rounded-[var(--gs-radius-sm)] ${preset.bgClass} shadow-[var(--shadow-sm)] flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform`}
                          >
                            {isSelected && <Check className="h-4 w-4 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--ink)] leading-tight truncate">
                              {preset.name}
                            </p>
                            <p className="text-[0.72rem] text-[var(--ink-soft)] font-mono truncate">
                              {preset.hex}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-[var(--ink)] ">Custom Color Picker</h4>
                      <p className="text-[11px] text-[var(--ink-soft)]">Pick any custom HEX code for your personal theme accent.</p>
                    </div>
                    {accentColor === 'custom' && (
                      <Badge variant="primary" size="sm">Active Custom</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={customHexInput}
                      onChange={(e) => {
                        setCustomHexInput(e.target.value);
                        setAccentColor('custom', e.target.value);
                      }}
                      className="h-10 w-12 rounded-[var(--gs-radius-sm)] border border-[var(--line)] cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={customHexInput}
                      onChange={(e) => {
                        setCustomHexInput(e.target.value);
                        if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
                          setAccentColor('custom', e.target.value);
                        }
                      }}
                      className="w-36 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-mono font-bold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      placeholder="#2563eb"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAccentColor('custom', customHexInput)}
                    >
                      Apply Hex
                    </Button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--line-soft)] ">
                  <label className="block text-xs font-bold text-[var(--ink)] mb-3">
                    Interface Theme Mode
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setTheme('light')}
                      className={`flex items-center gap-3 p-4 rounded-[var(--gs-radius)] border transition-all cursor-pointer ${
 theme === 'light'
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]  text-[var(--heading)]  ring-2 ring-blue-500/30'
                          : 'border-[var(--line)]  text-[var(--ink)]  hover:bg-[var(--surface-2)] '
                      }`}
                    >
                      <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0">
                        <Sun className="h-5 w-5" />
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold">Light Mode</p>
                        <p className="text-[0.72rem] text-[var(--ink-soft)] ">Clean, crisp high-contrast layout</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTheme('dark')}
                      className={`flex items-center gap-3 p-4 rounded-[var(--gs-radius)] border transition-all cursor-pointer ${
 theme === 'dark'
                          ? 'border-[var(--brand)] bg-blue-950/50 text-blue-100 ring-2 ring-blue-500/30'
                          : 'border-[var(--line)]  text-[var(--ink)]  hover:bg-[var(--surface-2)] '
                      }`}
                    >
                      <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-slate-800 text-indigo-400 flex items-center justify-center shrink-0">
                        <Moon className="h-5 w-5" />
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold">Dark Mode</p>
                        <p className="text-[0.72rem] text-[var(--ink-soft)] ">Sleek OLED-friendly dark palette</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--line-soft)] ">
                  <label className="block text-xs font-bold text-[var(--ink)] mb-3">
                    Interface Font Scaling
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['sm', 'md', 'lg'] as FontSizeOption[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setFontSize(size)}
                        className={`p-3 rounded-[var(--gs-radius)] border text-center transition-all cursor-pointer ${
 fontSize === size
 ? 'border-[var(--brand)] bg-[var(--brand-soft)]  text-[var(--brand)]  font-bold ring-2 ring-blue-500/30'
                            : 'border-[var(--line)]  text-[var(--ink-soft)]  font-bold hover:bg-[var(--surface-2)] '
                        }`}
                      >
                        <span className="text-sm uppercase block">{size}</span>
                        <span className="text-[0.72rem] opacity-75 font-normal">
                          {size === 'sm' ? 'Compact (93.75%)' : size === 'md' ? 'Default (100%)' : 'Large (106.25%)'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <Button variant="ghost" size="sm" onClick={resetPreferences} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
                    Reset UI to Default
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => toast.success('UI preferences saved and stored!')}>
                    Save UI Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] sticky top-20">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-[var(--ink)] flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-primary" /> Real-time Live UI Preview
                </CardTitle>
                <CardDescription className="text-xs text-[var(--ink-soft)]">
                  This preview updates dynamically as you toggle colors & modes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface-2)] space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="primary" size="sm" className="font-bold">
                      SAMPLE BADGE
                    </Badge>
                    <span className="text-[0.72rem] font-mono text-[var(--ink-soft)]">LIVE PREVIEW</span>
                  </div>

                  <div>
                    <h4 className="font-heading font-bold text-sm text-[var(--ink)] ">
                      Quezon City Youth Grant 2026
                    </h4>
                    <p className="text-xs text-[var(--ink-soft)] mt-1">
                      Simulated interface element showing primary accent highlights.
                    </p>
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <Button variant="primary" size="sm" className="w-full">
                      Primary Action
                    </Button>
                    <Button variant="outline" size="sm" className="w-full">
                      Secondary
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-[var(--ink)] ">Sample Active Focus Input</label>
                  <input
                    type="text"
                    readOnly
                    value="Active focus ring matches theme color"
                    className="w-full rounded-[var(--gs-radius-sm)] border border-primary bg-[var(--surface)] p-2.5 text-xs font-semibold text-[var(--ink)] focus:outline-none ring-2 ring-primary/30"
                  />
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-[var(--ink)] ">Grant Progress</span>
                    <span className="text-primary font-mono">85%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: '85%' }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
                  <KeyRound className="h-5 w-5 text-[var(--ok)]" /> Change Security Password
                </CardTitle>
                <CardDescription className="text-[var(--ink-soft)] ">
                  Ensure your account uses a strong password with at least 8 characters.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPwd ? 'text' : 'password'}
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                        className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] py-2.5 pl-3 pr-10 text-xs font-mono font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        placeholder="••••••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd(!showPwd)}
                        className="absolute right-3 top-3 text-[var(--ink-soft)] hover:text-[var(--ink-soft)]"
                      >
                        {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        New Password
                      </label>
                      <input
                        type={showPwd ? 'text' : 'password'}
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] p-2.5 text-xs font-mono font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        placeholder="••••••••••••"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type={showPwd ? 'text' : 'password'}
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] p-2.5 text-xs font-mono font-semibold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        placeholder="••••••••••••"
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button type="submit" variant="primary" size="md" isLoading={isUpdatingPwd}>
                      Update Password
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-[var(--ink)] flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-[var(--brand)]" /> Active Authenticated Sessions
                </CardTitle>
                <CardDescription className="text-xs text-[var(--ink-soft)]">
                  Devices currently signed into your GovServe profile.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-xs">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
                      PC
                    </div>
                    <div>
                      <p className="font-bold text-[var(--ink)] ">Windows Chrome • Current Session</p>
                      <p className="text-[0.72rem] text-[var(--ink-soft)] font-mono">112.198.102.45 • Quezon City, PH</p>
                    </div>
                  </div>
                  <Badge variant="success" size="sm">Active Now</Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-[var(--ink)] flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[var(--ok)]" /> Two-Factor Authentication (2FA)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)]">
                  <div>
                    <p className="text-xs font-bold text-[var(--ink)] ">Email OTP Verification</p>
                    <p className="text-[0.72rem] text-[var(--ink-soft)]">Receive OTP code on login</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactor(!twoFactor);
                      toast.info(`Two-Factor Email OTP ${!twoFactor ? 'enabled' : 'disabled'}`);
                    }}
                    className={`h-6 w-11 rounded-full p-1 transition-colors cursor-pointer ${
 twoFactor ? 'bg-[var(--brand)]' : 'bg-slate-300 '
                    }`}
                  >
                    <div className={`h-4 w-4 rounded-full bg-[var(--surface)] transition-transform ${twoFactor ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <Card className="bg-[var(--surface)] border-[var(--line)] animate-in fade-in duration-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
              <Bell className="h-5 w-5 text-[var(--warn)]" /> Notification & Dispatch Preferences
            </CardTitle>
            <CardDescription className="text-[var(--ink-soft)] ">
              Choose how and when you receive automated scholarship updates from Quezon City Youth Development Office.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] ">
              <div>
                <h4 className="text-xs font-bold text-[var(--ink)] ">Email Notifications</h4>
                <p className="text-[11px] text-[var(--ink-soft)]">Receive application stage changes, disbursement notices, and document approvals via email.</p>
              </div>
              <button
                type="button"
                onClick={() => setEmailNotifs(!emailNotifs)}
                className={`h-6 w-11 rounded-full p-1 transition-colors cursor-pointer ${
 emailNotifs ? 'bg-[var(--brand)]' : 'bg-slate-300 '
                }`}
              >
                <div className={`h-4 w-4 rounded-full bg-[var(--surface)] transition-transform ${emailNotifs ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] ">
              <div>
                <h4 className="text-xs font-bold text-[var(--ink)] ">SMS Mobile Alerts</h4>
                <p className="text-[11px] text-[var(--ink-soft)]">Receive urgent SMS alerts for payout schedules and appointment verifications.</p>
              </div>
              <button
                type="button"
                onClick={() => setSmsNotifs(!smsNotifs)}
                className={`h-6 w-11 rounded-full p-1 transition-colors cursor-pointer ${
 smsNotifs ? 'bg-[var(--brand)]' : 'bg-slate-300 '
                }`}
              >
                <div className={`h-4 w-4 rounded-full bg-[var(--surface)] transition-transform ${smsNotifs ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="pt-2 flex justify-end">
              <Button variant="primary" size="md" onClick={() => toast.success('Notification preferences saved!')}>
                Save Preferences
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProfileManagementPage;
