// Sample React component for farmers to get custom MSP data

import React, { useState } from 'react';

const MSPSearchComponent = () => {
  const [filters, setFilters] = useState({
    crop: '',
    state: '',
    season: ''
  });
  const [mspData, setMspData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Available options for farmers
  const cropOptions = [
    'wheat', 'rice', 'cotton', 'bajra', 'jowar', 'maize', 'sugarcane',
    'soybean', 'groundnut', 'sunflower', 'arhar', 'moong', 'urad',
    'gram', 'mustard', 'barley', 'sesame'
  ];

  const stateOptions = [
    'Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan',
    'Gujarat', 'Maharashtra', 'Karnataka', 'Andhra Pradesh', 'Tamil Nadu',
    'West Bengal', 'Bihar', 'Odisha'
  ];

  const seasonOptions = ['Kharif', 'Rabi', 'Annual'];

  const fetchMSPData = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.crop) queryParams.append('crop', filters.crop);
      if (filters.state) queryParams.append('state', filters.state);
      if (filters.season) queryParams.append('season', filters.season);

      const response = await fetch(`/api/marketplace/msp?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('farmToken')}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.success) {
        setMspData(data.data);
      }
    } catch (error) {
      console.error('Error fetching MSP data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="msp-search-container">
      <h2>🌾 Get MSP Rates for Your Crops</h2>
      
      {/* Farmer-friendly filter form */}
      <div className="filter-form">
        <div className="filter-row">
          <label>🌾 Select Crop:</label>
          <select 
            value={filters.crop} 
            onChange={(e) => setFilters({...filters, crop: e.target.value})}
          >
            <option value="">All Crops</option>
            {cropOptions.map(crop => (
              <option key={crop} value={crop}>{crop.toUpperCase()}</option>
            ))}
          </select>
        </div>

        <div className="filter-row">
          <label>🗺️ Select State:</label>
          <select 
            value={filters.state} 
            onChange={(e) => setFilters({...filters, state: e.target.value})}
          >
            <option value="">All States</option>
            {stateOptions.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <div className="filter-row">
          <label>📅 Select Season:</label>
          <select 
            value={filters.season} 
            onChange={(e) => setFilters({...filters, season: e.target.value})}
          >
            <option value="">All Seasons</option>
            {seasonOptions.map(season => (
              <option key={season} value={season}>{season}</option>
            ))}
          </select>
        </div>

        <button onClick={fetchMSPData} disabled={loading}>
          {loading ? '🔄 Fetching...' : '🔍 Get MSP Rates'}
        </button>
      </div>

      {/* Results display */}
      {mspData.length > 0 && (
        <div className="msp-results">
          <h3>📊 MSP Results ({mspData.length} records found)</h3>
          <div className="msp-cards">
            {mspData.map((item, index) => (
              <div key={index} className="msp-card">
                <h4>{item.cropName.toUpperCase()} - {item.variety}</h4>
                <div className="price-info">
                  <span className="msp-price">MSP: ₹{item.mspPrice}/{item.unit}</span>
                  <span className="market-price">Market: ₹{item.marketPrice}/{item.unit}</span>
                </div>
                <div className="location-info">
                  📍 {item.district}, {item.state}
                  🏪 {item.market}
                </div>
                <div className="season-info">
                  📅 {item.season} Season - {item.year}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick search examples for farmers */}
      <div className="quick-examples">
        <h4>🚀 Quick Examples:</h4>
        <button onClick={() => {
          setFilters({crop: 'bajra', state: 'Rajasthan', season: ''});
          fetchMSPData();
        }}>
          Bajra in Rajasthan
        </button>
        
        <button onClick={() => {
          setFilters({crop: 'wheat', state: 'Punjab', season: 'Rabi'});
          fetchMSPData();
        }}>
          Wheat in Punjab (Rabi)
        </button>
        
        <button onClick={() => {
          setFilters({crop: 'cotton', state: 'Gujarat', season: 'Kharif'});
          fetchMSPData();
        }}>
          Cotton in Gujarat (Kharif)
        </button>
      </div>
    </div>
  );
};

export default MSPSearchComponent;