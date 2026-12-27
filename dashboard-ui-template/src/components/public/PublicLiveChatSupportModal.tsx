// Demo build: a stand-in for the live support chat, which needs the server.
import { Headphones, X } from 'lucide-react';

export function PublicLiveChatSupportModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Live support"
        className="w-full max-w-sm rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-lg)] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label="Close" className="float-right text-[var(--ink-soft)] hover:text-[var(--ink)] cursor-pointer">
          <X size={18} />
        </button>
        <Headphones className="mx-auto h-10 w-10 text-[var(--brand)]" aria-hidden="true" />
        <h2 className="m-0 mt-3 font-heading text-lg font-bold text-[var(--heading)]">Live support</h2>
        <p className="m-0 mt-2 text-sm text-[var(--ink-soft)]">In the real portal this connects you to a City Hall support officer. It is turned off in this demo.</p>
      </div>
    </div>
  );
}
