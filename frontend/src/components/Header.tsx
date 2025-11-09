interface HeaderProps {
  activeNav: string
  onNavChange: (nav: string) => void
}

const Header = ({ activeNav, onNavChange }: HeaderProps) => {
  return (
    <header className="glass-header fixed top-0 left-0 right-0 z-50">
      <div className="container-custom py-4">
        <div className="flex items-center justify-between">
          {/* Glassmorphism Logo */}
          <div className="flex items-center">
            <span className="text-2xl font-bold glass-text-gradient">
              FarmSync
            </span>
          </div>
          
          {/* Glassmorphism Navigation */}
          <nav className="hidden md:flex items-center space-x-2">
            <a 
              href="#home" 
              className={`glass-nav-link ${activeNav === 'home' ? 'active' : ''}`}
              onClick={() => onNavChange('home')}
            >
              Home
            </a>
            <a 
              href="#features" 
              className={`glass-nav-link ${activeNav === 'features' ? 'active' : ''}`}
              onClick={() => onNavChange('features')}
            >
              Features
            </a>
            <a 
              href="#about" 
              className={`glass-nav-link ${activeNav === 'about' ? 'active' : ''}`}
              onClick={() => onNavChange('about')}
            >
              About
            </a>
            <a 
              href="#contact" 
              className={`glass-nav-link ${activeNav === 'contact' ? 'active' : ''}`}
              onClick={() => onNavChange('contact')}
            >
              Contact
            </a>
          </nav>

          {/* Glassmorphism CTA Buttons */}
          <div className="flex items-center space-x-3">
            <button className="hidden sm:block glass-nav-link">
              Sign In
            </button>
            <button className="glass-button-primary">
              Get Started
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header