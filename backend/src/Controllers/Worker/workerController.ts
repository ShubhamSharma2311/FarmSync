import { Request, Response } from 'express';
import Worker from '../../models/WorkerModel';

interface WorkerAuthRequest extends Request {
  worker?: {
    workerId: string;
    email: string;
  };
}

export class WorkerController {
  
  // Complete/Update Worker Profile
  static updateProfile = async (req: WorkerAuthRequest, res: Response) => {
    try {
      const workerId = req.worker?.workerId;
      const { 
        fullName, 
        location, 
        workType, 
        specialization, 
        dailyRate 
      } = req.body;

      const worker = await Worker.findById(workerId);
      if (!worker) {
        return res.status(404).json({
          success: false,
          message: 'Worker not found'
        });
      }

      // Update profile
      if (fullName) worker.fullName = fullName;
      if (location) {
        worker.location = {
          latitude: location.latitude || 0,
          longitude: location.longitude || 0,
          address: location.address || ''
        };
      }
      if (workType) worker.workType = workType;
      if (specialization) worker.specialization = specialization;
      if (dailyRate) worker.dailyRate = dailyRate;

      await worker.save();

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          workerId: worker._id,
          fullName: worker.fullName,
          location: worker.location,
          workType: worker.workType,
          specialization: worker.specialization,
          dailyRate: worker.dailyRate,
          isAvailable: worker.isAvailable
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



  // Update Availability
  static updateAvailability = async (req: WorkerAuthRequest, res: Response) => {
    try {
      const workerId = req.worker?.workerId;
      const { isAvailable } = req.body;

      const worker = await Worker.findById(workerId);
      if (!worker) {
        return res.status(404).json({
          success: false,
          message: 'Worker not found'
        });
      }

      worker.isAvailable = isAvailable;
      await worker.save();

      res.json({
        success: true,
        message: 'Availability updated successfully',
        data: {
          isAvailable: worker.isAvailable
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to update availability',
        error: error.message
      });
    }
  };

  // Get Available Workers (for farmers to see)
  static getAvailableWorkers = async (req: Request, res: Response) => {
    try {
      const { workType, specialization, latitude, longitude } = req.query;

      let filter: any = { isAvailable: true };

      if (workType) filter.workType = workType;
      if (specialization) filter.specialization = specialization;

      const workers = await Worker.find(filter)
        .select('-password -email')
        .limit(20);

      res.json({
        success: true,
        message: 'Available workers retrieved successfully',
        data: workers
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to get available workers',
        error: error.message
      });
    }
  };
}