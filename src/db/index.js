import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";




const connectDB = async () => {
  try {
    const connectionInstance = await mongoose.connect(
      process.env.MONGODB_URI,
      { dbName: DB_NAME }
    );
    
    console.log(
      `\nMongoDB connected !! DB host: ${connectionInstance.connection.host}`
    );
    
    // console.log("connectionInsatance object : ") ;
    // console.log(connectionInstance.connection)
    
  } catch (error) {
    console.log("MONGODB connection error: ", error);
    throw error ;
  }
};

mongoose.connection.on("error" , (err)=>{
  console.error("MongoDb error" , err)
})

mongoose.connection.on("disconnected" , ()=>{
  console.warn("mongodb disconnected") ;
})

mongoose.connection.on("reconnected" , () => {
  console.log("MongoDB reconnected") ;
})

/*
Mongoose and the MongoDB driver have their own connection-management and reconnection mechanisms.
You generally don't need to manually call connectDB() every time a disconnection event occurs. 
*/

export default connectDB;
