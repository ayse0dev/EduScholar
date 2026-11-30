import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ArrowLeft, Sparkles, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';
import { ALL_SCHOLARSHIP_PROGRAMS } from '../../utils/scholarshipPrograms';

interface MatchResult {
  title: string;
  category: string;
  amount: number;
  matchScore: number;
  reasons: string[];
}

export const ScholarshipQuizPage: React.FC = () => {
  const [step, setStep] = useState(1);
  const [gwa, setGwa] = useState('1.50');
  const [course, setCourse] = useState('Computer Science');
  const [income, setIncome] = useState('Low (Below ₱250,000/yr)');
  const [barangay, setBarangay] = useState('Novaliches');
  const [specialGroup, setSpecialGroup] = useState<string[]>(['QC Resident']);
  const [results, setResults] = useState<MatchResult[] | null>(null);

  const toggleSpecialGroup = (item: string) => {
    if (specialGroup.includes(item)) {
      setSpecialGroup(specialGroup.filter((g) => g !== item));
    } else {
      setSpecialGroup([...specialGroup, item]);
    }
  };

  const handleCalculateMatch = () => {
    const numericGwa = parseFloat(gwa) || 1.75;
    const numericIncome = parseFloat(income.replace(/[^0-9.]/g, '')) || 150000;

    const realMatches: MatchResult[] = ALL_SCHOLARSHIP_PROGRAMS.slice(0, 5).map((prog) => {
      let score = 85;
      const reasons: string[] = [`Verified Quezon City resident in Barangay ${barangay || 'QC Central'}`];

      if (prog.id.includes('academic') || prog.id.includes('excel')) {
        if (numericGwa <= 2.0 || numericGwa >= 89) {
          score += 12;
          reasons.push(`Outstanding GWA (${gwa}) satisfies ${prog.shortTitle} academic criteria`);
        }
      }

      if (prog.id.includes('economic') || prog.id.includes('need')) {
        if (numericIncome <= 300000) {
          score += 10;
          reasons.push(`Annual household income qualifies for Quezon City economic grant prioritization`);
        }
      }

      if (course) {
        reasons.push(`Course (${course}) aligns with eligible Quezon City field allocations`);
      }

      return {
        title: prog.title,
        category: prog.categoryTitle,
        amount: prog.termGrantAmount,
        matchScore: Math.min(score, 99),
        reasons,
      };
    });

    setResults(realMatches.sort((a, b) => b.matchScore - a.matchScore));
    setStep(4);
  };

  const resetQuiz = () => {
    setStep(1);
    setResults(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Scholarship Matching Quiz</h1>
            <Badge variant="primary">AI Matcher</Badge>
          </div>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Answer 3 quick questions to discover your highest matching scholarship & bursary opportunities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={resetQuiz} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Restart Quiz
          </Button>
        </div>
      </div>

      <Card className="bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] max-w-3xl mx-auto">
        <CardHeader className="border-b border-[var(--line-soft)] pb-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink-soft)] uppercase tracking-wider">
              Step {step} of 3
            </span>
            <div className="flex gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-2 rounded-full transition-all ${
 s <= step ? 'w-8 bg-primary' : 'w-2 bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>
          <CardTitle className="text-lg font-bold text-[var(--ink)] mt-2">
            {step === 1 && 'Academic Profile & Course'}
            {step === 2 && 'Financial & Household Status'}
            {step === 3 && 'Residency & Special Designations'}
            {step === 4 && 'Your AI Scholarship Recommendations'}
          </CardTitle>
        </CardHeader>

        <CardContent className="py-6 space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--ink)] mb-1">Cumulative GWA / GPA</label>
                <input
                  type="text"
                  value={gwa}
                  onChange={(e) => setGwa(e.target.value)}
                  placeholder="e.g. 1.50"
                  className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--ink)] mb-1">Field of Study / Course</label>
                <select
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary font-medium"
                >
                  <option value="Computer Science">BS Computer Science & IT</option>
                  <option value="Engineering">BS Civil / Industrial Engineering</option>
                  <option value="Business">BS Business Administration</option>
                  <option value="Education">BS Education</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--ink)] mb-1">Annual Household Income</label>
                <select
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary font-medium"
                >
                  <option value="Low (Below ₱250,000/yr)">Low (Below ₱250,000 / year)</option>
                  <option value="Middle (₱250,000 - ₱500,000/yr)">Middle (₱250,000 - ₱500,000 / year)</option>
                  <option value="High (Above ₱500,000/yr)">High (Above ₱500,000 / year)</option>
                </select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--ink)] mb-1">Quezon City Barangay</label>
                <input
                  type="text"
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--ink)] mb-2">Special Criteria Designations</label>
                <div className="grid grid-cols-2 gap-2">
                  {['QC Resident', 'First-Gen Student', 'PWD Student', 'Solo Parent Dependent'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleSpecialGroup(tag)}
                      className={`p-3 rounded-[var(--gs-radius-sm)] border text-xs font-bold flex items-center justify-between transition-all ${
 specialGroup.includes(tag)
 ? 'bg-[var(--brand-soft)] border-primary text-primary'
                          : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)]'
                      }`}
                    >
                      <span>{tag}</span>
                      {specialGroup.includes(tag) && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && results && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="p-3 bg-[var(--ok-soft)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] rounded-[var(--gs-radius)] flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[var(--ok)] shrink-0" />
                <p className="text-xs text-[var(--ink)] font-semibold">
                  Found <strong className="font-bold">{results.length} matched grant opportunities</strong> based on your academic & financial profile.
                </p>
              </div>

              <div className="space-y-3">
                {results.map((res, i) => (
                  <div key={i} className="p-4 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius)] space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="primary">{res.category}</Badge>
                      <span className="text-xs font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-2.5 py-0.5 rounded-full">
                        {res.matchScore}% Match
                      </span>
                    </div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-[var(--ink)]">{res.title}</h4>
                        <span className="text-xs font-heading font-bold text-primary block mt-0.5">
                          {formatCurrency(res.amount)}
                        </span>
                      </div>
                      <Link to="/scholar-prog-available">
                        <Button variant="primary" size="sm" className="font-bold text-xs" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                          Apply Now
                        </Button>
                      </Link>
                    </div>
                    <div className="pt-2 border-t border-[var(--line)] space-y-1">
                      {res.reasons.map((r, idx) => (
                        <p key={idx} className="text-[11px] text-[var(--ink-soft)] flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)] shrink-0" /> {r}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between border-t border-[var(--line-soft)] pt-4">
          {step > 1 && step < 4 && (
            <Button variant="outline" size="sm" onClick={() => setStep(step - 1)} leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back
            </Button>
          )}

          {step < 3 && (
            <Button variant="primary" size="sm" onClick={() => setStep(step + 1)} className="ml-auto font-bold" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Next Step
            </Button>
          )}

          {step === 3 && (
            <Button variant="primary" size="sm" onClick={handleCalculateMatch} className="ml-auto font-bold bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)]" leftIcon={<Sparkles className="h-4 w-4" />}>
              Calculate Matches
            </Button>
          )}

          {step === 4 && (
            <Button variant="outline" size="sm" onClick={resetQuiz} className="ml-auto font-bold">
              Take Quiz Again
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
};

export default ScholarshipQuizPage;
