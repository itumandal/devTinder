const express = require("express");

const app = express();

// to handle incoming requests
// use('route handlers',this arrow fn is known as req handlers )

/*
//! this will match all the HTTP methods(GET,POST,PUT,DELETE) and all the routes that start with /test
app.use("/test", (req, res) => {
  res.send("Hello from the server!!!");
});

app.use("/hello", (req, res) => {
  res.send("Hello hello hello!!!");
});

app.use("/", (req, res) => {
  res.send("Hello from the dashboard");
});

*/

//! In node js the orders matters in which the routes are defined. The first matching route will be executed and the rest will be ignored. So, if you define a route that matches all requests before a specific route, the specific route will never be reached.

// app.use("/user", (req, res) => {
//   res.send("Hello from the user route");
// });

//! This will match only GET requests to /user route
app.get("/user", (req, res) => {
  res.send({
    firstName: "John",
    lastName: "Doe",
  });
});

app.post("/user", (req, res) => {
  console.log("POST request received at /user");
  res.send({
    firstName: "Jane",
    lastName: "Smith",
  });
});

app.delete("/user", (req, res) => {
  res.send({
    message: "User deleted successfully",
  });
});

app.listen(7777, () => {
  console.log("Server is running on port 7777");
});
// console.log("starting app.js");
