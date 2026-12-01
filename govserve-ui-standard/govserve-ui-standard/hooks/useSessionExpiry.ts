import { useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/eprovider/auth-context";
import { useSessionManager } from "../lib/eprovider/session-manager";

/**
 * Idle/expiry handling for the portal shell, extracted from PortalLayout.
 *
 * Expiry must leave nothing behind: the account in memory and the cached
 * portal data go with the token, otherwise the page keeps showing a signed-in
 * screen that no longer works. A hard reload is the fallback.
 */
export function useSessionExpiry() {
  const { signOut, profile } = useAuth();
  const navigate = useNavigate();
  const signOutRef = useRef(signOut);
  signOutRef.current = signOut;

  const onExpire = useCallback(() => {
    void (async () => {
      try {
        await signOutRef.current();
      } catch {
        /* the token is already gone either way */
      }
      navigate("/login", { replace: true });
      window.setTimeout(() => {
        if (window.location.pathname !== "/login") window.location.assign("/login");
      }, 400);
    })();
  }, [navigate]);

  const session = useSessionManager(Boolean(profile), onExpire);

  return { onExpire, session };
}
