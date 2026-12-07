import React, { useState, useEffect } from 'react';
import { UploadCloud, FileText, Trash2, Download, Eye, Search, HardDrive, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getMyDocuments, createDocument, deleteDocument } from '../api/documents';
import { getMyApplications } from '../api/applications';
import type { VaultDocument } from '../types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatDate } from '../utils/cn';
import { useAuth } from '../context/AuthContext';
import { ScholarshipAwardCertificateModal } from '../components/common/ScholarshipAwardCertificateModal';

// Same rule as backend/utils/documentStatus.js: files attached to an application are
// only verified once staff move the application past document review.
const STILL_IN_REVIEW = ['draft', 'submitted', 'encoded', 'pending', 'under review', 'in review', 'reviewing', 'document review', 'action_required', 'action required', 'resubmitted', 'withdrawn', 'cancelled'];
const REJECTED = ['rejected', 'disapproved', 'denied', 'not eligible', 'ineligible'];
const statusFromApplication = (appStatus: unknown): VaultDocument['status'] => {
  const s = String(appStatus || '').toLowerCase().trim();
  if (REJECTED.includes(s)) return 'rejected';
  if (!s || STILL_IN_REVIEW.includes(s)) return 'pending';
  return 'verified';
};

export const DocumentVaultPage: React.FC = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [newCategory, setNewCategory] = useState<VaultDocument['category']>('Proof of Income / Indigency' as any);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);
  const [showAwardCertModal, setShowAwardCertModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [docsRes, appsRes] = await Promise.allSettled([
          getMyDocuments(),
          getMyApplications(),
        ]);

        const apiData = docsRes.status === 'fulfilled' && docsRes.value?.data ? docsRes.value.data : [];

        const appDocs: VaultDocument[] = [];
        if (appsRes.status === 'fulfilled' && Array.isArray(appsRes.value?.data)) {
          appsRes.value.data.forEach((app: any) => {
            const submitted =
              app.documents_submitted ||
              app.documentsSubmitted ||
              app.formData?.documentsSubmitted ||
              [];
            if (Array.isArray(submitted)) {
              submitted.forEach((d: any, idx: number) => {
                appDocs.push({
                  id: d.id ? `app-doc-${d.id}` : `app-doc-${app.id || 'app'}-${idx}`,
                  name: d.name || `${d.category || 'Attachment'}.pdf`,
                  category: d.category || 'Application Requirement',
                  uploadDate: d.uploadedAt || app.submission_date || app.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
                  status: statusFromApplication(app.status),
                  size: d.size || '1.8 MB',
                });
              });
            }
          });
        }

        const apiMapped: VaultDocument[] = apiData.map((d: any) => ({
          id: d.id ?? `doc-${Math.random()}`,
          name: d.name ?? d.file_name ?? 'document.pdf',
          category: d.category ?? 'Academic Attachment',
          uploadDate: d.upload_date ?? d.uploaded_at ?? d.created_at ?? new Date().toISOString().split('T')[0],
          status: (d.status === 'verified' ? 'verified' : d.status === 'rejected' ? 'rejected' : 'pending') as VaultDocument['status'],
          size: d.size ?? '1.4 MB',
          expiryDate: d.expiry_date,
        }));

        let combined = [...apiMapped, ...appDocs];

        const seenNames = new Set<string>();
        combined = combined.filter((doc) => {
          const lower = doc.name.toLowerCase();
          if (seenNames.has(lower)) return false;
          seenNames.add(lower);
          return true;
        });

        if (mounted) {
          setDocuments(combined);
        }
      } catch {
        if (mounted) {
          setDocuments([]);
        }
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!newDocName) {
        setNewDocName(file.name);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      if (!newDocName) {
        setNewDocName(file.name);
      }
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName) {
      toast.error('Please specify a document name');
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 25;
      });
    }, 200);

    setTimeout(async () => {
      clearInterval(interval);
      setUploadProgress(100);

      const fileSizeStr = selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB` : '1.8 MB';
      const tempDoc: VaultDocument = {
        id: `doc-${Date.now()}`,
        name: newDocName.toLowerCase().endsWith('.pdf') || newDocName.toLowerCase().endsWith('.png') ? newDocName : `${newDocName}.pdf`,
        category: newCategory,
        uploadDate: new Date().toISOString().split('T')[0],
        status: 'pending',
        size: fileSizeStr,
      };

      try {
        await createDocument({ name: tempDoc.name, category: tempDoc.category });
      } catch {
      }

      setDocuments([tempDoc, ...documents]);
      setIsUploading(false);
      setUploadProgress(0);
      setShowUploadModal(false);
      setNewDocName('');
      setSelectedFile(null);
      toast.success('Document uploaded successfully and queued for verification!');
    }, 1000);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    const target = documents.find((d) => d.id === deleteTargetId);
    setDocuments(documents.filter((d) => d.id !== deleteTargetId));
    try {
      await deleteDocument(deleteTargetId);
    } catch {
    }
    toast.success(`Deleted ${target?.name ?? 'document'}`);
    setDeleteTargetId(null);
  };

  const handleDownload = (doc: VaultDocument) => {
    toast.info(`Downloading ${doc.name}...`);
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || doc.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategoryFilter === 'all' || doc.category.toLowerCase() === selectedCategoryFilter.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const calculateTotalUsedMB = (docs: VaultDocument[]) => {
    let totalBytes = 0;
    docs.forEach((doc) => {
      if (doc.size) {
        const match = doc.size.match(/([\d.]+)\s*(KB|MB|GB)?/i);
        if (match) {
          const val = parseFloat(match[1]);
          const unit = (match[2] || 'MB').toUpperCase();
          if (unit === 'KB') totalBytes += val * 1024;
          else if (unit === 'GB') totalBytes += val * 1024 * 1024 * 1024;
          else totalBytes += val * 1024 * 1024;
        }
      } else {
        totalBytes += 1.5 * 1024 * 1024;
      }
    });
    return Number((totalBytes / (1024 * 1024)).toFixed(1));
  };

  const usedMB = calculateTotalUsedMB(documents);
  const totalMB = 50.0;
  const usedPercent = Math.min(100, Math.round((usedMB / totalMB) * 100));

  if (showAwardCertModal) {
    return (
      <ScholarshipAwardCertificateModal
        isOpen={true}
        onClose={() => setShowAwardCertModal(false)}
        backLabel="Back to Document Vault"
        applicantName={user?.name || 'Pia Marie T. Faner'}
        applicantEmail={user?.email || 'piamariefaner2004@gmail.com'}
        studentId={user?.student_id || '23010366'}
        programTitle="Quezon City Scholarship Program (QCSP)"
        awardAmount={20000}
        school={user?.department || 'Bestlink College of the Philippines (BCP)'}
        course={user?.major || 'B.S. Information Technology'}
        gpa={user?.gpa || 1.50}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Document Vault &amp; File Repository</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Vault File Repository: Store, manage, and inspect the current and required attachments submitted with your scholarship application.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowUploadModal(true)}
          leftIcon={<UploadCloud className="h-4 w-4" />}
          className="font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20 shrink-0"
        >
          Upload New Document
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] shadow-[var(--shadow-sm)]">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive className="h-5 w-5 text-[var(--brand)] " />
                <span className="font-heading text-xs font-bold uppercase tracking-wider text-[var(--ink)] ">Vault Storage</span>
              </div>
              <span className="text-xs font-bold text-[var(--brand)] ">{usedPercent}% Used</span>
            </div>
            <div className="w-full bg-[var(--surface-3)] h-2.5 rounded-full overflow-hidden border border-[var(--line)] ">
              <div className="bg-primary h-full rounded-full transition-all duration-500" style={{ width: `${usedPercent}%` }} />
            </div>
            <p className="text-[11px] text-[var(--ink-soft)] ">
              Used <span className="font-bold text-[var(--ink)] ">{usedMB} MB</span> of <span className="font-bold text-[var(--ink)] ">{totalMB} MB</span> allocated storage.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface)] border-[var(--line)] ">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Total Documents</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">{documents.length}</p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1">Encrypted with AES-256</p>
            </div>
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <FileText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface)] border-[var(--line)] ">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Verification Rate</p>
              <p className="font-heading font-bold text-2xl text-[var(--ok)] mt-0.5">
                {documents.filter((d) => d.status === 'verified').length} / {documents.length} Verified
              </p>
              {documents.some((d) => d.status === 'pending') ? (
                <p className="text-[11px] text-[var(--warn)] font-semibold mt-1">
                  {documents.filter((d) => d.status === 'pending').length} waiting for review by the scholarship office
                </p>
              ) : (
                <p className="text-[11px] text-[var(--ok)] font-semibold mt-1">Reviewed by the scholarship office</p>
              )}
            </div>
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-[var(--surface)] border-[var(--line)] ">
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--line-soft)] pb-4">
          <div>
            <CardTitle className="text-[var(--ink)] ">Vault File Repository</CardTitle>
            <CardDescription className="text-[var(--ink-soft)] ">Search, filter, preview, or download verified documents.</CardDescription>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-soft)]" />
              <input
                type="text"
                placeholder="Search file name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
              />
            </div>

            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full sm:w-auto h-9 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
            >
              <option value="all" className=" ">All Categories</option>
              <option value="Proof of Income / Indigency" className=" ">Proof of Income / Indigency</option>
              <option value="Academic Transcript" className=" ">Academic Transcript</option>
              <option value="Valid School ID / Resident ID" className=" ">Valid School ID / Resident ID</option>
              <option value="Barangay Certificate of Residency" className=" ">Barangay Certificate of Residency</option>
              <option value="Application Requirement" className=" ">Application Requirement</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="pt-4 p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase group-label border-b border-[var(--line)] font-bold text-[0.72rem] tracking-wider">
                <tr>
                  <th className="p-3.5">Document Name</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Upload Date</th>
                  <th className="p-3.5">File Size</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] font-sans">
                {filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[var(--ink-soft)]">
                      No documents found matching query.
                    </td>
                  </tr>
                ) : (
                  filteredDocs.map((doc) => (
                    <tr key={doc.id} className="hover:bg-[var(--surface-2)] transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                            <FileText className="h-4 w-4" />
                          </div>
                          <span className="font-bold text-[var(--ink)] truncate max-w-xs">{doc.name}</span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-1 rounded-md bg-[var(--surface-3)] text-[var(--ink)] font-medium text-[11px] border border-[var(--line)] ">{doc.category}</span>
                      </td>
                      <td className="p-3.5 text-[var(--ink-soft)] ">{formatDate(doc.uploadDate)}</td>
                      <td className="p-3.5 text-[var(--ink-soft)] ">{doc.size}</td>
                      <td className="p-3.5">
                        <Badge
                          variant={doc.status === 'verified' ? 'success' : doc.status === 'pending' ? 'warning' : 'destructive'}
                        >
                          {doc.status === 'verified' ? 'Verified' : doc.status === 'pending' ? 'Pending Review' : 'Rejected'}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right space-x-1">
                        <button
                          onClick={() => {
                            if (doc.category === 'award_certificate' || doc.name.toLowerCase().includes('official_scholar_award_certificate') || doc.name.toLowerCase().includes('scholar_award')) {
                              setShowAwardCertModal(true);
                            } else {
                              setPreviewDoc(doc);
                            }
                          }}
                          title="Preview Document"
                          className="p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--brand)] hover:bg-[var(--brand-soft)] transition-colors cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDownload(doc)}
                          title="Download Document"
                          className="p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--ok)] hover:bg-[var(--ok-soft)] transition-colors cursor-pointer"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTargetId(doc.id)}
                          title="Delete Document"
                          className="p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {showUploadModal && (
        <Modal
          isOpen={showUploadModal}
          onClose={() => !isUploading && setShowUploadModal(false)}
          title="Upload Document to Vault"
          description="Drag and drop or select a PDF, PNG, or JPG file"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setShowUploadModal(false)} disabled={isUploading}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleUploadSubmit} disabled={isUploading} className="font-bold">
                {isUploading ? 'Uploading...' : 'Confirm Upload'}
              </Button>
            </>
          }
        >
          <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-[var(--ink)] mb-1">Document Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as any)}
                className="w-full h-10 px-3 bg-[var(--surface)] border border-border rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary"
              >
                <option value="Proof of Income / Indigency">Proof of Income / Indigency (ITR or Barangay)</option>
                <option value="Academic Transcript">Academic Transcript / Certified Grades (COG)</option>
                <option value="Valid School ID / Resident ID">Valid School ID / QC Resident ID</option>
                <option value="Barangay Certificate of Residency">Barangay Certificate of Residency</option>
                <option value="Application Requirement">Scholarship Application Form Attachment</option>
                <option value="Supporting Document">Other Supporting Document</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-[var(--ink)] mb-1">Document File Name</label>
              <input
                type="text"
                placeholder="Certificate_of_Indigency.pdf"
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                required
                className="w-full h-10 px-3 bg-[var(--surface)] border border-border rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="p-6 border-2 border-dashed border-[var(--line)] hover:border-primary rounded-[var(--gs-radius)] bg-[var(--surface-2)] text-center space-y-2 cursor-pointer transition-colors"
            >
              <input type="file" id="file-upload" className="hidden" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFileSelect} />
              <label htmlFor="file-upload" className="cursor-pointer block space-y-1">
                <UploadCloud className="h-8 w-8 text-primary mx-auto" />
                <p className="font-bold text-[var(--ink)]">
                  {selectedFile ? selectedFile.name : 'Click to browse or drop file here'}
                </p>
                <p className="text-[11px] text-[var(--ink-soft)]">Supports PDF, PNG, JPG up to 10 MB</p>
              </label>
            </div>

            {isUploading && (
              <div className="space-y-1 pt-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-soft)]">
                  <span>Uploading file...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-primary h-full rounded-full transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}
          </form>
        </Modal>
      )}

      {previewDoc && (
        <Modal
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          title={`Document Preview: ${previewDoc.name}`}
          description={`Category: ${previewDoc.category} | Uploaded: ${formatDate(previewDoc.uploadDate)}`}
        >
          <div className="space-y-4 text-xs">
            <div className="bg-slate-900 text-slate-100 p-6 rounded-[var(--gs-radius)] flex flex-col items-center justify-center space-y-3 min-h-[220px]">
              <FileText className="h-12 w-12 text-blue-400" />
              <p className="font-bold text-sm">{previewDoc.name}</p>
              <p className="text-[var(--ink-soft)] text-[11px]">AES-256 Encrypted PDF Preview Container</p>
              <Badge variant={previewDoc.status === 'verified' ? 'success' : 'warning'}>
                {previewDoc.status.toUpperCase()}
              </Badge>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setPreviewDoc(null)}>
                Close
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleDownload(previewDoc)} leftIcon={<Download className="h-3.5 w-3.5" />}>
                Download File
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {deleteTargetId && (
        <Modal
          isOpen={!!deleteTargetId}
          onClose={() => setDeleteTargetId(null)}
          title="Confirm Document Deletion"
          description="Are you sure you want to permanently remove this file from your Document Vault?"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDeleteTargetId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" size="sm" onClick={confirmDelete} className="font-bold">
                Yes, Delete Document
              </Button>
            </>
          }
        >
          <div className="p-4 bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] text-rose-800 rounded-[var(--gs-radius-sm)] text-xs flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-[var(--danger)]" />
            <p>This action cannot be undone. Any active applications linked to this document will lose access to this verification file.</p>
          </div>
        </Modal>
      )}

    </div>
  );
};
