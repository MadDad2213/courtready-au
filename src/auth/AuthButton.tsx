import { lazy, Suspense } from 'react';
import { LogIn } from 'lucide-react';
import { useAuth0Configured } from './auth0Config';

const ConfiguredAuthButton = lazy(() =>
  import('./ConfiguredAuthButton').then((m) => ({ default: m.ConfiguredAuthButton })),
);

export function AuthButton() {
  const configured = useAuth0Configured();

  if (!configured) {
    return (
      <button
        type="button"
        className="btn"
        disabled
        title="Optional Auth0 sign-in is not configured. Set VITE_AUTH0_DOMAIN and VITE_AUTH0_CLIENT_ID in .env to enable."
      >
        <LogIn size={14} aria-hidden="true" /> Sign In
      </button>
    );
  }

  return (
    <Suspense fallback={null}>
      <ConfiguredAuthButton />
    </Suspense>
  );
}
