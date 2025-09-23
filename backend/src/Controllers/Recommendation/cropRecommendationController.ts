import { Response } from 'express';
import { AuthRequest } from '../../middlewares/Authmiddleware';
import CropRecommendation from '../../models/Recommendation/CropRecommendation';
interface CropRecommendationRequest extends AuthRequest {
  body: {
    region: string;  // Combined location (district, state)
    soil_type: string;  // Soil type
  };
}

// Regional context database for location-specific recommendations
const getRegionalContext = (region: string, soilType: string) => {
  const regionLower = region.toLowerCase();
  
  // Rajasthan districts with specific data
  if (regionLower.includes('sikar')) {
    return {
      rainfall: '400-500mm (erratic, July-September)',
      irrigation: 'Groundwater dependent, tube wells common',
      markets: 'Sikar mandi, Fatehpur, Jaipur (150km)',
      successfulCrops: 'Bajra, Guar, Mustard, Jeera, Chana, Fodder crops',
      kharifCrops: ['Bajra (Pearl Millet)', 'Guar (Cluster Bean)', 'Moong (Green Gram)'],
      rabiCrops: ['Mustard', 'Chana (Chickpea)', 'Jeera (Cumin)'],
      zaidCrops: ['Fodder Sorghum', 'Summer Moong', 'Kakri (Long Melon)'],
      waterNeed: 'Low to medium (drought-resistant crops preferred)'
    };
  }
  
  if (regionLower.includes('nagaur')) {
    return {
      rainfall: '300-400mm (very low, concentrated in monsoon)',
      irrigation: 'Canal irrigation from IGNP, some groundwater',
      markets: 'Nagaur spice market (largest jeera market), Jodhpur',
      successfulCrops: 'Jeera, Methi, Bajra, Moth, Til, Isabgol',
      kharifCrops: ['Moth (Matki)', 'Til (Sesame)', 'Bajra (local varieties)'],
      rabiCrops: ['Jeera (Cumin)', 'Methi (Fenugreek)', 'Isabgol (Psyllium)'],
      zaidCrops: ['Fodder Sorghum (with irrigation)', 'Summer Moong (limited areas)', 'Goat farming/Land preparation'],
      waterNeed: 'Very low (extreme drought-resistant only)'
    };
  }
  
  if (regionLower.includes('jaisalmer')) {
    return {
      rainfall: '150-250mm (extremely low, unreliable)',
      irrigation: 'IGNP canal system, limited groundwater',
      markets: 'Jaisalmer, Jodhpur (285km), tourism-based local sales',
      successfulCrops: 'Moth, Bajra, Guar, Desert fruits, Aloe vera',
      kharifCrops: ['Moth (Matki)', 'Guar (drought variety)', 'Desert grass'],
      rabiCrops: ['Mustard (limited)', 'Barley', 'Desert vegetables'],
      zaidCrops: ['Aloe Vera cultivation', 'Camel/Goat farming', 'Kitchen gardens (drip irrigation)'],
      waterNeed: 'Extremely low (only desert-adapted crops)'
    };
  }
  
  if (regionLower.includes('jodhpur')) {
    return {
      rainfall: '350-450mm (monsoon dependent)',
      irrigation: 'IGNP canal, tube wells, check dams',
      markets: 'Jodhpur (major commercial hub), export facilities',
      successfulCrops: 'Bajra, Guar, Chili, Onion, Pomegranate, Ber',
      kharifCrops: ['Bajra (hybrid varieties)', 'Guar', 'Chili'],
      rabiCrops: ['Onion', 'Mustard', 'Cumin'],
      zaidCrops: ['Pomegranate', 'Ber fruit', 'Summer vegetables'],
      waterNeed: 'Medium (commercial crop focus)'
    };
  }
  
  if (regionLower.includes('bikaner')) {
    return {
      rainfall: '250-350mm (very low, erratic)',
      irrigation: 'IGNP canal primary source, some groundwater',
      markets: 'Bikaner, Delhi via NH-15, export potential',
      successfulCrops: 'Mustard, Gram, Moth, Groundnut, Camel farming',
      kharifCrops: ['Groundnut', 'Moth (Matki)', 'Bajra'],
      rabiCrops: ['Mustard', 'Gram', 'Wheat (irrigated)'],
      zaidCrops: ['Groundnut (summer)', 'Fodder', 'Camel feed crops'],
      waterNeed: 'Low to medium (canal irrigation advantage)'
    };
  }
  
  // Default for other Rajasthan regions
  if (regionLower.includes('rajasthan')) {
    return {
      rainfall: '300-600mm (monsoon dependent)',
      irrigation: 'Mixed - canals, tube wells, tanks',
      markets: 'Regional mandis, Jaipur, Delhi connectivity',
      successfulCrops: 'Bajra, Jowar, Maize, Cotton, Mustard, Gram',
      kharifCrops: ['Bajra', 'Jowar (Sorghum)', 'Maize'],
      rabiCrops: ['Mustard', 'Gram', 'Wheat'],
      zaidCrops: ['Fodder', 'Vegetables', 'Groundnut'],
      waterNeed: 'Medium (depends on irrigation access)'
    };
  }
  
  // Default for other regions
  return {
    rainfall: 'Region-specific data needed',
    irrigation: 'Local irrigation systems',
    markets: 'Regional markets',
    successfulCrops: 'Traditional crops of the region',
    kharifCrops: ['Regional Crop 1', 'Regional Crop 2', 'Regional Crop 3'],
    rabiCrops: ['Regional Crop 4', 'Regional Crop 5', 'Regional Crop 6'],
    zaidCrops: ['Regional Crop 7', 'Regional Crop 8', 'Regional Crop 9'],
    waterNeed: 'Based on local water availability'
  };
};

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

    // Location-specific prompt with actual regional data
    const locationSpecificData = getRegionalContext(region, soil_type);
    
    const marketTrendsPrompt = `You are an agricultural expert for ${region}. Provide practical crop recommendations for all seasons. 

IMPORTANT: NEVER use "N/A" or "Not applicable". Always provide suggestions with conditions.

REGION: ${region}
SOIL TYPE: ${soil_type}
RAINFALL: ${locationSpecificData.rainfall}
IRRIGATION: ${locationSpecificData.irrigation}
MAIN MARKETS: ${locationSpecificData.markets}
SUCCESSFUL CROPS: ${locationSpecificData.successfulCrops}

MANDATORY RULES:
1. For challenging seasons, suggest the BEST POSSIBLE crops with conditional profitability
2. Always provide estimated profitability with conditions (e.g., "₹15,000-25,000 per acre IF adequate water is available")
3. Include practical alternatives and risk mitigation strategies
4. Mention when conditions are favorable vs unfavorable
5. Suggest alternative land uses if crop cultivation is not viable

Format exactly like this:

Kharif Season (June-October):
**Crop 1:** ${locationSpecificData.kharifCrops[0]}
Reason 1: [Specific advantage for ${region}]
Reason 2: [Market opportunity in ${locationSpecificData.markets}]
Reason 3: [Soil/climate suitability for ${region}]
Estimated profitability: ₹[amount] per acre (with conditions if any)
Post-harvest considerations: [Storage/processing options in ${region}]
Weather requirement: [What weather ${region} needs for this crop]
Pest and disease resistance: [Prevention strategies for ${region}]
Climate resilience: [How it handles ${region}'s climate challenges]
Water requirement: [Specific water needs for ${region} conditions]

**Crop 2:** ${locationSpecificData.kharifCrops[1]}
[Complete same format - no shortcuts]

**Crop 3:** ${locationSpecificData.kharifCrops[2]}
[Complete same format - no shortcuts]

Rabi Season (November-March):
**Crop 4:** ${locationSpecificData.rabiCrops[0]}
[Complete detailed format]

**Crop 5:** ${locationSpecificData.rabiCrops[1]}
[Complete detailed format]

**Crop 6:** ${locationSpecificData.rabiCrops[2]}
[Complete detailed format]

Zaid Season (April-June):
**Crop 7:** ${locationSpecificData.zaidCrops[0]}
Reason 1: [Why this works in ${region}'s summer]
Reason 2: [Market demand during summer in ${region}]
Reason 3: [Water/infrastructure advantage in ${region}]
Estimated profitability: ₹[amount] per acre (CONDITIONS: mention water, infrastructure, or market requirements)
Post-harvest considerations: [Summer storage/processing in ${region}]
Weather requirement: [Summer weather suitability for ${region}]
Pest and disease resistance: [Summer pest management in ${region}]
Climate resilience: [Heat tolerance for ${region} conditions]
Water requirement: [Critical water needs - mention if challenging]

**Crop 8:** ${locationSpecificData.zaidCrops[1]}
[Complete format with CONDITIONS mentioned]

**Crop 9:** ${locationSpecificData.zaidCrops[2]}
[Complete format with CONDITIONS mentioned]

CRITICAL: For difficult seasons like Zaid in arid regions, suggest:
- Fodder crops for livestock (always profitable)
- Kitchen gardens with drip irrigation
- Land preparation activities
- Alternative income (beekeeping, handicrafts)
- Mention: "Profitability depends on water availability" or "Recommended only with assured irrigation"

NEVER write N/A. Always provide practical guidance even for challenging conditions.`;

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