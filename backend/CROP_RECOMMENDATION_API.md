# 🌾 FarmSync Crop Recommendation API

## Simple Crop Recommendation System
Just like your Python Flask version - only asks for region and soil type!

## API Endpoints

### 1. Get Crop Recommendations (Main Endpoint)
```
POST /api/recommendation/analyze
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "region": "Ludhiana, Punjab",
  "soil_type": "clay"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Crop recommendations generated successfully!",
  "recommendations": [
    ["**Kharif season (summer Season, June-October):**"],
    ["**Rice**: Well-adapted to clay soil giving high yield, High market demand in Punjab, Government subsidy available"],
    ["Estimated profitability: ₹45,000-55,000 per acre"],
    ["Post-harvest considerations: Requires proper drying and storage facilities"],
    ["Weather requirement: High humidity and temperature (25-35°C)"],
    [""],
    ["**Cotton**: Suitable for clay soil with good drainage, Strong export demand"],
    ["Estimated profitability: ₹40,000-50,000 per acre"],
    ["Post-harvest considerations: Ginning facilities required nearby"],
    ["Water requirement: Medium to high irrigation needs"],
    [""],
    ["**Rabi season (winter, November-March):**"],
    ["**Wheat**: Perfect for clay soil and Punjab climate, Excellent MSP support"],
    ["Estimated profitability: ₹50,000-60,000 per acre"],
    ["Post-harvest considerations: Good storage facilities available"],
    ["Weather requirement: Cool and dry conditions (15-25°C)"]
  ],
  "requestId": "CR-1728901234567-abc123def",
  "region": "Ludhiana, Punjab", 
  "soil_type": "clay"
}
```

### 2. Get Recommendation History
```
GET /api/recommendation/history?page=1&limit=10
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "676a5f2e8b1c9d2e3f4a5b6c",
      "requestId": "CR-1728901234567-abc123def",
      "location": {
        "state": "Punjab",
        "district": "Ludhiana"
      },
      "recommendations": [
        {
          "cropName": "Multiple Crops"
        }
      ],
      "status": "completed",
      "createdAt": "2024-12-24T10:30:00.000Z"
    }
  ]
}
```

### 3. Get Specific Recommendation Details
```
GET /api/recommendation/{requestId}
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "requestId": "CR-1728901234567-abc123def",
    "location": {
      "state": "Punjab", 
      "district": "Ludhiana"
    },
    "soilInfo": {
      "soilType": "clay"
    },
    "recommendations": [...],
    "aiAnalysis": {
      "model": "gemini-2.0-flash-exp",
      "analysisDate": "2024-12-24T10:30:00.000Z"
    },
    "status": "completed",
    "createdAt": "2024-12-24T10:30:00.000Z"
  }
}
```

### 4. Submit Feedback
```
POST /api/recommendation/{requestId}/feedback
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "rating": 5,
  "comments": "Very helpful recommendations!",
  "implemented": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Feedback submitted successfully"
}
```

## Usage Examples

### Frontend JavaScript
```javascript
// Get crop recommendations
const getRecommendations = async () => {
  const response = await fetch('/api/recommendation/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({
      region: "Amritsar, Punjab",
      soil_type: "sandy"
    })
  });
  
  const data = await response.json();
  console.log(data.recommendations);
};

// Get recommendation history
const getHistory = async () => {
  const response = await fetch('/api/recommendation/history', {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });
  
  const data = await response.json();
  console.log(data.data);
};
```

### React Component Example
```jsx
import React, { useState } from 'react';

function CropRecommendation() {
  const [region, setRegion] = useState('');
  const [soilType, setSoilType] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);

  const getRecommendations = async () => {
    if (!region || !soilType) {
      alert('Please enter both region and soil type');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/recommendation/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          region: region,
          soil_type: soilType
        })
      });

      const data = await response.json();
      if (data.success) {
        setRecommendations(data.recommendations);
      }
    } catch (error) {
      console.error('Error getting recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>🌾 Crop Recommendation</h2>
      
      <div>
        <input
          type="text"
          placeholder="Enter region (e.g., Ludhiana, Punjab)"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        />
      </div>
      
      <div>
        <select 
          value={soilType} 
          onChange={(e) => setSoilType(e.target.value)}
        >
          <option value="">Select Soil Type</option>
          <option value="clay">Clay</option>
          <option value="sandy">Sandy</option>
          <option value="loam">Loam</option>
          <option value="silt">Silt</option>
          <option value="chalky">Chalky</option>
          <option value="peaty">Peaty</option>
        </select>
      </div>
      
      <button onClick={getRecommendations} disabled={loading}>
        {loading ? 'Getting Recommendations...' : 'Get Recommendations'}
      </button>
      
      <div>
        {recommendations.map((chunk, index) => (
          <div key={index}>
            {chunk.map((line, lineIndex) => (
              <p key={lineIndex}>{line}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default CropRecommendation;
```

## Soil Types Supported
- **Clay** - Heavy soil, good water retention
- **Sandy** - Light soil, good drainage  
- **Loam** - Balanced soil, best for most crops
- **Silt** - Fine particles, fertile
- **Chalky** - Alkaline soil, well-draining
- **Peaty** - Organic matter rich, acidic

## Regions Supported
Any Indian region in format: "District, State" (e.g., "Ludhiana, Punjab")

## Features
✅ **Simple Input** - Just region and soil type  
✅ **AI Powered** - Uses Gemini 2.0 Flash model  
✅ **Season Smart** - Covers Kharif, Rabi, and Zaid seasons  
✅ **Market Focused** - Includes profitability estimates  
✅ **Detailed Analysis** - Weather, water, labor requirements  
✅ **Farmer Friendly** - Easy to understand recommendations  

## Error Handling
- If Gemini AI fails, system provides expert fallback recommendations
- All inputs are validated before processing
- Detailed error messages for troubleshooting