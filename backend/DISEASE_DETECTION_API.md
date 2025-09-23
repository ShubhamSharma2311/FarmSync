# 🔬 FarmSync AI Disease Detection API

## Overview
Advanced crop disease detection system powered by **Gemini 2.5 Flash AI** for accurate identification and treatment recommendations.

## Features
- ✅ **AI-Powered Analysis** - Gemini 2.5 Flash for high-accuracy disease detection
- ✅ **Comprehensive Database** - Complete detection history and tracking
- ✅ **Indian Agriculture Focus** - Treatments and remedies specific to Indian conditions
- ✅ **Organic Alternatives** - Home remedies using locally available ingredients
- ✅ **Treatment Tracking** - Monitor progress and effectiveness
- ✅ **Cost-Effective Solutions** - Affordable treatments for small farmers

## API Endpoints

### 1. Detect Crop Disease (AI Analysis)
```
POST /api/disease/detect
Content-Type: multipart/form-data
Authorization: Bearer <jwt_token>
```

**Request Body:**
```javascript
{
  // Required
  crop_image: File, // Image file (JPEG, PNG, WebP, max 10MB)
  
  // Optional context for better AI analysis
  cropName: "wheat", // Crop name if known
  location: {
    state: "Punjab",
    district: "Ludhiana", 
    village: "Raikot"
  },
  cropDetails: {
    variety: "HD-2967",
    plantingDate: "2024-11-15",
    fieldSize: 2.5, // acres
    stage: "flowering" // seedling|vegetative|flowering|fruiting|harvest
  },
  weatherConditions: {
    temperature: 28, // Celsius
    humidity: 65, // percentage
    rainfall: "moderate" // light|moderate|heavy
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "🔬 Disease analysis completed. Please review the treatment recommendations.",
  "data": {
    "detectionId": "676a5f2e8b1c9d2e3f4a5b6c",
    "analysis": {
      "crop_name": "Wheat",
      "disease_name": "Leaf Rust",
      "confidence": "High",
      "symptoms": [
        "Orange-red pustules on leaf surface",
        "Yellowing of affected leaves",
        "Premature leaf drop"
      ],
      "treatment": {
        "medicines": [
          "Propiconazole 25% EC - 1ml per liter water",
          "Tebuconazole 10% + Sulphur 65% WG - 2g per liter"
        ],
        "home_remedies": [
          "Neem oil spray - 5ml neem oil + 1ml liquid soap per liter water",
          "Turmeric paste application on affected areas",
          "Garlic-chili spray for natural fungicide effect"
        ],
        "prevention": [
          "Ensure proper field drainage",
          "Maintain plant spacing for air circulation",
          "Use resistant wheat varieties next season"
        ]
      },
      "severity": "Moderate", 
      "immediate_action": "Apply fungicide spray within 24-48 hours",
      "crop_stage_recommendation": "Treat immediately during flowering stage",
      "expected_recovery_time": "7-14 days with proper treatment",
      "yield_impact": "15-25% yield loss if left untreated",
      "cost_estimate": "₹500-800 per acre for treatment"
    },
    "imageUrl": "/uploads/disease_detection/disease_farmer123_1695123456789.jpg",
    "status": "detected",
    "followUpRequired": true,
    "detectedAt": "2024-01-20T10:30:00Z"
  },
  "aiModel": "Gemini 2.5 Flash"
}
```

### 2. Get Disease Detection History
```
GET /api/disease/history?page=1&limit=20&status=detected&cropName=wheat
Authorization: Bearer <jwt_token>
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Records per page (default: 20)
- `status` - Filter by status: detected|treated|monitoring|resolved
- `cropName` - Filter by crop name
- `severity` - Filter by severity: Healthy|Mild|Moderate|Severe
- `startDate` - Filter from date (YYYY-MM-DD)
- `endDate` - Filter to date (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "data": {
    "detections": [
      {
        "_id": "676a5f2e8b1c9d2e3f4a5b6c",
        "cropName": "wheat",
        "diseaseName": "Leaf Rust",
        "confidence": "High",
        "severity": "Moderate",
        "symptoms": ["Orange-red pustules", "Yellowing leaves"],
        "imageUrl": "/uploads/disease_detection/...",
        "status": "treated",
        "createdAt": "2024-01-20T10:30:00Z",
        "treatmentApplied": {
          "date": "2024-01-21T08:00:00Z",
          "method": "Propiconazole spray",
          "notes": "Applied as recommended, monitoring progress"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    },
    "summary": {
      "total": 45,
      "healthy": 12,
      "mild": 15,
      "moderate": 12,
      "severe": 6,
      "treated": 38,
      "resolved": 35
    },
    "cropBreakdown": [
      {
        "_id": "wheat",
        "count": 20,
        "healthyCount": 5,
        "diseasedCount": 15
      },
      {
        "_id": "rice",
        "count": 15,
        "healthyCount": 4,
        "diseasedCount": 11
      }
    ]
  },
  "message": "Found 45 disease detection records"
}
```

### 3. Get Specific Detection Details
```
GET /api/disease/detection/{detectionId}
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "676a5f2e8b1c9d2e3f4a5b6c",
    "farmerId": "farmer123",
    "cropName": "wheat",
    "diseaseName": "Leaf Rust",
    "confidence": "High",
    "severity": "Moderate", 
    "symptoms": ["Orange-red pustules", "Yellowing leaves"],
    "imageUrl": "/uploads/disease_detection/image.jpg",
    "originalFileName": "my_wheat_crop.jpg",
    "analysisResult": {
      // Complete AI analysis response
    },
    "treatment": {
      "medicines": ["Propiconazole 25% EC - 1ml per liter"],
      "homeRemedies": ["Neem oil spray"],
      "prevention": ["Proper drainage", "Plant spacing"],
      "immediateAction": "Apply fungicide within 24-48 hours"
    },
    "status": "treated",
    "followUpRequired": true,
    "location": {
      "state": "Punjab",
      "district": "Ludhiana"
    },
    "cropDetails": {
      "variety": "HD-2967",
      "plantingDate": "2024-11-15T00:00:00Z",
      "fieldSize": 2.5,
      "stage": "flowering"
    },
    "createdAt": "2024-01-20T10:30:00Z"
  }
}
```

### 4. Update Treatment Status
```
PUT /api/disease/detection/{detectionId}/treatment
Content-Type: application/json
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "status": "treated", // detected|treated|monitoring|resolved
  "treatmentApplied": {
    "date": "2024-01-21T08:00:00Z",
    "method": "Applied Propiconazole 25% EC spray",
    "notes": "Sprayed entire affected area. Will monitor for next 7 days."
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Treatment status updated successfully",
  "data": {
    // Updated detection record
  }
}
```

### 5. Delete Detection Record
```
DELETE /api/disease/detection/{detectionId}
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Disease detection record deleted successfully"
}
```

## Frontend Integration Examples

### Image Upload with Context
```html
<form id="diseaseDetectionForm" enctype="multipart/form-data">
  <input type="file" name="crop_image" accept="image/*" required>
  <input type="text" name="cropName" placeholder="Crop name (optional)">
  
  <!-- Location -->
  <input type="text" name="location[state]" placeholder="State">
  <input type="text" name="location[district]" placeholder="District">
  
  <!-- Crop Details -->
  <input type="text" name="cropDetails[variety]" placeholder="Variety">
  <input type="date" name="cropDetails[plantingDate]">
  <select name="cropDetails[stage]">
    <option value="seedling">Seedling</option>
    <option value="vegetative">Vegetative</option>
    <option value="flowering">Flowering</option>
    <option value="fruiting">Fruiting</option>
    <option value="harvest">Harvest</option>
  </select>
  
  <button type="submit">Analyze Disease</button>
</form>
```

### JavaScript Integration
```javascript
async function analyzeCropDisease(formData) {
  try {
    const response = await fetch('/api/disease/detect', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + localStorage.getItem('token')
      },
      body: formData
    });
    
    const result = await response.json();
    
    if (result.success) {
      displayAnalysisResults(result.data);
    } else {
      showError(result.message);
    }
  } catch (error) {
    showError('Failed to analyze crop image');
  }
}

function displayAnalysisResults(data) {
  const { analysis, detectionId } = data;
  
  document.getElementById('cropName').textContent = analysis.crop_name;
  document.getElementById('diseaseName').textContent = analysis.disease_name;
  document.getElementById('confidence').textContent = analysis.confidence;
  document.getElementById('severity').textContent = analysis.severity;
  
  // Display treatment recommendations
  const medicinesDiv = document.getElementById('medicines');
  medicinesDiv.innerHTML = analysis.treatment.medicines
    .map(med => `<li>${med}</li>`)
    .join('');
    
  // Display home remedies
  const remediesDiv = document.getElementById('homeRemedies');
  remediesDiv.innerHTML = analysis.treatment.home_remedies
    .map(remedy => `<li>${remedy}</li>`)
    .join('');
}
```

## Error Handling

### Common Error Responses
```json
{
  "success": false,
  "message": "Error message",
  "error": "Detailed error (development only)"
}
```

### Error Codes:
- `400` - Invalid image file, missing image, or file too large
- `401` - Authentication required
- `404` - Detection record not found
- `500` - Server error or AI analysis failure

## AI Model Information

- **Model**: Gemini 2.5 Flash (Latest)
- **Capabilities**: Advanced image analysis, crop disease identification
- **Accuracy**: High precision for Indian crop diseases
- **Response Time**: ~2-5 seconds per analysis
- **Supported Images**: JPEG, PNG, WebP (max 10MB)

## Best Practices

### For Accurate Detection:
1. **Clear Images** - Well-lit, focused crop photos
2. **Close-up Shots** - Show affected areas clearly  
3. **Multiple Angles** - Different views of the problem
4. **Context Info** - Provide crop details for better analysis

### For Treatment Success:
1. **Follow Recommendations** - Implement suggested treatments
2. **Track Progress** - Update treatment status regularly
3. **Monitor Results** - Check crop improvement over time
4. **Consult Experts** - Seek help for severe cases