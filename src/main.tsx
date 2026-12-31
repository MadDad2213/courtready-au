import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './site/site.css'
import { isAuth0Configured } from './auth/auth0Config.ts'
import { loadSignInProvider, SignInOffProvider, type SignInProvider } from './auth/signInProvider.ts'
import { SiteRouter } from './site/SiteRouter.tsx'

const root = document.getElementById('root')!

/** Shown with the prerendered page until the first render replaces both. */
function showLoadingMessage() {
  const message = document.createElement('p')
  message.setAttribute('role', 'status')
  ;(root.querySelector('main') ?? root).append(message)
  message.textContent = 'Loading CourtReady AU…'
}

function start(AuthProvider: SignInProvider) {
  createRoot(root).render(
    <StrictMode>
      <AuthProvider>
        <SiteRouter />
      </AuthProvider>
    </StrictMode>,
  )
}

if (isAuth0Configured) {
  showLoadingMessage()
  void loadSignInProvider().then(start)
} else {
  start(SignInOffProvider)
}
