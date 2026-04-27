import { TcpApiClient, type LoginResult, type PlatformUser } from '@tcp/api-client';

const SESSION_KEY = 'quoteflow.session';

export type QuoteFlowSession = LoginResult;

export function loadSession(): QuoteFlowSession | undefined {
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) {
    return undefined;
  }
  try {
    return JSON.parse(raw) as QuoteFlowSession;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return undefined;
  }
}

export const platformClient = new TcpApiClient({
  getAuthToken: () => loadSession()?.token,
  onUnauthorized: () => clearSession()
});

export function saveSession(session: QuoteFlowSession) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
}

export function saveUserToSession(user: PlatformUser) {
  const current = loadSession();
  if (current) {
    saveSession({ ...current, user });
  }
}
