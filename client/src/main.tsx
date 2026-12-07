import React from 'react'
import ReactDOM from 'react-dom/client'
import 'lenis/dist/lenis.css'
import App from './App.tsx'
import './index.css'
import './styles/dashboard.css'
import './styles/public.css'
import './styles/flux-brutalist.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Ensure light mode is permanent and clear any legacy cached theme preferences
try {
  localStorage.removeItem('nectar_hub_theme')
  document.documentElement.setAttribute('data-theme', 'light')
  document.documentElement.classList.remove('dark')
  document.documentElement.classList.add('light')
} catch {
  // Ignore storage errors
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
)
