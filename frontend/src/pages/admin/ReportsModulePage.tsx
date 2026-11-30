import React from 'react';
import { PieChart, Download, FileSpreadsheet, BarChart3, TrendingUp, DollarSign, Users, Award } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { formatCurrency } from '../../utils/cn';

export const ReportsModulePage: React.FC = () => {
  const handleExportPDF = () => {
    toast.info('Generating PDF Financial & Scholar Analytics Report...');
    setTimeout(() => toast.success('Downloaded EduScholar_Analytics_Report_2026.pdf'), 1000);
  };

  const handleExportExcel = () => {
    toast.info('Exporting Excel Workbook dataset...');
    setTimeout(() => toast.success('Downloaded EduScholar_Metrics_2026.xlsx'), 1000);
  };

  const handleExportCSV = () => {
    toast.info('Exporting raw CSV data...');
    setTimeout(() => toast.success('Downloaded EduScholar_Demographics_2026.csv'), 1000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Reports & Financial Analytics Hub</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Generate executive summaries, export scholar demographics, monitor program metrics, and download audit sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV} leftIcon={<FileSpreadsheet className="h-4 w-4" />}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportExcel} leftIcon={<FileSpreadsheet className="h-4 w-4" />}>
            Export Excel
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportPDF} leftIcon={<Download className="h-4 w-4" />} className="font-bold">
            Export PDF Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] ">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Total Budget Allocated</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">{formatCurrency(500000)}</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Fiscal Year 2026</p>
            </div>
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] ">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Disbursed Funds</p>
              <p className="font-heading font-bold text-2xl text-[var(--ok)] mt-0.5">{formatCurrency(420000)}</p>
              <p className="text-[11px] text-[var(--ok)] font-bold mt-1">84% Utilized</p>
            </div>
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] ">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Total Beneficiaries</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">1,248 Scholars</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Scholarships & Grants</p>
            </div>
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] ">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Approval Conversion</p>
              <p className="font-heading font-bold text-2xl text-[var(--brand)] mt-0.5">94.2%</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">High Scholar Retention</p>
            </div>
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-[var(--surface)] border-[var(--line)] ">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[var(--ink)] ">
              <PieChart className="h-5 w-5 text-primary" />
              Financial Aid Disbursement by Program
            </CardTitle>
            <CardDescription className="text-[var(--ink-soft)] ">Fund distribution across active financial grants</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {[
              { program: 'QC Tech Giants STEM Scholarship', amount: 180000, percent: 43 },
              { program: 'Dean’s Excellence Merit Scholarship', amount: 140000, percent: 33 },
              { program: 'QC Tertiary Continuing Education Grant', amount: 60000, percent: 14 },
              { program: 'First-Gen Hardship Emergency Grant', amount: 40000, percent: 10 },
            ].map((p, i) => (
              <div key={i} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold text-[var(--ink)] ">
                  <span>{p.program}</span>
                  <span className="font-bold text-[var(--ink)] ">{formatCurrency(p.amount)} ({p.percent}%)</span>
                </div>
                <div className="w-full bg-[var(--surface-3)] h-2.5 rounded-full overflow-hidden border border-[var(--line)] ">
                  <div className="bg-primary h-full rounded-full" style={{ width: `${p.percent}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface)] border-[var(--line)] ">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[var(--ink)] ">
              <BarChart3 className="h-5 w-5 text-[var(--ok)] " />
              Scholar Demographic Breakdown
            </CardTitle>
            <CardDescription className="text-[var(--ink-soft)] ">Beneficiary distribution by department</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {[
              { dept: 'Computer Science & Information Tech', count: 480, percent: 38 },
              { dept: 'Business & Financial Management', count: 320, percent: 26 },
              { dept: 'Engineering & Architecture', count: 260, percent: 21 },
              { dept: 'Arts, Humanities & Education', count: 188, percent: 15 },
            ].map((d, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold text-[var(--ink)] ">
                  <span>{d.dept}</span>
                  <span className="font-bold text-[var(--ok)] ">{d.count} Scholars ({d.percent}%)</span>
                </div>
                <div className="w-full bg-[var(--surface-3)] h-2.5 rounded-full overflow-hidden border border-[var(--line)] ">
                  <div className="bg-[var(--ok)] h-full rounded-full" style={{ width: `${d.percent}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
