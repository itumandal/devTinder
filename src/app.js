const express = require("express");
const { connectDB } = require("./config/database");
const app = express();
const cookieParser = require("cookie-parser");

app.use(cookieParser()); //! this middleware is used to parse the cookies attached to the client request object. It will convert the cookie data into a JavaScript object and attach it to the req.cookies property.

app.use(express.json()); //! this middleware is used to parse the incoming request body in JSON format. It will convert the JSON data into a JavaScript object and attach it to the req.body property.

const authRouter = require("./routes/auth");
const profileRouter = require("./routes/profile");
const requestRouter = require("./routes/requests");

app.use("/", authRouter);
app.use("/", profileRouter);
app.use("/", requestRouter);

connectDB()
  .then(() => {
    console.log("MongoDB connected successfully");
    app.listen(7777, () => {
      console.log("Server is running on port 7777");
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });
