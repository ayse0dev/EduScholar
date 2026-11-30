export function initSecurityProtection() {
  if (typeof window === 'undefined') return;

  try {
    const bannerStyle = 'color: #10b981; font-size: 16px; font-weight: bold; font-family: sans-serif;';
    console.log('%c✅ EduScholar Developer & Inspection Mode Enabled', bannerStyle);
  } catch (_) {}
}
