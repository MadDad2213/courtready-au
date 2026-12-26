import { Auth0Provider, type AppState } from '@auth0/auth0-react';
import { type ReactNode } from 'react';
import {
  Auth0ConfigContext,
  auth0ClientId,
  auth0Domain,
  isAuth0Configured,
} from './auth0Config';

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
        domain={auth0Domain}
        clientId={auth0ClientId}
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
