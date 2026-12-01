/**
 * Session state bar. Quiet while the session is active; shows the idle
 * countdown with a "Stay signed in" action, or a reconnecting note offline.
 */
import { WifiOff, TimerReset } from "lucide-react";
import {
  formatRemaining,
  type SessionMode,
} from "../../lib/eprovider/session-manager";

export default function SessionBanner({
  mode,
  remainingMs,
  onStay,
}: {
  mode: SessionMode;
  remainingMs: number;
  onStay: () => void;
}) {
  if (mode === "active") return null;

  if (mode === "offline") {
    return (
      <div className="session-banner offline" role="status">
        <WifiOff size={16} />
        <span>Reconnecting — you are offline. Your work is kept on this device.</span>
      </div>
    );
  }

  return (
    <div className="session-banner idle" role="status">
      <TimerReset size={16} />
      <span>
        You have been idle. For your security this session ends in{" "}
        <strong>{formatRemaining(remainingMs)}</strong>.
      </span>
      <button type="button" className="btn btn-ghost small" onClick={onStay}>
        Stay signed in
      </button>
    </div>
  );
}
