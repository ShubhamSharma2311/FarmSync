import { Response } from 'express';
import { AuthRequest } from '../../middlewares/Authmiddleware';
import YieldListing from '../../models/Marketplace/YieldListing';
import MSPData from '../../models/Marketplace/MSPData';
import { redisClient } from '../../config/redis';
import MSPService from '../../services/mspService';

export const createYieldListing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const farmerId = req.user?.userId;
    const listingData = {
      ...req.body,
      farmerId
    };

    const yieldListing = new YieldListing(listingData);
    await yieldListing.save();

    res.status(201).json({
      success: true,
      message: 'Yield listing created successfully',
      data: yieldListing
    });

  } catch (error) {
    console.error('Create yield listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating yield listing',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const getYieldListings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      crop, 
      state,
      district,
      minPrice, 
      maxPrice, 
      quality,
      organic,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    console.log(`📋 Fetching yield listings with filters:`, { crop, state, district, minPrice, maxPrice, quality, organic });

    const filter: any = { status: 'available' };
    
    // Crop filter
    if (crop) {
      filter.cropName = new RegExp(crop as string, 'i');
    }
    
    // Location filters
    if (state) {
      filter['location.state'] = new RegExp(state as string, 'i');
    }
    if (district) {
      filter['location.district'] = new RegExp(district as string, 'i');
    }
    
    // Price range filter
    if (minPrice || maxPrice) {
      filter.pricePerUnit = {};
      if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
    }
    
    // Quality filters
    if (quality) filter.quality = quality;
    if (organic === 'true') filter.organicCertified = true;

    // Sorting
    const sort: any = {};
    if (sortBy === 'price') {
      sort.pricePerUnit = sortOrder === 'asc' ? 1 : -1;
    } else if (sortBy === 'quantity') {
      sort.quantity = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort.createdAt = sortOrder === 'asc' ? 1 : -1;
    }

    const listings = await YieldListing.find(filter)
      .populate('farmerId', 'name phone email')
      .sort(sort)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await YieldListing.countDocuments(filter);

    console.log(`✅ Found ${listings.length} listings out of ${total} total`);

    res.json({
      success: true,
      data: {
        listings,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        },
        filters: {
          crop, state, district, minPrice, maxPrice, quality, organic
        }
      }
    });

  } catch (error) {
    console.error('❌ Get yield listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching yield listings',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const getMSPData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Get crop from URL params (for /crop/:cropName route) or query params (for general route)
    const cropFromParams = req.params.cropName;
    const { crop, state, season } = req.query;
    const targetCrop = cropFromParams || crop;
    
    console.log(`📊 Fetching real MSP data from Government API...`);
    console.log(`🔍 Filters - Crop: ${targetCrop}, State: ${state}, Season: ${season}`);
    console.log(`📍 Crop source: ${cropFromParams ? 'URL params' : 'query params'}`);
    
    // Use MSP service to get real government data
    const mspService = MSPService.getInstance();
    const mspData = await mspService.getMSPData(
      targetCrop as string, 
      state as string, 
      season as string
    );

    // Determine data source and message
    let message = targetCrop 
      ? `Found ${mspData.length} MSP records for ${targetCrop} from Government API`
      : `Found ${mspData.length} MSP records from Government API`;
    let dataInfo = '';
    
    if (mspData.length > 0) {
      const firstRecord = mspData[0];
      if (firstRecord.source === 'ogd_msp') {
        message = targetCrop 
          ? `Found ${mspData.length} government procurement records for ${targetCrop} from OGD (data.gov.in)`
          : `Found ${mspData.length} government procurement records from OGD (data.gov.in)`;
        dataInfo = 'Real government data showing MSP procurement quantities by crop and year from official operations.';
      }
      if (firstRecord.source === 'ogd_msp_2023_24') {
        message = targetCrop 
          ? `Found ${mspData.length} MSP price records for ${targetCrop} (2023-24 season)`
          : `Found ${mspData.length} MSP price records (2023-24 season)`;
        dataInfo = 'Real MSP prices from Government of India for 2023-24 season.';
      }
    }

    res.json({
      success: true,
      data: mspData,
      message,
      dataInfo,
      filters: { crop, state, season },
      source: mspData.length > 0 ? mspData[0].source || 'government_api' : 'no_data',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Get MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching MSP data from Government API',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const getBulkMSPData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🚀 Bulk MSP data request - fetching comprehensive dataset...');
    
    const mspService = MSPService.getInstance();
    const bulkData = await mspService.getBulkMSPData();
    
    // Group data by different categories for better insights
    const stats = {
      totalRecords: bulkData.length,
      uniqueCrops: [...new Set(bulkData.map(d => d.cropName))].length,
      uniqueStates: [...new Set(bulkData.map(d => d.state))].length,
      avgMSPPrice: Math.round(bulkData.reduce((sum, d) => sum + (d.mspPrice || 0), 0) / bulkData.length),
      cropBreakdown: bulkData.reduce((acc, d) => {
        acc[d.cropName] = (acc[d.cropName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      stateBreakdown: bulkData.reduce((acc, d) => {
        acc[d.state] = (acc[d.state] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };

    res.json({
      success: true,
      data: bulkData,
      statistics: stats,
      message: `Retrieved comprehensive MSP dataset with ${bulkData.length} records`,
      source: 'comprehensive_government_sources',
      timestamp: new Date().toISOString(),
      dataInfo: {
        crops: Object.keys(stats.cropBreakdown).sort(),
        states: Object.keys(stats.stateBreakdown).sort(),
        priceRange: {
          min: Math.min(...bulkData.map(d => d.mspPrice || 0)),
          max: Math.max(...bulkData.map(d => d.mspPrice || 0)),
          avg: stats.avgMSPPrice
        }
      }
    });

  } catch (error) {
    console.error('❌ Get bulk MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bulk MSP data',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const updateMSPData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔄 Manual MSP data update requested from Government API');
    
    // Use MSP service to update database with fresh government data
    const mspService = MSPService.getInstance();
    const result = await mspService.updateMSPDatabase();
    
    res.json({
      success: true,
      message: 'MSP data updated successfully from Government API',
      data: {
        updated: result.updated,
        errors: result.errors,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Update MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating MSP data from Government API',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

// Get MSP service health status
export const getMSPStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔍 Checking MSP service status...');
    
    const mspService = MSPService.getInstance();
    const status = await mspService.testGovernmentAPIConnectivity();
    
    res.json({
      success: true,
      message: 'MSP service status retrieved',
      status: status.status,
      details: status.details,
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    console.error('MSP status check error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check MSP service status',
      error: error.message
    });
  }
};

// Removed updateMSPData and getCropPriceTrends for simplicity

export const getFarmerListings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const farmerId = req.user?.userId;
    
    const listings = await YieldListing.find({ farmerId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: listings
    });

  } catch (error) {
    console.error('Get farmer listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching farmer listings'
    });
  }
};

export const updateYieldListing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const farmerId = req.user?.userId;

    const listing = await YieldListing.findOne({ _id: id, farmerId });
    
    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Yield listing not found or access denied'
      });
      return;
    }

    Object.assign(listing, req.body);
    await listing.save();

    res.json({
      success: true,
      message: 'Yield listing updated successfully',
      data: listing
    });

  } catch (error) {
    console.error('Update yield listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating yield listing'
    });
  }
};

export const viewYieldListing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    console.log(`👀 User ${userId} viewing listing ${id}`);

    const listing = await YieldListing.findById(id)
      .populate('farmerId', 'name phone email location');

    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Yield listing not found'
      });
      return;
    }

    // Increment view count (only if not the owner)
    if (listing.farmerId.toString() !== userId) {
      listing.views += 1;
      await listing.save();
    }

    res.json({
      success: true,
      data: listing
    });

  } catch (error) {
    console.error('❌ Get yield listing details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching listing details',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const incrementContactCount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    console.log(`📞 User ${userId} contacted farmer for listing ${id}`);

    const listing = await YieldListing.findById(id);

    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Yield listing not found'
      });
      return;
    }

    // Increment contact count (only if not the owner)
    if (listing.farmerId.toString() !== userId) {
      listing.contactCount += 1;
      await listing.save();
    }

    res.json({
      success: true,
      message: 'Contact recorded successfully'
    });

  } catch (error) {
    console.error('❌ Increment contact count error:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording contact',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

// Test Government API Connectivity
export const testGovernmentAPIs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔍 Testing Government API Connectivity...');
    
    const mspService = MSPService.getInstance();
    const connectivityTest = await mspService.testGovernmentAPIConnectivity();
    
    res.json({
      success: true,
      message: 'Government API connectivity test completed',
      data: connectivityTest,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Government API test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing government APIs',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};