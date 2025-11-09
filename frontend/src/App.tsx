import { useState } from 'react'
import LandingPage from './pages/LandingPage'
import './App.css'

function App() {
  const [activeNav, setActiveNav] = useState('home')

  const handleNavChange = (nav: string) => {
    setActiveNav(nav)
  }

  return (
    <LandingPage activeNav={activeNav} onNavChange={handleNavChange} />
  )
}

export default App
