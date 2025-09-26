import { Request, Response } from 'express';
import Buyer from '../../models/BuyerModel';

interface BuyerAuthRequest extends Request {
  buyer?: {
    buyerId: string;
    email: string;
  };
}

export class BuyerController {
  
  // Update Buyer Profile
  static updateProfile = async (req: BuyerAuthRequest, res: Response) => {
    try {
      const buyerId = req.buyer?.buyerId;
      const { fullName, contactNumber, address, preferences } = req.body;

      const buyer = await Buyer.findById(buyerId);
      if (!buyer) {
        return res.status(404).json({
          success: false,
          message: 'Buyer not found'
        });
      }

      // Update profile
      if (fullName) buyer.fullName = fullName;
      if (contactNumber) buyer.contactNumber = contactNumber;
      if (address) buyer.address = { ...buyer.address, ...address };
      if (preferences) buyer.preferences = { ...buyer.preferences, ...preferences };

      await buyer.save();

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          buyerId: buyer._id,
          fullName: buyer.fullName,
          contactNumber: buyer.contactNumber,
          address: buyer.address,
          preferences: buyer.preferences
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: error.message
      });
    }
  };

  // Get Available Products for Buyers
  static getAvailableProducts = async (req: BuyerAuthRequest, res: Response) => {
    try {
      const { cropName, location, minPrice, maxPrice, quality, page = 1, limit = 10 } = req.query;

      // Import YieldListing model
      const { default: YieldListing } = await import('../../models/Marketplace/YieldListing');

      let filter: any = { status: 'available' };

      if (cropName) filter.cropName = { $regex: cropName, $options: 'i' };
      if (quality) filter.quality = quality;
      if (minPrice || maxPrice) {
        filter.pricePerUnit = {};
        if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
        if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
      }
      if (location) {
        filter.$or = [
          { 'location.state': { $regex: location, $options: 'i' } },
          { 'location.district': { $regex: location, $options: 'i' } }
        ];
      }

      const products = await YieldListing.find(filter)
        .populate('farmerId', 'fullName email contactNumber location')
        .sort({ createdAt: -1 })
        .limit(Number(limit) * 1)
        .skip((Number(page) - 1) * Number(limit));

      const totalProducts = await YieldListing.countDocuments(filter);

      res.json({
        success: true,
        message: 'Products retrieved successfully',
        data: {
          products,
          totalProducts,
          currentPage: Number(page),
          totalPages: Math.ceil(totalProducts / Number(limit))
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to get products',
        error: error.message
      });
    }
  };

  // Get Product Details
  static getProductDetails = async (req: Request, res: Response) => {
    try {
      const { productId } = req.params;

      // Import YieldListing model
      const { default: YieldListing } = await import('../../models/Marketplace/YieldListing');

      const product = await YieldListing.findById(productId)
        .populate('farmerId', 'fullName email contactNumber location address');

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      // Increment views
      product.views = product.views + 1;
      await product.save();

      res.json({
        success: true,
        message: 'Product details retrieved successfully',
        data: product
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to get product details',
        error: error.message
      });
    }
  };

  // Search Products
  static searchProducts = async (req: Request, res: Response) => {
    try {
      const { query, page = 1, limit = 10 } = req.query;

      if (!query) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      // Import YieldListing model
      const { default: YieldListing } = await import('../../models/Marketplace/YieldListing');

      const searchFilter = {
        status: 'available',
        $or: [
          { cropName: { $regex: query, $options: 'i' } },
          { variety: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { 'location.state': { $regex: query, $options: 'i' } },
          { 'location.district': { $regex: query, $options: 'i' } }
        ]
      };

      const products = await YieldListing.find(searchFilter)
        .populate('farmerId', 'fullName contactNumber location')
        .sort({ createdAt: -1 })
        .limit(Number(limit) * 1)
        .skip((Number(page) - 1) * Number(limit));

      const totalProducts = await YieldListing.countDocuments(searchFilter);

      res.json({
        success: true,
        message: 'Search results retrieved successfully',
        data: {
          products,
          totalProducts,
          currentPage: Number(page),
          totalPages: Math.ceil(totalProducts / Number(limit)),
          searchQuery: query
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Search failed',
        error: error.message
      });
    }
  };
}