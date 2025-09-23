import mongoose, { Document, Schema } from 'mongoose';

// Knowledge Base Schema for storing crop recommendation embeddings
interface ICropKnowledgeBase extends Document {
  region: string;
  district: string;
  state: string;
  soilType: string;
  season: 'kharif' | 'rabi' | 'zaid';
  crops: {
    cropName: string;
    variety: string;
    suitabilityScore: number;
    profitabilityRange: string;
    waterRequirement: string;
    marketDemand: string;
    reasons: string[];
    challenges: string[];
    lastUpdated: Date;
  }[];
  climateData: {
    rainfall: string;
    temperature: string;
    humidity: string;
  };
  marketInfo: {
    nearbyMarkets: string[];
    transportationCost: number;
    processingUnits: string[];
  };
  embedding: number[]; // Vector embedding of the recommendation
  geminiResponse: string; // Original Gemini response
  confidenceScore: number;
  lastUpdated: Date;
  queryCount: number; // Track usage frequency
}

const cropKnowledgeBaseSchema = new Schema<ICropKnowledgeBase>({
  region: { type: String, required: true, index: true },
  district: { type: String, required: true },
  state: { type: String, required: true },
  soilType: { type: String, required: true, index: true },
  season: { type: String, enum: ['kharif', 'rabi', 'zaid'], required: true, index: true },
  crops: [{
    cropName: String,
    variety: String,
    suitabilityScore: Number,
    profitabilityRange: String,
    waterRequirement: String,
    marketDemand: String,
    reasons: [String],
    challenges: [String],
    lastUpdated: Date
  }],
  climateData: {
    rainfall: String,
    temperature: String,
    humidity: String
  },
  marketInfo: {
    nearbyMarkets: [String],
    transportationCost: Number,
    processingUnits: [String]
  },
  embedding: [Number], // Store vector embeddings
  geminiResponse: { type: String, required: true },
  confidenceScore: { type: Number, default: 0.8 },
  lastUpdated: { type: Date, default: Date.now },
  queryCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Indexes for efficient retrieval
cropKnowledgeBaseSchema.index({ region: 1, soilType: 1, season: 1 });
cropKnowledgeBaseSchema.index({ district: 1, soilType: 1 });
cropKnowledgeBaseSchema.index({ queryCount: -1 });

export const CropKnowledgeBase = mongoose.model<ICropKnowledgeBase>('CropKnowledgeBase', cropKnowledgeBaseSchema);

// RAG Service Class
export class CropRAGService {
  private static instance: CropRAGService;
  
  public static getInstance(): CropRAGService {
    if (!CropRAGService.instance) {
      CropRAGService.instance = new CropRAGService();
    }
    return CropRAGService.instance;
  }

  // Check if we have existing knowledge for a region
  async hasKnowledge(region: string, soilType: string, season?: string): Promise<boolean> {
    const query: any = { 
      region: new RegExp(region, 'i'), 
      soilType: soilType 
    };
    
    if (season) {
      query.season = season;
    }
    
    const count = await CropKnowledgeBase.countDocuments(query);
    return count > 0;
  }

  // Retrieve similar recommendations from knowledge base
  async getSimilarRecommendations(region: string, soilType: string, season: string): Promise<ICropKnowledgeBase[]> {
    // First try exact match
    let recommendations = await CropKnowledgeBase.find({
      region: new RegExp(region, 'i'),
      soilType: soilType,
      season: season
    }).sort({ confidenceScore: -1, queryCount: -1 }).limit(3);

    // If no exact match, try similar regions or soil types
    if (recommendations.length === 0) {
      recommendations = await CropKnowledgeBase.find({
        $or: [
          { district: new RegExp(region.split(',')[0], 'i'), soilType: soilType },
          { state: new RegExp(region.split(',')[1], 'i'), soilType: soilType },
          { region: new RegExp(region, 'i'), season: season }
        ]
      }).sort({ confidenceScore: -1 }).limit(3);
    }

    // Update query count for usage tracking
    const ids = recommendations.map(r => r._id);
    if (ids.length > 0) {
      await CropKnowledgeBase.updateMany(
        { _id: { $in: ids } },
        { $inc: { queryCount: 1 } }
      );
    }

    return recommendations;
  }

  // Store new knowledge in the database
  async storeKnowledge(
    region: string,
    soilType: string,
    season: string,
    geminiResponse: string,
    structuredData: any
  ): Promise<void> {
    try {
      const [district, state] = region.split(',').map(s => s.trim());
      
      // Generate embedding (simplified - in production use proper embedding service)
      const embedding = await this.generateEmbedding(geminiResponse);
      
      const knowledgeEntry = new CropKnowledgeBase({
        region: region.toLowerCase(),
        district: district,
        state: state,
        soilType: soilType,
        season: season as 'kharif' | 'rabi' | 'zaid',
        crops: structuredData.crops || [],
        climateData: structuredData.climateData || {},
        marketInfo: structuredData.marketInfo || {},
        embedding: embedding,
        geminiResponse: geminiResponse,
        confidenceScore: 0.8,
        queryCount: 1
      });

      await knowledgeEntry.save();
      console.log(`✅ Stored knowledge for ${region}, ${soilType}, ${season}`);
    } catch (error) {
      console.error('❌ Error storing knowledge:', error);
    }
  }

  // Generate embeddings (simplified version)
  private async generateEmbedding(text: string): Promise<number[]> {
    // In production, use proper embedding service like OpenAI embeddings
    // For now, create a simple hash-based embedding
    const words = text.toLowerCase().match(/\w+/g) || [];
    const embedding = new Array(384).fill(0); // Standard embedding size
    
    words.forEach((word, index) => {
      const hash = this.simpleHash(word);
      embedding[hash % 384] += 1;
    });
    
    // Normalize
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    return embedding.map(val => magnitude > 0 ? val / magnitude : 0);
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Hybrid approach: Combine RAG with real-time Gemini
  async getHybridRecommendation(region: string, soilType: string): Promise<{
    hasStoredKnowledge: boolean;
    storedRecommendations: ICropKnowledgeBase[];
    needsGeminiCall: boolean;
    strategy: 'rag_only' | 'gemini_only' | 'hybrid';
  }> {
    const kharifKnowledge = await this.getSimilarRecommendations(region, soilType, 'kharif');
    const rabiKnowledge = await this.getSimilarRecommendations(region, soilType, 'rabi');
    const zaidKnowledge = await this.getSimilarRecommendations(region, soilType, 'zaid');
    
    const totalKnowledge = kharifKnowledge.length + rabiKnowledge.length + zaidKnowledge.length;
    
    if (totalKnowledge >= 2) {
      // Sufficient knowledge available - use RAG primarily
      return {
        hasStoredKnowledge: true,
        storedRecommendations: [...kharifKnowledge, ...rabiKnowledge, ...zaidKnowledge],
        needsGeminiCall: false,
        strategy: 'rag_only'
      };
    } else if (totalKnowledge >= 1) {
      // Partial knowledge - use hybrid approach
      return {
        hasStoredKnowledge: true,
        storedRecommendations: [...kharifKnowledge, ...rabiKnowledge, ...zaidKnowledge],
        needsGeminiCall: true,
        strategy: 'hybrid'
      };
    } else {
      // No knowledge - use Gemini and store result
      return {
        hasStoredKnowledge: false,
        storedRecommendations: [],
        needsGeminiCall: true,
        strategy: 'gemini_only'
      };
    }
  }

  // Get knowledge base statistics
  async getKnowledgeStats(): Promise<{
    totalEntries: number;
    regionsCovered: string[];
    soilTypesCovered: string[];
    mostQueriedRegions: { region: string; count: number }[];
    dataFreshness: { outdatedEntries: number; recentEntries: number };
  }> {
    const totalEntries = await CropKnowledgeBase.countDocuments();
    
    const regions = await CropKnowledgeBase.distinct('region');
    const soilTypes = await CropKnowledgeBase.distinct('soilType');
    
    const mostQueried = await CropKnowledgeBase.aggregate([
      { $group: { _id: '$region', totalQueries: { $sum: '$queryCount' } } },
      { $sort: { totalQueries: -1 } },
      { $limit: 10 },
      { $project: { region: '$_id', count: '$totalQueries', _id: 0 } }
    ]);
    
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const outdatedEntries = await CropKnowledgeBase.countDocuments({
      lastUpdated: { $lt: thirtyDaysAgo }
    });
    const recentEntries = await CropKnowledgeBase.countDocuments({
      lastUpdated: { $gte: thirtyDaysAgo }
    });
    
    return {
      totalEntries,
      regionsCovered: regions,
      soilTypesCovered: soilTypes,
      mostQueriedRegions: mostQueried,
      dataFreshness: { outdatedEntries, recentEntries }
    };
  }
}

export default CropRAGService;