import { Auth0Provider, type AppState } from '@auth0/auth0-react';
import { type ReactNode } from 'react';
import { auth0ClientId, auth0Domain } from './auth0Config';

function handleRedirectCallback(appState?: AppState) {
  const returnTo =
    typeof appState?.returnTo === 'string' && appState.returnTo.startsWith('/')
      ? appState.returnTo
      : window.location.pathname;
  window.history.replaceState({}, document.title, returnTo);
}

export function Auth0Runtime({ children }: { children: ReactNode }) {
  return (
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
  );
}
