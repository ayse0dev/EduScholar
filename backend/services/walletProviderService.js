// GCash / Maya account linking (OAuth 2.0 + PKCE), ported from the APK repo.
// Only the linking half is here: the provider confirms who owns the wallet. Sending money stays inside the
// existing treasury disbursement flow on the web (two-person approval), so the provider payout API is not wired.
// Linking turns on per provider once its GCASH_* / MAYA_* settings are present; until then students use the
// manual form, which a treasury officer verifies.

const VALID_PROVIDERS = new Set(['gcash', 'maya']);
const DISPLAY = { gcash: 'GCash', maya: 'Maya' };

function getProviderConfig(provider) {
  const p = String(provider || '').toLowerCase().trim();
  if (!VALID_PROVIDERS.has(p)) throw new Error(`Unsupported wallet provider: ${provider}`);
  const P = p.toUpperCase();
  const env = (name) => String(process.env[`${P}_${name}`] || '').trim();

  const environment = env('ENV').toLowerCase() === 'production' ? 'production' : 'sandbox';
  const cfg = {
    provider: p,
    displayName: DISPLAY[p],
    description: `Receive your scholarship allowance through ${DISPLAY[p]}.`,
    environment,
    integrationMethod: p === 'gcash' ? 'GCash OAuth 2.0 account linking' : 'Login with Maya (OAuth 2.0) account linking',
    clientId: env('CLIENT_ID'),
    clientSecret: env('CLIENT_SECRET'),
    authUrl: env('AUTH_URL'),
    tokenUrl: env('TOKEN_URL') || (p === 'maya' ? (environment === 'production' ? 'https://api.maya.ph/token' : 'https://sandbox.api.maya.ph/token') : ''),
    userInfoUrl: env('USERINFO_URL'),
    redirectUri: env('REDIRECT_URI'),
    scopes: env('SCOPES') || 'openid profile phone',
  };
  const required = { CLIENT_ID: cfg.clientId, CLIENT_SECRET: cfg.clientSecret, AUTH_URL: cfg.authUrl, TOKEN_URL: cfg.tokenUrl, REDIRECT_URI: cfg.redirectUri };
  cfg.missingCredentials = Object.entries(required).filter(([, v]) => !v).map(([k]) => `${P}_${k}`);
  cfg.oauthConfigured = cfg.missingCredentials.length === 0;
  return cfg;
}

// What students see. Setting names stay server-side, and payouts are never sent from here.
function getPublicProviderCapabilities() {
  return ['gcash', 'maya'].map((p) => {
    const cfg = getProviderConfig(p);
    return {
      provider: cfg.provider,
      displayName: cfg.displayName,
      description: cfg.description,
      environment: cfg.environment,
      integrationMethod: cfg.integrationMethod,
      oauthConfigured: cfg.oauthConfigured,
      payoutConfigured: false,
      fallbackAvailable: true,
      missingCredentials: [],
    };
  });
}

function isAllowedRedirectUri(provider, candidateUri) {
  const cfg = getProviderConfig(provider);
  if (!candidateUri || !cfg.redirectUri) return false;
  try {
    const expected = new URL(cfg.redirectUri);
    const actual = new URL(candidateUri);
    return expected.protocol === actual.protocol && expected.host === actual.host && expected.pathname === actual.pathname;
  } catch {
    return false;
  }
}

function buildAuthorizationUrl({ provider, state, codeChallenge, codeChallengeMethod = 'S256', redirectUri }) {
  const cfg = getProviderConfig(provider);
  if (!cfg.oauthConfigured) {
    const err = new Error(`${cfg.displayName} direct linking is not available yet. Enter your ${cfg.displayName} details manually instead.`);
    err.code = 'PROVIDER_NOT_CONFIGURED';
    err.fallbackAvailable = true;
    throw err;
  }
  const targetRedirect = redirectUri || cfg.redirectUri;
  if (!isAllowedRedirectUri(provider, targetRedirect)) {
    const err = new Error('Redirect URI is not in the approved provider allowlist.');
    err.code = 'INVALID_REDIRECT_URI';
    throw err;
  }
  const url = new URL(cfg.authUrl);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', cfg.clientId);
  url.searchParams.set('redirect_uri', targetRedirect);
  url.searchParams.set('scope', cfg.scopes);
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', codeChallengeMethod);
  return { authorizationUrl: url.toString(), redirectUri: targetRedirect, environment: cfg.environment };
}

// Swaps the authorization code (with the PKCE verifier) for tokens and reads the wallet owner's identity.
async function exchangeAuthorizationCode({ provider, code, codeVerifier, redirectUri, httpClient = globalThis.fetch }) {
  const cfg = getProviderConfig(provider);
  if (!cfg.oauthConfigured) {
    const err = new Error(`${cfg.displayName} OAuth credentials are not configured.`);
    err.code = 'PROVIDER_NOT_CONFIGURED';
    throw err;
  }
  const targetRedirect = redirectUri || cfg.redirectUri;
  if (!isAllowedRedirectUri(provider, targetRedirect)) {
    const err = new Error('Redirect URI mismatch during authorization code exchange.');
    err.code = 'INVALID_REDIRECT_URI';
    throw err;
  }

  const tokenRes = await httpClient(cfg.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: String(code || '').trim(),
      redirect_uri: targetRedirect,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code_verifier: String(codeVerifier || ''),
    }).toString(),
  });
  const tokenPayload = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenPayload.access_token) {
    const providerErr = tokenPayload.error || tokenPayload.error_description || `HTTP ${tokenRes.status}`;
    const err = new Error(`Provider authorization exchange failed: ${providerErr}`);
    err.code = /expired|invalid_grant/i.test(String(providerErr)) ? 'EXPIRED_AUTHORIZATION_CODE' : 'INVALID_AUTHORIZATION_RESPONSE';
    err.statusCode = 400;
    throw err;
  }

  let identityPayload = tokenPayload.user || tokenPayload.identity || null;
  if (!identityPayload && cfg.userInfoUrl) {
    const userRes = await httpClient(cfg.userInfoUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenPayload.access_token}`, Accept: 'application/json' },
    });
    if (!userRes.ok) {
      const err = new Error(`Failed to fetch verified wallet identity from ${cfg.displayName}.`);
      err.code = 'PROVIDER_USERINFO_FAILED';
      err.statusCode = 502;
      throw err;
    }
    identityPayload = await userRes.json().catch(() => null);
  }
  if (!identityPayload) {
    const err = new Error(`Incomplete identity response from ${cfg.displayName}.`);
    err.code = 'INVALID_AUTHORIZATION_RESPONSE';
    err.statusCode = 502;
    throw err;
  }

  const id = identityPayload;
  return {
    accessToken: tokenPayload.access_token,
    refreshToken: tokenPayload.refresh_token || null,
    providerAccountId: String(id.sub || id.uid || id.accountId || id.id || ''),
    identity: {
      firstName: id.given_name || id.firstName || '',
      middleName: id.middle_name || id.middleName || '',
      lastName: id.family_name || id.lastName || '',
      suffix: id.suffix || '',
      accountHolderName:
        id.name ||
        id.accountHolderName ||
        [id.given_name || id.firstName, id.middle_name || id.middleName, id.family_name || id.lastName].filter(Boolean).join(' '),
      mobileNumber: id.phone_number || id.mobileNumber || id.msisdn || '',
      // Only true when the provider says so; a missing flag is not proof of KYC.
      kycVerified: Boolean(id.kyc_verified ?? id.isFullyVerified ?? false),
    },
  };
}

module.exports = {
  VALID_PROVIDERS,
  getProviderConfig,
  getPublicProviderCapabilities,
  isAllowedRedirectUri,
  buildAuthorizationUrl,
  exchangeAuthorizationCode,
};
