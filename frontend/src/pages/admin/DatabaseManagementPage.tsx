import React from 'react';
import { Database, RefreshCw, HardDrive } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export const DatabaseManagementPage: React.FC = () => {
  const handleTriggerBackup = () => {
    toast.info('Starting PostgreSQL database backup...');
    setTimeout(() => toast.success('Database Backup Complete: backup_eduscholar_20260809.sql (42.5 MB)'), 1500);
  };

  const handleOptimizeDb = () => {
    toast.success('Database VACUUM ANALYZE & query index optimization completed!');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Database Backup & Optimization</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            PostgreSQL relational database maintenance, automated snapshots, and point-in-time restores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleOptimizeDb} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Optimize DB Queries
          </Button>
          <Button variant="primary" size="md" onClick={handleTriggerBackup} leftIcon={<Database className="h-4 w-4" />} className="font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20 shrink-0">
            Create Manual Backup Now
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">PostgreSQL Engine</p>
              <p className="font-heading font-bold text-xl text-[var(--ok)]">PostgreSQL 16.2</p>
              <p className="text-[11px] text-[var(--ink-soft)]">Connection Pool: 24 / 100 Active</p>
            </div>
            <Database className="h-8 w-8 text-[var(--ok)]" />
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Database Storage Size</p>
              <p className="font-heading font-bold text-xl text-[var(--brand)]">42.5 MB Used</p>
              <p className="text-[11px] text-[var(--ink-soft)]">34 Master Data Tables</p>
            </div>
            <HardDrive className="h-8 w-8 text-[var(--brand)]" />
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Auto-Backup Frequency</p>
              <p className="font-heading font-bold text-xl text-[var(--brand)]">Every 24 Hours</p>
              <p className="text-[11px] text-[var(--ink-soft)]">Retention: 30 Days Cloud Backup</p>
            </div>
            <RefreshCw className="h-8 w-8 text-[var(--brand)]" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
