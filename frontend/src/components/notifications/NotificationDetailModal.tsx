import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
  Layers,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { formatDate } from '../../utils/cn';
import type { AppNotification } from '../../types';
import { getNotificationDestination } from '../../utils/systemNotifications';

interface NotificationDetailModalProps {
  notification: AppNotification | null;
  isOpen: boolean;
  onClose: () => void;
  userRole?: string;
}

export const NotificationDetailModal: React.FC<NotificationDetailModalProps> = ({
  notification,
  isOpen,
  onClose,
  userRole,
}) => {
  const navigate = useNavigate();

  if (!notification) return null;

  const dest = getNotificationDestination(notification, userRole);

  const handleNavigate = () => {
    onClose();
    if (dest.link) {
      navigate(dest.link);
    }
  };

  const getStatusIcon = () => {
    switch (notification.type) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-[var(--ok)] " />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-[var(--warn)] " />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-[var(--danger)] " />;
      default:
        return <Info className="h-5 w-5 text-[var(--brand)] " />;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      maxWidth="xl"
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 w-full">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            className="w-full sm:w-auto font-bold text-xs"
          >
            Close
          </Button>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleNavigate}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            className="w-full sm:w-auto font-bold text-xs bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/30 px-5 cursor-pointer"
          >
            {dest.actionLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pt-1">
        <div className="flex items-start gap-3 border-b border-[var(--line-soft)] pb-3.5">
          <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex items-center justify-center shrink-0 shadow-xs">
            {getStatusIcon()}
          </div>

          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--brand-dark)] bg-[var(--brand-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                {(notification as any).sender || 'GovServe Education Automated System'}
              </span>
              <span className="text-[0.72rem] text-[var(--ink-soft)] font-medium">
                {(notification as any).office || 'Quezon City Youth Development Office (QCYDO)'}
              </span>
            </div>

            <h3 className="font-heading font-bold text-base sm:text-lg text-[var(--ink)] leading-snug">
              {notification.title}
            </h3>

            <div className="flex items-center gap-3 text-[11px] text-[var(--ink-soft)] pt-0.5">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[var(--ink-soft)]" />
                {formatDate(notification.date || notification.created_at || new Date().toISOString())}
              </span>
              <span>•</span>
              <span className="text-[var(--ok)] font-semibold flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> Official Verified Notice
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--surface-2)] border border-[var(--line)] space-y-2">
          <span className="text-[11px] font-bold text-[var(--ink-soft)] uppercase tracking-wider block">
            Notice Message Details:
          </span>
          <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed font-sans whitespace-pre-line select-text">
            {notification.message}
          </p>
        </div>

        <div className="p-3 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[var(--brand)] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[var(--heading)] leading-tight">
                {dest.contextHint}
              </p>
              <p className="text-[0.72rem] text-[var(--brand)] truncate font-mono">
                {dest.link}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNavigate}
            className="text-[11px] font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] flex items-center gap-1 shrink-0 cursor-pointer"
          >
            Visit Now <ExternalLink className="h-3 w-3" />
          </button>
        </div>
      </div>
    </Modal>
  );
};
