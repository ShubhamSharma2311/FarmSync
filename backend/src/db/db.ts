import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

export async function ConnectDB(): Promise<void>{
    try {
        const connect = await mongoose.connect(process.env.DATABASE_URL as string);

        console.log("database connected sucessfully");
        
    } catch (error) {
        
    }
}
    


