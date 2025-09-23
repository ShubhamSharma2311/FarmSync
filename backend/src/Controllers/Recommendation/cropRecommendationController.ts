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



    // Validate required fields - just like Python version
    if (!region || !soil_type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide region and soil type'
      });
    }

    // Clean, efficient prompt for location-specific recommendations
    const marketTrendsPrompt = `You are an agricultural expert for ${region}. Provide practical crop recommendations for all seasons.

IMPORTANT: NEVER use "N/A" or "Not applicable". Always provide suggestions with conditions.

REGION: ${region}
SOIL TYPE: ${soil_type}

MANDATORY RULES:
1. Research the ACTUAL climate, rainfall, and agricultural practices of ${region}
2. Consider what crops are REALLY grown successfully in ${region}
3. Factor in market access, water availability, and local infrastructure
4. For challenging seasons, suggest the BEST POSSIBLE crops with conditional profitability
5. Always provide estimated profitability with conditions (e.g., "₹15,000-25,000 per acre IF adequate water is available")
6. Include practical alternatives and risk mitigation strategies
7. Mention when conditions are favorable vs unfavorable

Format exactly like this (keep it concise):

Kharif Season (June-October):
**Crop 1:** [Best crop for ${region}'s monsoon]
Reason 1: [Specific advantage for ${region}]
Reason 2: [Market opportunity in ${region}]
Reason 3: [Soil/climate suitability for ${region}]
Estimated profitability: ₹[amount] per acre (with conditions if any)
Post-harvest considerations: [Storage/processing in ${region}]
Weather requirement: [What ${region} needs for this crop]
Pest and disease resistance: [Prevention for ${region}]
Climate resilience: [How it handles ${region}'s challenges]
Water requirement: [Specific needs for ${region}]

**Crop 2:** [Second best for ${region}]
[Complete same format]

**Crop 3:** [Third option for ${region}]
[Complete same format]

Rabi Season (November-March):
**Crop 4:** [Best winter crop for ${region}]
[Complete detailed format]

**Crop 5:** [Second winter option for ${region}]
[Complete detailed format]

**Crop 6:** [Third winter option for ${region}]
[Complete detailed format]

Zaid Season (April-June):
**Crop 7:** [Best summer option for ${region}]
Reason 1: [Why this works in ${region}'s summer]
Reason 2: [Market demand during summer in ${region}]
Reason 3: [Water/infrastructure advantage in ${region}]
Estimated profitability: ₹[amount] per acre (CONDITIONS: mention requirements)
Post-harvest considerations: [Summer storage in ${region}]
Weather requirement: [Summer suitability for ${region}]
Pest and disease resistance: [Summer pest management in ${region}]
Climate resilience: [Heat tolerance for ${region}]
Water requirement: [Critical water needs for ${region}]

**Crop 8:** [Second summer option for ${region}]
[Complete format with CONDITIONS]

**Crop 9:** [Third summer option for ${region}]
[Complete format with CONDITIONS]

CRITICAL: For difficult seasons, suggest practical alternatives like:
- Fodder crops for livestock
- Kitchen gardens with drip irrigation
- Land preparation activities
- Alternative income sources
- Always mention: "Profitability depends on [specific condition]" instead of N/A

Focus on what ACTUALLY works in ${region} based on real agricultural practices.`;

    try {
      // Check if API key is present
      if (!process.env.GEMINI_API_KEY) {
        console.error('GEMINI_API_KEY is missing from environment variables');
        return res.status(500).json({
          success: false,
          error: 'GEMINI_API_KEY not configured'
        });
      }
      

      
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
      
      // Split recommendations into chunks like your Python version
      const recommendationsArray = recommendationsText.split('\n');
      const chunkedRecommendations: string[][] = [];
      for (let i = 0; i < recommendationsArray.length; i += 5) {
        chunkedRecommendations.push(recommendationsArray.slice(i, i + 5));
      }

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
      
      res.json(successResponse);

    } catch (error) {
      console.error('Error querying Gemini:', error);
      return res.status(500).json({
        success: false,
        error: 'Error analyzing data'
      });
    }

  } catch (error) {
    console.error('Crop recommendation error:', error);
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