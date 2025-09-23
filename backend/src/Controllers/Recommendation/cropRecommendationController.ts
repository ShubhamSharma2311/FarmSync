import { Response } from 'express';
import { AuthRequest } from '../../middlewares/Authmiddleware';
import CropRecommendation from '../../models/Recommendation/CropRecommendation';
interface CropRecommendationRequest extends AuthRequest {
  body: {
    region: string;  // Combined location (district, state)
    soil_type: string;  // Soil type
  };
}

// Simple crop recommendation - matches your Python Flask version
const getCropRecommendation = async (req: CropRecommendationRequest, res: Response) => {
  try {
    const farmerId = req.user?.userId;
    const { region, soil_type } = req.body;

    console.log('🌾 ==> CROP RECOMMENDATION REQUEST RECEIVED');
    console.log(`👤 Farmer ID: ${farmerId}`);
    console.log('📍 Region:', region);
    console.log('🌱 Soil Type:', soil_type);
    console.log('📋 Request Body:', JSON.stringify(req.body, null, 2));

    // Validate required fields - just like Python version
    if (!region || !soil_type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide region and soil type'
      });
    }

    // Enhanced location-specific prompt for realistic recommendations
    const marketTrendsPrompt = `You are an expert agricultural consultant for ${region}. Generate location-specific crop recommendations considering the unique climate, rainfall, market access, and agricultural practices of ${region}.

LOCATION ANALYSIS REQUIRED:
- Study the specific climate of ${region} (temperature, rainfall patterns, humidity)
- Consider local water availability and irrigation infrastructure  
- Analyze soil type: ${soil_type} specifically in ${region} context
- Review actual successful crops grown by farmers in ${region}
- Consider proximity to markets, processing units, and transportation
- Factor in local government schemes and subsidies available in ${region}

CRITICAL: Do NOT give generic recommendations. Focus on what ACTUALLY works in ${region}.

Format your response exactly as follows:

**KHARIF SEASON (June-October)** - Monsoon crops for ${region}:

**Crop 1:** [Most suitable crop for ${region}'s monsoon climate]
- Reason 1: Specific to ${region}'s rainfall pattern and climate
- Reason 2: Based on ${soil_type} soil success in ${region} area  
- Reason 3: Market access and demand specific to ${region}
- Estimated profitability: ₹[amount] per acre based on ${region} market rates
- Post-harvest considerations: Storage and processing facilities available in ${region}
- Weather requirement: Matches ${region}'s monsoon conditions
- Water requirement: [low/medium/high] - suitable for ${region}'s water availability
- Pest and disease resistance: Common issues in ${region} and solutions
- Climate resilience: How it handles ${region}'s specific weather challenges

**Crop 2:** [Second best option for ${region}]
[Same detailed format...]

**Crop 3:** [Third option for ${region}]  
[Same detailed format...]

**RABI SEASON (November-March)** - Winter crops for ${region}:

**Crop 4:** [Best winter crop for ${region}'s climate]
[Detailed analysis specific to ${region}...]

**Crop 5:** [Second winter option for ${region}]
[Detailed analysis specific to ${region}...]

**Crop 6:** [Third winter option for ${region}]
[Detailed analysis specific to ${region}...]

**ZAID SEASON (April-June)** - Summer crops for ${region}:

**Crop 7:** [Summer crop suitable for ${region}'s heat]
[Detailed analysis specific to ${region}...]

**Crop 8:** [Second summer option for ${region}]
[Detailed analysis specific to ${region}...]

**Crop 9:** [Third summer option for ${region}]
[Detailed analysis specific to ${region}...]

MANDATORY LOCATION-SPECIFIC FACTORS:
1. Use ACTUAL crop varieties that succeed in ${region}
2. Consider ${region}'s specific rainfall (amount and timing)
3. Factor in ${region}'s temperature ranges and extremes
4. Include market proximity and transportation costs from ${region}
5. Mention local processing units and storage facilities near ${region}
6. Reference government schemes specifically available in ${region}
7. Consider water scarcity/availability issues specific to ${region}
8. Account for labor availability and costs in ${region}
9. Include traditional crops that farmers in ${region} successfully grow
10. Factor in climate change impacts specific to ${region} (drought/flood risks)

AVOID: Generic advice that could apply anywhere. Focus on ${region}-specific agricultural reality.`;

    try {
      // Check if API key is present - exactly like disease controller
      if (!process.env.GEMINI_API_KEY) {
        console.error('❌ GEMINI_API_KEY is missing from environment variables');
        return res.status(500).json({
          success: false,
          error: 'GEMINI_API_KEY not configured'
        });
      }
      
      console.log('🤖 Calling Gemini 2.5 Flash for location-specific crop recommendations...');
      console.log('� Analyzing region:', region);
      console.log('🌱 Soil type:', soil_type);
      console.log('🔑 API Key present:', process.env.GEMINI_API_KEY ? 'YES' : 'NO');
      
      // Import the AI dynamically - exactly like disease controller
      const { ai } = await import('../../config/gemini');
      
      // Call Gemini API - same as your Python version
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{
          role: "user",
          parts: [{ text: marketTrendsPrompt }]
        }]
      });

      const recommendationsText = response.text || '';
      console.log('✅ Received AI response, length:', recommendationsText.length);
      
      // Split recommendations into chunks like your Python version
      const recommendationsArray = recommendationsText.split('\n');
      const chunkedRecommendations: string[][] = [];
      for (let i = 0; i < recommendationsArray.length; i += 5) {
        chunkedRecommendations.push(recommendationsArray.slice(i, i + 5));
      }
      
      console.log('📦 Created', chunkedRecommendations.length, 'recommendation chunks');

      // Save to database (simplified)
      const cropRecommendation = new CropRecommendation({
        farmerId,
        location: { 
          state: region.split(',')[1]?.trim() || region, 
          district: region.split(',')[0]?.trim() || region 
        },
        soilInfo: { soilType: soil_type, ph: 7 },
        farmDetails: { landSize: 1, irrigationType: 'tube-well', previousCrops: [], budget: 50000 },
        seasonInfo: { currentSeason: 'kharif', plantingMonth: 'Current' },
        recommendations: [{
          cropName: 'Multiple Crops',
          variety: 'As per recommendations',
          confidence: 90,
          expectedYield: 20,
          estimatedRevenue: 50000,
          investmentRequired: 25000,
          profitMargin: 50,
          reasons: ['AI Generated', 'Season specific', 'Soil suitable'],
          advantages: ['Expert recommendations', 'Market focused'],
          challenges: ['Weather dependent'],
          cultivation: {
            seedingDate: 'Season appropriate',
            harvestDate: 'Season appropriate', 
            growthDuration: 90,
            waterRequirement: 'medium',
            laborRequirement: 'medium'
          },
          marketInfo: {
            currentMSP: 2500,
            marketDemand: 'high',
            exportPotential: false
          }
        }],
        aiAnalysis: {
          model: 'gemini-2.5-flash',
          analysisDate: new Date(),
          weatherFactors: ['Seasonal analysis'],
          soilSuitability: 90,
          marketTrends: ['Regional market analysis'],
          riskAssessment: ['Comprehensive risk covered']
        },
        status: 'completed'
      });

      await cropRecommendation.save();
      console.log('💾 Saved recommendation with ID:', cropRecommendation.requestId);

      // Return response exactly like your Python Flask version
      const successResponse = {
        success: true,
        message: `Location-specific crop recommendations generated for ${region} with ${soil_type} soil!`,
        recommendations: chunkedRecommendations,
        requestId: cropRecommendation.requestId,
        region: region,
        soil_type: soil_type,
        analysis_type: 'location_specific',
        total_recommendations: chunkedRecommendations.length
      };
      
      console.log('🎉 Sending location-specific recommendations for', region);
      res.json(successResponse);

    } catch (error) {
      console.error('❌ Error querying Gemini:', error);
      return res.status(500).json({
        success: false,
        error: 'Error analyzing data'
      });
    }

  } catch (error) {
    console.error('❌ Crop recommendation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating crop recommendations'
    });
  }
};

// Get farmer's recommendation history
const getRecommendationHistory = async (req: AuthRequest, res: Response) => {
  try {
    const farmerId = req.user?.userId;
    const { page = 1, limit = 10, status } = req.query;

    console.log(`📋 Getting recommendation history for farmer ${farmerId}`);

    const filter: any = { farmerId };
    if (status) {
      filter.status = status;
    }

    const recommendations = await CropRecommendation.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .select('requestId location.state location.district seasonInfo.currentSeason status recommendations.cropName aiAnalysis.model createdAt');

    const total = await CropRecommendation.countDocuments(filter);

    res.json({
      success: true,
      data: {
        recommendations,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalRecords: total,
          hasNext: Number(page) * Number(limit) < total,
          hasPrev: Number(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Get recommendation history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recommendation history'
    });
  }
};

// Get specific recommendation details
const getRecommendationDetails = async (req: AuthRequest, res: Response) => {
  try {
    const { requestId } = req.params;
    const farmerId = req.user?.userId;

    const recommendation = await CropRecommendation.findOne({
      requestId: requestId,
      farmerId: farmerId
    });

    if (!recommendation) {
      return res.status(404).json({
        success: false,
        message: 'Recommendation not found'
      });
    }

    res.json({
      success: true,
      data: recommendation
    });

  } catch (error) {
    console.error('Get recommendation details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recommendation details'
    });
  }
};

// Submit feedback for recommendation
const submitFeedback = async (req: AuthRequest, res: Response) => {
  try {
    const { requestId } = req.params;
    const farmerId = req.user?.userId;
    const { rating, comments, implemented, actualYield, actualRevenue } = req.body;

    const recommendation = await CropRecommendation.findOne({
      requestId: requestId,
      farmerId: farmerId
    });

    if (!recommendation) {
      return res.status(404).json({
        success: false,
        message: 'Recommendation not found'
      });
    }

    recommendation.feedback = {
      rating,
      comments,
      implemented,
      actualYield,
      actualRevenue
    };

    if (implemented) {
      recommendation.status = 'implemented';
    }

    await recommendation.save();

    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      data: recommendation.feedback
    });

  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting feedback'
    });
  }
};

export { getCropRecommendation, getRecommendationHistory, getRecommendationDetails, submitFeedback };