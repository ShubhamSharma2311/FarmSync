import express from 'express';
import cookieParser from 'cookie-parser';
import AuthRouter from './Routes/AuthRoutes';
const app = express();

const PORT = process.env.PORT || 3000 ;

app.use(cookieParser());
app.use(express.json());

app.use('/api/auth' , AuthRouter);

function StartServer(){
    app.listen(PORT , ()=>{
        console.log(`Server is running on port ${PORT}`);
    })
}

StartServer();