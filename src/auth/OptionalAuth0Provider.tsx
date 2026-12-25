import { Auth0Provider, type AppState } from '@auth0/auth0-react';
import { createContext, useContext, type ReactNode } from 'react';

const domain = (import.meta.env.VITE_AUTH0_DOMAIN as string | undefined)?.trim() ?? '';
const clientId = (import.meta.env.VITE_AUTH0_CLIENT_ID as string | undefined)?.trim() ?? '';

const isPlaceholder = (value: string, marker: string) =>
  value.length === 0 || value.toLowerCase().includes(marker);

export const isAuth0Configured =
  !isPlaceholder(domain, 'your-tenant') && !isPlaceholder(clientId, 'your-client-id');

const Auth0ConfigContext = createContext<boolean>(false);

export function useAuth0Configured(): boolean {
  return useContext(Auth0ConfigContext);
}

function handleRedirectCallback(appState?: AppState) {
  const returnTo =
    typeof appState?.returnTo === 'string' && appState.returnTo.startsWith('/')
      ? appState.returnTo
      : window.location.pathname;
  window.history.replaceState({}, document.title, returnTo);
}

export function OptionalAuth0Provider({ children }: { children: ReactNode }) {
  if (!isAuth0Configured) {
    return <Auth0ConfigContext.Provider value={false}>{children}</Auth0ConfigContext.Provider>;
  }

  return (
    <Auth0ConfigContext.Provider value={true}>
      <Auth0Provider
        domain={domain}
        clientId={clientId}
        authorizationParams={{
          redirect_uri: `${window.location.origin}/app`,
        }}
        cacheLocation="memory"
        onRedirectCallback={handleRedirectCallback}
      >
        {children}
      </Auth0Provider>
    </Auth0ConfigContext.Provider>
  );
}
