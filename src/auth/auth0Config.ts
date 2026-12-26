import { createContext, useContext } from 'react';

export const auth0Domain = (import.meta.env.VITE_AUTH0_DOMAIN as string | undefined)?.trim() ?? '';
export const auth0ClientId =
  (import.meta.env.VITE_AUTH0_CLIENT_ID as string | undefined)?.trim() ?? '';

const isPlaceholder = (value: string, marker: string) =>
  value.length === 0 || value.toLowerCase().includes(marker);

export const isAuth0Configured =
  !isPlaceholder(auth0Domain, 'your-tenant') && !isPlaceholder(auth0ClientId, 'your-client-id');

export const Auth0ConfigContext = createContext<boolean>(false);

export function useAuth0Configured(): boolean {
  return useContext(Auth0ConfigContext);
}
