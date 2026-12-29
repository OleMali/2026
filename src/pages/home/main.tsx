import '@/tokens/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startAnalytics } from '@/features/analytics/analytics'
import { watchTrouble } from '@/features/analytics/trouble'
import { persistOrnaments } from '@/features/ornaments/store'
import { content } from './content'
import { HomePage } from './HomePage'

void persistOrnaments()
startAnalytics(content.analytics)
watchTrouble()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HomePage />
  </StrictMode>,
)
