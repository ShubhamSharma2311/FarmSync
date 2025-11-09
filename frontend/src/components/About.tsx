const About = () => {
  return (
    <section className="py-24 bg-black" id="about">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Content */}
          <div className="space-y-8">
            <div>
              <div className="inline-flex items-center px-4 py-2 rounded-full border border-green-500/20 bg-green-500/10 text-green-400 text-sm font-medium mb-6">
                🌾 About FarmSync
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
                Empowering Farmers with 
                <span className="text-green-400"> Smart Technology</span>
              </h2>
              <p className="text-xl text-gray-400 leading-relaxed mb-6">
                FarmSync bridges traditional farming with cutting-edge AI technology, helping farmers 
                make informed decisions, increase yields, and connect with the agricultural ecosystem.
              </p>
              <p className="text-gray-500 leading-relaxed">
                From crop recommendations to marketplace connections, we provide the tools modern 
                farmers need to thrive in today's competitive agricultural landscape.
              </p>
            </div>
            
            <div className="flex items-center space-x-8">
              <button className="btn-primary px-6 py-3">Learn More</button>
              <button className="text-green-400 hover:text-green-300 font-medium transition-colors">
                Contact Us →
              </button>
            </div>
          </div>

          {/* Visual Element */}
          <div className="relative flex justify-center">
            <div className="relative">
              {/* Main Circle */}
              <div className="w-80 h-80 bg-gradient-to-br from-green-500/20 to-green-600/10 rounded-full flex items-center justify-center">
                <div className="w-60 h-60 bg-gradient-to-br from-green-500/30 to-green-600/20 rounded-full flex items-center justify-center">
                  <div className="text-6xl">🚜</div>
                </div>
              </div>
              
              {/* Floating Stats */}
              <div className="absolute -top-8 -right-8 bg-gray-900 border border-green-500/20 rounded-xl p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold text-green-400">10K+</div>
                <div className="text-sm text-gray-400">Active Farmers</div>
              </div>
              
              <div className="absolute -bottom-8 -left-8 bg-gray-900 border border-green-500/20 rounded-xl p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold text-green-400">95%</div>
                <div className="text-sm text-gray-400">Success Rate</div>
              </div>
              
              <div className="absolute top-1/2 -right-16 transform -translate-y-1/2 bg-gray-900 border border-green-500/20 rounded-xl p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold text-green-400">24/7</div>
                <div className="text-sm text-gray-400">Support</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default About