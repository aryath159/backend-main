/*
This file is the main entry point for configuring backend appication.

If user sends this - POST /api/v1/users/register
  we need to answer following questions - 

  who checks weather the request contains json ?
  who checks weather this request comes from allowed frontend  ?
  who identifies this request belongs to user-related functionality ?
  If something goes wrong , who sends appropirate error response ?

*/

// express is a nodejs framwork which helps us to build http servers and apis
import express from "express";



import cors from "cors";

// parses cookie headers into convenient js objects
import cookieParser from "cookie-parser";

// custom error class
import { ApiError } from "./utils/ApiError.js";

/*
creates an express application instance .
Through app we register middleware (app.use()), register routes , configure erro handler ,
eventualy export the configured appication
*/
const app = express();

// CORS_ORIGIN can hold several origins separated by commas
// allowed origins contains a clean array of permitted frontend origins 
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// configuring and injecting our cors middleware
app.use(
  cors({
    // origin tells which origins are allowed to interact with backend
    origin: allowedOrigins,


    credentials: true,
  })
);

// configurations

app.use(express.json({ limit: "16kb" }));
// this middleware parses incoming request which has content : application/json
// without this middleware - we will not have access to req.body
// if incoming json body exceeds this limit -then express rejects it with
// payload-to-large-error
// The limit provides a basic protection against oversized request bodies.


app.use(express.urlencoded({ extended: true, limit: "16kb" }));
// parser miiddleware 
// not every frontend request has json
// traditional html forms commly send data using - application/x-www-form-urlencoded
// ex - username=abc&password=123456 
// this midddleware parses such req and makes it available through req.body
// exteded true means - it can handle nested objects as well

app.use(cookieParser());
// cookieParses only parses cookie 
// after succseeful login - backend sends back the token info in cookie
// on subsequent req the browser can send back the cookie 
//cookie pareses makes this token availble through req.cookies.accessToken




// importing route modules 
import healthcheckRouter from "./routes/healthcheck.routes.js";
import userRouter from "./routes/user.routes.js";
import videoRouter from "./routes/video.route.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import likeRouter from "./routes/like.routes.js";
import commentRouter from "./routes/comment.routes.js";
import subscriptionRouter from "./routes/subscription.routes.js";
import tweetRouter from "./routes/tweet.routes.js";
import playlistRouter from "./routes/playlist.routes.js";

// Registers the routes 
// here we are mounting routers as middleware

// ex - this req has comed - "/api/v1/users/........"
// path prefix mathing will happen - and orutes this user router

app.use("/api/v1/healthcheck", healthcheckRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/likes", likeRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);
app.use("/api/v1/tweets", tweetRouter);
app.use("/api/v1/playlists", playlistRouter);


// express excutes middleware in registration order 
// req reaches here , if it does not matches any route 
// unknown route -> 404

// normally next means continue to next middleware - 
// but next(error) means something went wrong - skip normal middleware
// and directly jump to error handling middleware 
// error handling middleware is recognized by 4 arguments 
// in its callback

app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// central error handler: every thrown ApiError ends up here as JSON
// (without this Express would send an HTML stack trace)
// eslint-disable-next-line no-unused-vars

// Notice - only this has 4 arguments in its callback
app.use((err, req, res, next) => {

  let statusCode = err.statusCode || 500;
  let message = err.message || "Something went wrong";

  if (err.name === "MulterError") {
    statusCode = 400;
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate value: that record already exists";
  }

 
  console.error("The following error occured :\n" , err);
  

  res
  .status(statusCode)
  .json({
    statusCode,
    data: null,
    message,
    success: false,
    errors: err.errors || [],
  });
  
});


// export the configured express application
export { app };
