import { Request, Response } from 'express';
import { z } from 'zod';
import Farmer from '../models/AuthModel';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const registerSchema = z.object({
    email: z.string().email(),
    name: z.string().min(2).max(100),
    password: z.string().min(6).max(100)
});

export async function register(req: Request, res: Response) :Promise<void> {
    const result = registerSchema.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            message : "Invalid request data",
        });
        return;
    }

    const {email , name , password} = result.data;
    const existingUser = await Farmer.findOne({email});

    if(existingUser){
        res.status(400).json({
            message : "User already exists",
        });
        return;
    }

    const hashedPassword = await bcrypt.hash(password , 10);

    const newFarmer = await Farmer.create({
        email,
        name,
        password :hashedPassword
    });

 const token =  jwt.sign({id : newFarmer._id} , process.env.JWT_SECRET || "default_secret");
 
 res.cookie("token" , token , {
    httpOnly : true, 
 } );

 res.status(201).json({
    message : "User registered successfully",
 });
}

const loginSchema = z.object({
    email : z.string().email({pattern : z.regexes.email}),
    password : z.string().min(6).max(100)
}); 


export async function login (req: Request, res: Response) :Promise<void> {
    const result = loginSchema.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            message : "Invalid request data",
        });
        return;
    }
    const {email , password} = result.data;
    const existingUser = await Farmer.findOne({email});
    if(!existingUser){
        res.status(401).json({
            message : "Invalid email or password",
        });
        return;
    }

    const isPasswordValid = await bcrypt.compare(password , existingUser.password);
    if(!isPasswordValid){
        res.status(401).json({
            message : "Invalid email or password",
        });
        return;
    }

    const token = jwt.sign({id : existingUser._id} , process.env.JWT_SECRET || "default_secret");
    res.cookie("token" , token , {
        httpOnly : true,
    });

    res.status(200).json({
        message : "User logged in successfully",
    });
}

export async function logout (req: Request, res: Response) :Promise<void> {
    res.clearCookie("token");
    res.status(200).json({
        message : "User logged out successfully",
    });
}

