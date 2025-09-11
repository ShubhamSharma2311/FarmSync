import mongoose from "mongoose";

const farmerSchema = new mongoose.Schema({
    email: {
        type : String,
        required : true,
        unique : true,
        lowercase : true,
        
    },
    name : {
        type : String,
        required : true,
    },
    password : {
        type : String,
        required : true,
    }
});

const Farmer = mongoose.model('Farmer', farmerSchema);
export default Farmer;