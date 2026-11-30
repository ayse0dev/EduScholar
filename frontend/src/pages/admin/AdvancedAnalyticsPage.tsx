import React from 'react';
import { BarChart3, Download, PieChart, TrendingUp, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ScholarshipRecommender } from '../../components/ai/ScholarshipRecommender';
import { formatCurrency } from '../../utils/cn';

export const AdvancedAnalyticsPage: React.FC = () => {

  const handleExportPDF = () => {
    toast.success('Generated Executive Financial & Demographics PDF Analytics Report');
  };

  const handleExportExcel = () => {
    toast.success('Exported Analytics Master Data (Excel .xlsx workbook)');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Advanced System Analytics & AI Insights</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Executive financial metrics, demographic breakdowns, and AI scholarship recommendation calculator.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportExcel} leftIcon={<Download className="h-4 w-4" />}>
            Export Excel
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportPDF} leftIcon={<Download className="h-4 w-4" />} className="font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20">
            Export PDF Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Total Applications Submitted</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">1,428 Apps</p>
              <p className="text-[11px] text-[var(--ok)] font-semibold mt-1">↑ +14% vs last quarter</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]">
              <TrendingUp className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Average Approval Rate</p>
              <p className="font-heading font-bold text-2xl text-[var(--ok)] mt-0.5">78.4%</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">1,120 Approved Grants</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--ok)_30%,transparent)]">
              <BarChart3 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Total Disbursed Payouts</p>
              <p className="font-heading font-bold text-2xl text-[var(--brand)] mt-0.5">{formatCurrency(42000000)}</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">84% of Allocated Budget</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]">
              <DollarSign className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">Demographic Retention Rate</p>
              <p className="font-heading font-bold text-2xl text-[var(--brand)] mt-0.5">94.2%</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Active Scholars</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]">
              <PieChart className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Program Approval & Utilization Breakdown
            </CardTitle>
            <CardDescription>Grant metrics per scholarship program</CardDescription>
          </CardHeader>

          <CardContent className="pt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase group-label border-b border-border">
                  <tr>
                    <th className="p-3">Program Name</th>
                    <th className="p-3 text-center">Applied</th>
                    <th className="p-3 text-center">Approved</th>
                    <th className="p-3 text-right">Disbursed ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)] font-sans">
                  {[
                    { name: 'DOST-SEI STEM National Grant', applied: 450, approved: 380, disbursed: 15200000 },
                    { name: 'CHED UniFAST TES Assistance', applied: 520, approved: 420, disbursed: 12600000 },
                    { name: 'QC Local Youth Development Bursary', applied: 310, approved: 260, disbursed: 5200000 },
                    { name: 'GrabScholar Higher Education Award', applied: 148, approved: 60, disbursed: 1500000 },
                  ].map((p, idx) => (
                    <tr key={idx} className="hover:bg-[var(--surface-2)]">
                      <td className="p-3 font-bold text-[var(--ink)]">{p.name}</td>
                      <td className="p-3 text-center text-[var(--ink-soft)]">{p.applied}</td>
                      <td className="p-3 text-center font-bold text-[var(--ok)]">{p.approved}</td>
                      <td className="p-3 text-right font-bold text-[var(--ink)]">{formatCurrency(p.disbursed)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PieChart className="h-5 w-5 text-[var(--brand)]" />
              Scholar Department & Year Breakdown
            </CardTitle>
            <CardDescription>Academic department demographic representation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0 text-xs">
            <div className="space-y-2">
              {[
                { dept: 'Computer Science & IT', pct: 42, count: 520, color: 'bg-primary' },
                { dept: 'Engineering & Architecture', pct: 28, count: 350, color: 'bg-[var(--brand)]' },
                { dept: 'Business & Finance', pct: 18, count: 220, color: 'bg-[var(--ok)]' },
                { dept: 'Education & Humanities', pct: 12, count: 150, color: 'bg-[var(--brand)]' },
              ].map((d, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-[var(--ink)]">{d.dept}</span>
                    <span className="text-[var(--ink-soft)]">{d.count} Scholars ({d.pct}%)</span>
                  </div>
                  <div className="w-full bg-[var(--surface-3)] h-2.5 rounded-full overflow-hidden border border-[var(--line)]">
                    <div className={`${d.color} h-full rounded-full`} style={{ width: `${d.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <ScholarshipRecommender />
      </div>
    </div>
  );
};
