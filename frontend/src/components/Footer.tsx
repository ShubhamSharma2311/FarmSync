const Footer = () => {
  return (
    <footer className="bg-gray-900 border-t border-gray-800">
      <div className="container-custom py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="space-y-6">
            <div className="flex items-center">
              <span className="text-2xl font-bold">
                <span className="text-white">Farm</span>
                <span className="text-green-400">Sync</span>
              </span>
            </div>
            <p className="text-gray-400 leading-relaxed">
              Empowering farmers with AI-driven solutions for sustainable and profitable agriculture.
            </p>
            <div className="flex space-x-4">
              <div className="w-10 h-10 bg-gray-800 hover:bg-green-500/20 rounded-lg flex items-center justify-center cursor-pointer transition-colors">
                <span className="text-green-400">📧</span>
              </div>
              <div className="w-10 h-10 bg-gray-800 hover:bg-green-500/20 rounded-lg flex items-center justify-center cursor-pointer transition-colors">
                <span className="text-green-400">📱</span>
              </div>
              <div className="w-10 h-10 bg-gray-800 hover:bg-green-500/20 rounded-lg flex items-center justify-center cursor-pointer transition-colors">
                <span className="text-green-400">🌐</span>
              </div>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h3 className="text-white font-semibold mb-6">Platform</h3>
            <ul className="space-y-3">
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">AI Recommendations</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Disease Detection</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Marketplace</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Worker Network</a></li>
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h3 className="text-white font-semibold mb-6">Support</h3>
            <ul className="space-y-3">
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Help Center</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Documentation</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Contact Us</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-400 transition-colors">Community</a></li>
            </ul>
          </div>

          {/* CTA Section */}
          <div>
            <h3 className="text-white font-semibold mb-6">Get Started</h3>
            <p className="text-gray-400 mb-4">Join thousands of farmers already using FarmSync</p>
            <div className="space-y-3">
              <button className="btn-primary w-full text-sm py-3">Sign Up Free</button>
              <button className="btn-secondary w-full text-sm py-3">Schedule Demo</button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-500 text-sm">
            © 2025 FarmSync. All rights reserved.
          </p>
          <div className="flex items-center space-x-6 mt-4 md:mt-0">
            <a href="#" className="text-gray-500 hover:text-green-400 text-sm transition-colors">Privacy Policy</a>
            <a href="#" className="text-gray-500 hover:text-green-400 text-sm transition-colors">Terms of Service</a>
            <a href="#" className="text-gray-500 hover:text-green-400 text-sm transition-colors">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer