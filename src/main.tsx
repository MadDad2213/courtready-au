import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './site/site.css'
import { isAuth0Configured } from './auth/auth0Config.ts'
import { loadSignInProvider, SignInOffProvider, type SignInProvider } from './auth/signInProvider.ts'
import { SiteRouter } from './site/SiteRouter.tsx'

function start(AuthProvider: SignInProvider) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AuthProvider>
        <SiteRouter />
      </AuthProvider>
    </StrictMode>,
  )
}

if (isAuth0Configured) {
  void loadSignInProvider().then(start)
} else {
  start(SignInOffProvider)
}
