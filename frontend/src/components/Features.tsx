const featuresData = [
  {
    id: 1,
    icon: '🌱',
    title: 'AI Crop Recommendations',
    description: 'Get personalized crop suggestions based on soil conditions, weather data, and market trends.'
  },
  {
    id: 2,
    icon: '🔍',
    title: 'Disease Detection',
    description: 'Upload crop photos for instant AI-powered disease identification and treatment guidance.'
  },
  {
    id: 3,
    icon: '🏪',
    title: 'Smart Marketplace',
    description: 'Connect with buyers, negotiate prices, and manage sales through our integrated marketplace.'
  },
  {
    id: 4,
    icon: '👥',
    title: 'Worker Network',
    description: 'Find skilled agricultural workers and manage your farm workforce efficiently.'
  },
  {
    id: 5,
    icon: '💬',
    title: 'Real-time Chat',
    description: 'Communicate instantly with buyers, workers, and other farmers in your network.'
  },
  {
    id: 6,
    icon: '📊',
    title: 'Analytics Dashboard',
    description: 'Track performance, monitor trends, and make data-driven decisions for your farm.'
  }
]

const Features = () => {
  return (
    <section className="py-24 bg-gradient-to-b from-black to-gray-900/50" id="features">
      <div className="container-custom">
        {/* Section Header */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center px-4 py-2 rounded-full border border-green-500/20 bg-green-500/10 text-green-400 text-sm font-medium mb-6">
            ⚡ Platform Features
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Everything You Need to
            <br />
            <span className="text-green-400">Grow Your Farm</span>
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Powerful tools and AI-driven insights to help you make smarter farming decisions
          </p>
        </div>
        
        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featuresData.map((feature, index) => (
            <div 
              key={feature.id} 
              className="group relative bg-gray-900/50 border border-gray-800 rounded-2xl p-8 hover:border-green-500/30 hover:bg-gray-900/80 transition-all duration-300"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Icon */}
              <div className="w-16 h-16 bg-gradient-to-br from-green-400/20 to-green-600/20 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform duration-300">
                {feature.icon}
              </div>
              
              {/* Content */}
              <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
              <p className="text-gray-400 leading-relaxed">{feature.description}</p>
              
              {/* Hover Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features