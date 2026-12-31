import { lazy, Suspense } from 'react';
import { LogIn } from 'lucide-react';
import { isAuth0Configured, useAuth0Configured } from './auth0Config';

const DOWNLOAD_FAILED = 'Sign-in could not be downloaded. Reload the page to try again.';

function SignInUnavailableButton({ reason }: { reason: string }) {
  return (
    <button type="button" className="btn" disabled title={reason}>
      <LogIn size={14} aria-hidden="true" /> Sign In
    </button>
  );
}

const ConfiguredAuthButton = lazy(() =>
  import('./ConfiguredAuthButton').then(
    (m) => ({ default: m.ConfiguredAuthButton }),
    () => ({
      default: () => <SignInUnavailableButton reason={DOWNLOAD_FAILED} />,
    }),
  ),
);

export function AuthButton() {
  const configured = useAuth0Configured();

  if (!configured) {
    return (
      <SignInUnavailableButton
        reason={
          isAuth0Configured
            ? DOWNLOAD_FAILED
            : 'Optional Auth0 sign-in is not configured. Set VITE_AUTH0_DOMAIN and VITE_AUTH0_CLIENT_ID in .env to enable.'
        }
      />
    );
  }

  return (
    <Suspense fallback={<SignInUnavailableButton reason="Loading sign-in…" />}>
      <ConfiguredAuthButton />
    </Suspense>
  );
}
