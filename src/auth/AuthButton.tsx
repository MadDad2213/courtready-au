import { useAuth0 } from '@auth0/auth0-react';
import { LogIn, LogOut } from 'lucide-react';
import { useAuth0Configured } from './OptionalAuth0Provider';

function ConfiguredAuthButton() {
  const { isAuthenticated, isLoading, user, error, loginWithRedirect, logout } = useAuth0();

  if (isLoading) {
    return (
      <button type="button" className="btn" disabled>
        Account…
      </button>
    );
  }

  if (error) {
    return (
      <button
        type="button"
        className="btn"
        title={`Sign-in error: ${error.message}`}
        onClick={() =>
          void loginWithRedirect({
            appState: { returnTo: `${window.location.pathname}${window.location.search}` },
          })
        }
      >
        <LogIn size={14} aria-hidden="true" /> Retry Sign In
      </button>
    );
  }

  if (isAuthenticated) {
    const label = user?.name || user?.email || 'Account';
    return (
      <button
        type="button"
        className="btn"
        onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
        title={`Signed in as ${label} — click to sign out (local data stays on this device)`}
      >
        <LogOut size={14} aria-hidden="true" /> Sign Out
      </button>
    );
  }

  return (
    <button
      type="button"
      className="btn"
      onClick={() =>
        void loginWithRedirect({
          appState: { returnTo: `${window.location.pathname}${window.location.search}` },
        })
      }
      title="Optional account sign-in (workspace stays usable offline)"
    >
      <LogIn size={14} aria-hidden="true" /> Sign In
    </button>
  );
}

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

  return <ConfiguredAuthButton />;
}
