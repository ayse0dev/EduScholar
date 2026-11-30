import React from 'react';
import { Users, Star, UserCheck, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { DashboardHeroBanner } from '../../components/dashboard/DashboardHeroBanner';

export const SupervisorDashboardPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <DashboardHeroBanner role="supervisor" userName={user?.name} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Assigned Scholars</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">14 Students</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Across 2 Departments</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]">
              <Users className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Pending Verifications</p>
              <p className="font-heading font-bold text-2xl text-[var(--warn)] mt-0.5">6 Records</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Requires Validation</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)]">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Pending Evaluations</p>
              <p className="font-heading font-bold text-2xl text-[var(--brand)] mt-0.5">3 Reviews</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Mid-Semester Rubric</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]">
              <Star className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Verified Enrolled</p>
              <p className="font-heading font-bold text-2xl text-[var(--ok)] mt-0.5">11 Active</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">All Credentials Clean</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--ok)_30%,transparent)]">
              <UserCheck className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[var(--ok)]" />
              Enrollment Status
            </CardTitle>
            <CardDescription>Real-time verification audit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            <div className="p-3 bg-[var(--ok-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] flex justify-between items-center text-xs">
              <span className="font-bold text-[var(--ink)]">Verified Enrolled</span>
              <span className="font-bold text-[var(--ok)] bg-[var(--surface)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--ok)_30%,transparent)]">11 Scholars</span>
            </div>

            <div className="p-3 bg-[var(--warn-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] flex justify-between items-center text-xs">
              <span className="font-bold text-[var(--ink)]">Pending Review</span>
              <span className="font-bold text-[var(--warn)] bg-[var(--surface)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--warn)_30%,transparent)]">2 Scholars</span>
            </div>

            <div className="p-3 bg-[var(--danger-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] flex justify-between items-center text-xs">
              <span className="font-bold text-[var(--ink)]">Action Required</span>
              <span className="font-bold text-[var(--danger)] bg-[var(--surface)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--danger)_30%,transparent)]">1 Scholar</span>
            </div>

            <Link to="/supervisor/assigned-students" className="block pt-2">
              <Button variant="outline" size="sm" className="w-full font-bold">
                View Full Student Roster
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Recent Validation Activity Feed
              </CardTitle>
              <CardDescription>Live notifications for credential verifications and evaluation requests</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="space-y-3">
              {[].map((act: any, i: number) => (
                <div key={i} className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex items-start justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-[var(--ink)] ">{act.text}</p>
                      <span className="text-[11px] text-[var(--ink-soft)] font-medium">{act.time}</span>
                    </div>
                  </div>
                  <Badge variant={act.status === 'Completed' || act.status === 'Verified' ? 'success' : 'warning'} size="sm">
                    {act.status}
                  </Badge>
                </div>
              ))}
              <div className="p-8 text-center text-[var(--ink-soft)] text-sm">
                No recent activity logged for verification or evaluation requests.
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
