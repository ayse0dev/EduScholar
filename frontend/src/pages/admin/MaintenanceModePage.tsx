import React, { useState } from 'react';
import { Wrench, ShieldAlert, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export const MaintenanceModePage: React.FC = () => {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [announcement, setAnnouncement] = useState(
    'Scheduled Portal Maintenance: Campus Aid Hub will be undergoing financial year-end rollover maintenance on August 25 from 12:00 AM to 04:00 AM.'
  );

  const handleToggleMaintenance = () => {
    const nextState = !maintenanceMode;
    setMaintenanceMode(nextState);
    if (nextState) {
      toast.warning('MAINTENANCE MODE ACTIVATED! Unauthenticated and student logins are currently locked.');
    } else {
      toast.success('Maintenance mode deactivated. Portal is now fully operational!');
    }
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Scheduled maintenance announcement broadcast saved!');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Maintenance Mode & Portal Rollover Lock</h1>
            <Badge variant={maintenanceMode ? 'destructive' : 'success'}>
              {maintenanceMode ? 'Portal Locked' : 'System Live'}
            </Badge>
          </div>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Lock application access during fiscal year-end financial rollovers and schedule maintenance announcements.
          </p>
        </div>

        <Button
          variant={maintenanceMode ? 'destructive' : 'primary'}
          size="md"
          onClick={handleToggleMaintenance}
          leftIcon={<Wrench className="h-4 w-4" />}
          className="font-bold shadow-[var(--shadow-sm)] shrink-0"
        >
          {maintenanceMode ? 'Deactivate Maintenance Mode' : 'Activate Maintenance Lock'}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[var(--warn)]" />
            Scheduled Maintenance Public Banner Broadcast
          </CardTitle>
          <CardDescription>Broadcast banner displayed to all students and applicants on the portal header</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSaveBanner} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-[var(--ink)] mb-1">Public Maintenance Announcement Text</label>
              <textarea
                rows={4}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                className="w-full p-3 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius)] text-xs focus:outline-none focus:border-primary resize-none shadow-xs"
              />
            </div>

            <Button type="submit" variant="primary" size="md" leftIcon={<Save className="h-4 w-4" />} className="font-bold">
              Save & Broadcast Announcement
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
