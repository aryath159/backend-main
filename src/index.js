/*
index.js initializes the environment , connects to database and starts the http server.
*/

// dotenv must be the first import so env vars exist before any other module reads them
import "dotenv/config";

import connectDB from "./db/index.js";
import { app } from "./app.js";


// this is the port on which it will accept incoming http connections.
const PORT = process.env.PORT || 8000;

// write saftey net here
// the app may be in broken state , so log and exit 
// process represents the current Node.js process.
// on() registers an event listener.
// "unhandledRejection" is the event name.
// The callback executes when Node.js emits that event.


/*
Important distinction

unhandledRejection does not mean every Promise rejection in your application.
It means Node.js detected a rejected Promise without an appropriate rejection handler 
attached within its unhandled-rejection tracking window.
A Promise rejection handled through .catch() or try/catch generally does not trigger this event.

*/
process.on("unhandledRejection" , (reason) =>{
    console.error("unhandled Rejection", reason) ;

    // terminate the nodejs process
    process.exit(1) ;
})

//Related to uncaught synchronous exceptions and certain escaped errors
process.on("uncaughtException" , (err)=>{
    console.log("unhandled exception" , err) ;
    process.exit(1) ;
})

/*
These process-level listeners are a last-resort safety mechanism,
not a replacement for normal error handling.

A production application should also have a process manager, 
such as PM2 or a container orchestrator, to restart the process when it exits unexpectedly.
*/


/*
The HTTP server should start accepting requests only after the database connection succeeds.
*/
connectDB()
  .then(() => {

    // This is where your backend actually starts accepting HTTP connections.

    // app.listen() creates http server , attaches your express application
    // as its request handler and starts listening on the specified port
    

    // app.listen() returns http server object
    const server = app.listen(PORT, () => {
      console.log(`Server is running at port ${PORT}`);
    });

    // handle server level errors
    server.on("error", (err) => {
      console.error("Server error: ", err);
      process.exit(1) ;
    });


  })
  .catch((err) => {
    console.error("MONGO DB connection failed: ", err);
    process.exit(1) ;
  });
