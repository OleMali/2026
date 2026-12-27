import '@/tokens/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LibraryPage } from './LibraryPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LibraryPage />
  </StrictMode>,
)
