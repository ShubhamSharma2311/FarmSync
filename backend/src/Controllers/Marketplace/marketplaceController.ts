import { Request, Response } from 'express';
import YieldListing from '../../models/Marketplace/YieldListing';
import MSPData from '../../models/Marketplace/MSPData';
import { redisClient } from '../../config/redis';

export const createYieldListing = async (req: Request, res: Response): Promise<void> => {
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

export const getYieldListings = async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      crop, 
      location, 
      minPrice, 
      maxPrice, 
      quality,
      organic 
    } = req.query;

    const filter: any = { status: 'available' };
    
    if (crop) filter.cropName = new RegExp(crop as string, 'i');
    if (minPrice || maxPrice) {
      filter.pricePerUnit = {};
      if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
    }
    if (quality) filter.quality = quality;
    if (organic === 'true') filter.organicCertified = true;

    const listings = await YieldListing.find(filter)
      .populate('farmerId', 'name phone location')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await YieldListing.countDocuments(filter);

    res.json({
      success: true,
      data: {
        listings,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });

  } catch (error) {
    console.error('Get yield listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching yield listings'
    });
  }
};

export const getMSPData = async (req: Request, res: Response): Promise<void> => {
  try {
    const { crop } = req.query;
    
    // Basic MSP data for common crops (for demo purposes)
    const basicMSPData = [
      { cropName: 'wheat', mspPrice: 2015, marketPrice: 2100, unit: 'quintal', state: 'all' },
      { cropName: 'rice', mspPrice: 1940, marketPrice: 2050, unit: 'quintal', state: 'all' },
      { cropName: 'cotton', mspPrice: 5726, marketPrice: 5900, unit: 'quintal', state: 'all' },
      { cropName: 'sugarcane', mspPrice: 290, marketPrice: 320, unit: 'quintal', state: 'all' },
      { cropName: 'maize', mspPrice: 1870, marketPrice: 1950, unit: 'quintal', state: 'all' },
      { cropName: 'soybean', mspPrice: 4300, marketPrice: 4450, unit: 'quintal', state: 'all' }
    ];

    let mspData = basicMSPData;
    
    // Filter by crop if specified
    if (crop) {
      mspData = basicMSPData.filter(item => 
        item.cropName.toLowerCase().includes((crop as string).toLowerCase())
      );
    }

    res.json({
      success: true,
      data: mspData,
      source: 'reference_data'
    });

  } catch (error) {
    console.error('Get MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching MSP data'
    });
  }
};

// Removed updateMSPData and getCropPriceTrends for simplicity

export const getFarmerListings = async (req: Request, res: Response): Promise<void> => {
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

export const updateYieldListing = async (req: Request, res: Response): Promise<void> => {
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

// Removed transaction functionality - farmers and consumers communicate via chat to settle deals