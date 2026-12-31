import { lazy, Suspense, type ReactNode } from 'react';
import { Auth0ConfigContext, isAuth0Configured } from './auth0Config';

// The sign-in library only downloads when sign-in is configured.
const Auth0Runtime = lazy(() =>
  import('./Auth0Runtime').then((m) => ({ default: m.Auth0Runtime })),
);

export function OptionalAuth0Provider({ children }: { children: ReactNode }) {
  if (!isAuth0Configured) {
    return <Auth0ConfigContext.Provider value={false}>{children}</Auth0ConfigContext.Provider>;
  }

  return (
    <Auth0ConfigContext.Provider value={true}>
      <Suspense fallback={null}>
        <Auth0Runtime>{children}</Auth0Runtime>
      </Suspense>
    </Auth0ConfigContext.Provider>
  );
}
