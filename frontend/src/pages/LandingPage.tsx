import Header from '../components/Header'
import Hero from '../components/Hero'
import Features from '../components/Features'
import About from '../components/About'
import Footer from '../components/Footer'

interface LandingPageProps {
  activeNav: string
  onNavChange: (nav: string) => void
}

const LandingPage = ({ activeNav, onNavChange }: LandingPageProps) => {
  return (
    <div className="min-h-screen bg-black">
      <Header activeNav={activeNav} onNavChange={onNavChange} />
      <main>
        <Hero />
        <Features />
        <About />
      </main>
      <Footer />
    </div>
  )
}

export default LandingPage