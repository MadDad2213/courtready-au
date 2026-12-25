import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './site/site.css'
import { OptionalAuth0Provider } from './auth/OptionalAuth0Provider.tsx'
import { SiteRouter } from './site/SiteRouter.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OptionalAuth0Provider>
      <SiteRouter />
    </OptionalAuth0Provider>
  </StrictMode>,
)
