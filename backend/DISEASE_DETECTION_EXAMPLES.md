# 🌾 FarmSync Disease Detection Usage Examples

## Quick Start Guide

### 1. Test AI Connectivity
```bash
curl -X GET "http://localhost:3000/api/disease/test-ai" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 2. Simple Disease Detection
```bash
curl -X POST "http://localhost:3000/api/disease/detect" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "crop_image=@/path/to/your/crop_image.jpg" \
  -F "cropName=wheat"
```

### 3. Get Detection History
```bash
curl -X GET "http://localhost:3000/api/disease/history" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Frontend Examples

### React Component
```jsx
import React, { useState } from 'react';

function CropDiseaseDetector() {
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyzeDisease = async () => {
    if (!image) return;
    
    setLoading(true);
    const formData = new FormData();
    formData.append('crop_image', image);
    formData.append('cropName', 'wheat'); // optional
    
    try {
      const response = await fetch('/api/disease/detect', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });
      
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Disease detection failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="disease-detector">
      <h2>🔬 AI Crop Disease Detection</h2>
      
      <input 
        type="file" 
        accept="image/*"
        onChange={(e) => setImage(e.target.files[0])}
      />
      
      <button onClick={analyzeDisease} disabled={!image || loading}>
        {loading ? 'Analyzing...' : 'Detect Disease'}
      </button>
      
      {result && result.success && (
        <div className="analysis-result">
          <h3>Analysis Result</h3>
          <div className="result-grid">
            <div>
              <strong>Crop:</strong> {result.data.analysis.crop_name}
            </div>
            <div>
              <strong>Disease:</strong> {result.data.analysis.disease_name}
            </div>
            <div>
              <strong>Confidence:</strong> {result.data.analysis.confidence}
            </div>
            <div>
              <strong>Severity:</strong> {result.data.analysis.severity}
            </div>
          </div>
          
          <div className="treatment-section">
            <h4>💊 Treatment Recommendations</h4>
            <div>
              <h5>Medicines:</h5>
              <ul>
                {result.data.analysis.treatment.medicines.map((med, i) => (
                  <li key={i}>{med}</li>
                ))}
              </ul>
            </div>
            
            <div>
              <h5>🌿 Home Remedies:</h5>
              <ul>
                {result.data.analysis.treatment.home_remedies.map((remedy, i) => (
                  <li key={i}>{remedy}</li>
                ))}
              </ul>
            </div>
          </div>
          
          <div className="immediate-action">
            <h4>⚡ Immediate Action Required:</h4>
            <p>{result.data.analysis.immediate_action}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CropDiseaseDetector;
```

### Vue.js Component
```vue
<template>
  <div class="crop-disease-detector">
    <h2>🔬 AI Crop Disease Detection</h2>
    
    <div class="upload-section">
      <input 
        type="file" 
        @change="handleImageSelect" 
        accept="image/*"
        ref="imageInput"
      >
      <button @click="detectDisease" :disabled="!selectedImage || loading">
        {{ loading ? 'Analyzing...' : 'Detect Disease' }}
      </button>
    </div>

    <div v-if="result && result.success" class="result-section">
      <h3>📊 Analysis Results</h3>
      
      <div class="disease-info">
        <div class="info-card">
          <h4>{{ result.data.analysis.crop_name }}</h4>
          <p class="disease-name">{{ result.data.analysis.disease_name }}</p>
          <div class="badges">
            <span class="confidence-badge">{{ result.data.analysis.confidence }}</span>
            <span class="severity-badge" :class="result.data.analysis.severity.toLowerCase()">
              {{ result.data.analysis.severity }}
            </span>
          </div>
        </div>
      </div>

      <div class="treatment-recommendations">
        <div class="treatment-category">
          <h4>💊 Chemical Treatment</h4>
          <ul>
            <li v-for="medicine in result.data.analysis.treatment.medicines" :key="medicine">
              {{ medicine }}
            </li>
          </ul>
        </div>

        <div class="treatment-category">
          <h4>🌿 Organic Remedies</h4>
          <ul>
            <li v-for="remedy in result.data.analysis.treatment.home_remedies" :key="remedy">
              {{ remedy }}
            </li>
          </ul>
        </div>
      </div>

      <div class="action-required">
        <h4>⚡ Immediate Action</h4>
        <p>{{ result.data.analysis.immediate_action }}</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      selectedImage: null,
      result: null,
      loading: false
    }
  },
  
  methods: {
    handleImageSelect(event) {
      this.selectedImage = event.target.files[0];
    },
    
    async detectDisease() {
      if (!this.selectedImage) return;
      
      this.loading = true;
      const formData = new FormData();
      formData.append('crop_image', this.selectedImage);
      
      try {
        const response = await fetch('/api/disease/detect', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.$store.state.auth.token}`
          },
          body: formData
        });
        
        this.result = await response.json();
      } catch (error) {
        console.error('Disease detection error:', error);
        alert('Failed to analyze crop image');
      } finally {
        this.loading = false;
      }
    }
  }
}
</script>

<style scoped>
.severity-badge.mild { background: #28a745; }
.severity-badge.moderate { background: #ffc107; }
.severity-badge.severe { background: #dc3545; }
.confidence-badge { background: #007bff; color: white; padding: 4px 8px; border-radius: 4px; }
</style>
```

## Mobile App Integration (React Native)

```jsx
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  Alert 
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';

export default function DiseaseDetectionScreen() {
  const [imageUri, setImageUri] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const selectImage = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, (response) => {
      if (response.assets && response.assets[0]) {
        setImageUri(response.assets[0].uri);
      }
    });
  };

  const detectDisease = async () => {
    if (!imageUri) return;
    
    setLoading(true);
    const formData = new FormData();
    formData.append('crop_image', {
      uri: imageUri,
      type: 'image/jpeg',
      name: 'crop_image.jpg'
    });

    try {
      const response = await fetch('YOUR_API_URL/api/disease/detect', {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${userToken}`
        },
        body: formData
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze crop image');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20 }}>
        🔬 Crop Disease Detection
      </Text>

      <TouchableOpacity 
        onPress={selectImage}
        style={{ 
          padding: 15, 
          backgroundColor: '#007bff', 
          borderRadius: 8, 
          marginBottom: 15 
        }}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>
          Select Crop Image
        </Text>
      </TouchableOpacity>

      {imageUri && (
        <Image 
          source={{ uri: imageUri }} 
          style={{ width: '100%', height: 200, marginBottom: 15 }} 
        />
      )}

      <TouchableOpacity 
        onPress={detectDisease}
        disabled={!imageUri || loading}
        style={{ 
          padding: 15, 
          backgroundColor: loading ? '#ccc' : '#28a745', 
          borderRadius: 8 
        }}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>
          {loading ? 'Analyzing...' : 'Detect Disease'}
        </Text>
      </TouchableOpacity>

      {result && result.success && (
        <View style={{ marginTop: 20 }}>
          <Text style={{ fontSize: 20, fontWeight: 'bold' }}>
            Analysis Result
          </Text>
          
          <View style={{ marginTop: 10 }}>
            <Text>Crop: {result.data.analysis.crop_name}</Text>
            <Text>Disease: {result.data.analysis.disease_name}</Text>
            <Text>Confidence: {result.data.analysis.confidence}</Text>
            <Text>Severity: {result.data.analysis.severity}</Text>
          </View>

          <View style={{ marginTop: 15 }}>
            <Text style={{ fontSize: 16, fontWeight: 'bold' }}>
              Treatment Options:
            </Text>
            {result.data.analysis.treatment.medicines.map((med, index) => (
              <Text key={index}>• {med}</Text>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}
```

## Testing Examples

### Jest Test Cases
```javascript
const request = require('supertest');
const app = require('../src/app');

describe('Disease Detection API', () => {
  let authToken;
  
  beforeAll(async () => {
    // Get auth token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@farmer.com', password: 'password123' });
    authToken = loginResponse.body.token;
  });

  test('should detect disease from crop image', async () => {
    const response = await request(app)
      .post('/api/disease/detect')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('crop_image', 'test/fixtures/diseased_crop.jpg')
      .field('cropName', 'wheat');

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.analysis).toHaveProperty('crop_name');
    expect(response.body.data.analysis).toHaveProperty('disease_name');
  });

  test('should get disease detection history', async () => {
    const response = await request(app)
      .get('/api/disease/history')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('detections');
    expect(response.body.data).toHaveProperty('summary');
  });
});
```

This enhanced disease detection system now includes:

- ✅ **Gemini 2.5 Flash Integration** - Latest AI model
- ✅ **Complete Database Schema** - Comprehensive tracking
- ✅ **Enhanced API Endpoints** - Full CRUD operations
- ✅ **Advanced AI Prompts** - Indian agriculture focused
- ✅ **Treatment Tracking** - Progress monitoring
- ✅ **Comprehensive Documentation** - API docs and examples
- ✅ **Mobile-Ready** - React Native examples
- ✅ **Error Handling** - Robust error management

The system is now production-ready with advanced AI capabilities! 🚀