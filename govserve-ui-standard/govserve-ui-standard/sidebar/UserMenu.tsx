import { useAuth } from "../../lib/eprovider/auth-context";

/**
 * The signed-in identity chip in the topbar: display name, email and avatar.
 * Purely presentational — it reads the same AuthProvider profile the rest of
 * the shell uses.
 */
export default function UserMenu() {
  const { profile } = useAuth();
  const name =
    (profile as { full_name?: string } | null)?.full_name ??
    profile?.email?.split("@")[0] ??
    "Account";
  const initial = name.trim().charAt(0).toUpperCase() || "A";
  const avatar = profile?.avatar_url ?? null;

  return (
    <span className="topbar-user">
      <span className="topbar-user-id">
        <b>{name}</b>
        <small>{profile?.email}</small>
      </span>
      <span className="avatar avatar-brand">{avatar ? <img src={avatar} alt="" aria-hidden="true" /> : initial}</span>
    </span>
  );
}
