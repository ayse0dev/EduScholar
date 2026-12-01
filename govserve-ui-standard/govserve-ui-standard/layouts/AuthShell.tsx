import InteractiveLandingBackground from "../components/ui/InteractiveLandingBackground";
import OfflineNotice from "../components/ui/OfflineNotice";
import LanguagePreference from "../components/ui/LanguagePreference";

const seal = { url: "/system-seal.png" };

/**
 * Split-screen shell shared by sign-in and registration: a navy panel carrying
 * the system identity on the left, the form surface on the right.
 */
export default function AuthShell({
  wide = false,
  children,
}: {
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-split">
      <InteractiveLandingBackground fixed={true} />
      <aside className="auth-aside" style={{ position: "relative", zIndex: 1 }}>
        <img className="auth-seal" src={seal.url} alt="" aria-hidden="true"/>
        <span className="auth-kicker">Citizen Information System</span>
        <div className="auth-aside-body">
          <h2>
            Citizen Information
            <br />&amp; Engagement System
          </h2>
          <p>
            A digital platform for securely managing citizen information, government
            services, public feedback, community engagement, and local government
            notifications.
          </p>
        </div>
        <span className="auth-footnote">Official government portal</span>
      </aside>
      <div className={wide ? "auth-pane auth-pane-wide" : "auth-pane"} style={{ position: "relative", zIndex: 1 }}>
        <div className="auth-pane-content">
          <OfflineNotice />
          <div className="auth-pane-actions">
            <LanguagePreference />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
