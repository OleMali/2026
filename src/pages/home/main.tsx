import '@/tokens/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { persistOrnaments } from '@/features/ornaments/store'
import { HomePage } from './HomePage'

void persistOrnaments()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HomePage />
  </StrictMode>,
)
