import { createElement, type ComponentType, type ReactNode } from 'react';
import { Auth0ConfigContext } from './auth0Config';

export type SignInProvider = ComponentType<{ children: ReactNode }>;

/** Runs the app without sign-in. */
export const SignInOffProvider: SignInProvider = ({ children }) =>
  createElement(Auth0ConfigContext.Provider, { value: false }, children);

/**
 * Downloads the sign-in library. Call it before the first render so the prerendered page
 * stays readable meanwhile. Sign-in is optional, so a failed download turns it off.
 */
export async function loadSignInProvider(): Promise<SignInProvider> {
  try {
    const { Auth0Runtime } = await import('./Auth0Runtime');
    return ({ children }) =>
      createElement(
        Auth0ConfigContext.Provider,
        { value: true },
        createElement(Auth0Runtime, null, children),
      );
  } catch {
    return SignInOffProvider;
  }
}
