const express = require("express");
const bcrypt = require("bcrypt");

const app = express();

const { connectDB } = require("./config/database");
const {
  adminAuth,
  userAuth,
  allowUpdates,
  userLoginAuth,
} = require("./middlewares/auth");
const User = require("./models/user");
const { validateSignUpData } = require("./utils/validation");
const validator = require("validator");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");

app.use(cookieParser()); //! this middleware is used to parse the cookies attached to the client request object. It will convert the cookie data into a JavaScript object and attach it to the req.cookies property.

/**
 * we are writing our api to connect with mongodb database and we are using mongoose lib to connect with mongodb database.
 */

app.use(express.json()); //! this middleware is used to parse the incoming request body in JSON format. It will convert the JSON data into a JavaScript object and attach it to the req.body property.

//! This api is to handle singup page - we are using POST method to send data to the server.
app.post("/signup", async (req, res) => {
  //! creating a new instance of the User model.
  // const userObj = {
  //   firstName: "Itu",
  //   lastName: "Kumari",
  //   emailId: "itu.kumari@example.com",
  //   password: "password123",
  //   age: 30,
  //   gender: "Female",
  // };
  try {
    //! Step 1 - Validation of data
    validateSignUpData(req);

    //! step 2 - encrypt the pw - install bcrypt lib
    const { firstName, lastName, emailId, password, gender } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    // console.log(passwordHash);

    // const user = new User(userObj);
    // const user = new User(req.body);
    const user = new User({
      firstName,
      lastName,
      emailId,
      password: passwordHash,
      gender,
    });
    await user.save();
    res.send("User signed up successfully");
  } catch (error) {
    // 1. Validation failed (bad email format, missing field, etc.)
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    // 2. Duplicate email, from the `unique` index
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    console.error("Error saving the user:", error.message);
    res.status(400).send("Error saving the user -" + error.message);
  }
});

//! This api is for login page
app.post("/login", async (req, res) => {
  try {
    const { emailId, password } = req.body;
    if (!validator.isEmail(emailId)) {
      // throw new Error("Email is not valid!");
      /** Never ever expose the correct data to user, coz attacker will know which field is not valid, always write generic error message */
      throw new Error("Invalid credentials!");
    }
    const user = await User.findOne({ emailId: emailId });
    if (!user) {
      throw new Error("EmailID is not present in DB!!!");
    }
    // const isPasswordValid = await bcrypt.compare(password, user.password);
    const isPasswordValid = await user.validatePassword(password);
    if (isPasswordValid) {
      //! create a jwt token
      // const token = await jwt.sign({ _id: user._id }, "secretkey", {
      //   expiresIn: "7d",
      // });
      // console.log("token", token);
      const token = await user.getJWTToken();
      //! add the token to cookie and send it to the client
      //! In prod always use httpOnly: true, secure: true, sameSite: "strict" - this will prevent XSS and CSRF attacks. In dev we can use secure: false coz we are using http not https.
      /*
      res.cookie("token", token, {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
      });
      */
      res.cookie("token", token, {
        expires: new Date(Date.now() + 7 * 24 * 3600000), // this will expire the cookie in 7 days
        httpOnly: true, // this will prevent the cookie from being accessed by client-side JavaScript
        secure: false, // this will ensure that the cookie is sent only over HTTPS
        sameSite: "strict", // this will prevent the cookie from being sent in cross-site requests
      });
      res.send("Login Successfull!!!!");
    } else {
      // throw new Error("Password is not correct...");
      throw new Error("Invalid Password credentials!");
    }
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

//! This api is to get user profile
app.get("/profile", userLoginAuth, async (req, res) => {
  try {
    const user = req.user; // user object is attached to the request in the userLoginAuth middleware
    res.send(user);
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

//! This api is to send connection request
app.post("/sendConnectionRequest", userLoginAuth, async (req, res) => {
  try {
    const user = req.user;
    res.send(
      user.firstName +
        " " +
        user.lastName +
        " - has sent the Connection request!!!",
    );
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

//! get user by emailId
app.get("/users", async (req, res) => {
  const userEmailId = req.body.emailId;
  try {
    const users = await User.find({ emailId: userEmailId });
    // const users = await User.findOne({ emailId: userEmailId });
    if (!users || users.length === 0) {
      return res.status(404).send("No users found with the provided emailId");
    }
    res.send(users);
  } catch (error) {
    res.status(400).send("Something went wrong");
  }
});

//! Feed api - get all users from db
app.get("/feed", async (req, res) => {
  try {
    const users = await User.find({});
    res.send(users);
  } catch (error) {
    res.status(400).send("Something went wrong");
  }
});

//! delete api
app.delete("/users", async (req, res) => {
  const userId = req.body.userId;
  try {
    const deletedUser = await User.findByIdAndDelete(userId);
    if (!deletedUser) {
      return res.status(404).send("User not found");
    }
    res.send("User deleted successfully");
  } catch (error) {
    res.status(400).send("Something went wrong");
  }
});

//! Update a data of the users
/*
app.patch("/users", adminAuth, async (req, res) => {
  const userId = req.body.userId;
  const data = req.body;
  try {
    const ALLOWED_UPDATES = [
      "userId",
      "lastName",
      "age",
      "gender",
      "photoUrl",
      "about",
      "skills",
    ];
    const isUpdateAllowed = Object.keys(data).every((k) =>
      ALLOWED_UPDATES.includes(k),
    );
    if (!isUpdateAllowed) {
      throw new Error("Update not allowed!!!");
    }
    const updatedUser = await User.findByIdAndUpdate({ _id: userId }, data, {
      runValidators: true, // this will run the validators defined in the schema while updating the data
    });
    if (!updatedUser) {
      return res.status(404).send("User not found");
    }
    res.send("User updated successfully");
  } catch (error) {
    res.status(400).send("Something went wrong " + error.message);
  }
});
*/

const USER_ALLOWED_UPDATES = [
  "userId",
  "lastName",
  "age",
  "gender",
  "photoUrl",
  "about",
  "skills",
];

app.patch(
  "/users/:userId",
  adminAuth, // 1. is the caller an admin?
  allowUpdates(USER_ALLOWED_UPDATES), // 2. are these fields allowed?
  async (req, res) => {
    // 3. do the update

    const userId = req.params?.userId;
    const data = req.body;

    try {
      const updatedUser = await User.findByIdAndUpdate(userId, data, {
        new: true, // return the updated document
        runValidators: true, // run schema validators on update
      });

      if (!updatedUser) {
        return res.status(404).send("User not found");
      }

      res.send("User updated successfully");
    } catch (error) {
      res.status(400).send("Something went wrong: " + error.message);
    }
  },
);

// to handle incoming requests
// use('route',this arrow fn is known as route handlers/middleware)

app.use(
  "/user",
  (req, res, next) => {
    //! this arrow fn is known as route handler/middleware, it will be executed when the request is made to the /user route. The req object contains information about the incoming request and the res object is used to send a response back to the client.
    // console.log("Response 1");
    //! this will pass the control to the next route handler, if we don't call next() here, the second route handler will not be executed. but we will get error coz we are sending response in the first route handler and we cannot send multiple responses for a single request. So, we need to remove the res.send() from the first route handler if we want to send a response in the second route handler.
    // next();
    res.send("Hello from the user route 1");
    next(); // only call next() if you want to execute the next route handler. If you don't call next(), the next route handler will not be executed.
  },
  (req, res) => {
    //! there can be multiple route handlers - route handlers chaining will only work if we call next() in the previous route handler. If we don't call next() in the previous route handler, the next route handler will not be executed.
    //! we cannot send multiple responses for a single request endpoint, so if we send a response in the first route handler, the second route handler will not be executed. If we want to execute the second route handler, we need to call the next() function in the first route handler. even if we call next() in the first route handler, we cannot send a response in the second route handler because the response has already been sent in the first route handler. So, we need to remove the res.send() from the first route handler if we want to send a response in the second route handler.
    // console.log("Response 2");
    res.send("Hello from the user route 2");
  },
);

//! there is one more way to define multiple route handlers.
app.use("/profile", (req, res, next) => {
  next();
});

app.use("/profile", (req, res, next) => {
  res.send("Hello from the profile Itu's route");
});

/**
 * app.all("/user") → /user/profile usually not matched - Normally matches the specified route pattern rather than acting as a prefix.
 * app.use("/user") → /user/profile can be matched
 */

//! Handle auth middleware for all routes starting with /admin - app.use() will work for all HTTP methods(GET,POST,PUT,DELETE) and all the routes that start with /admin.

/*
app.use("/admin", (req, res, next) => {
  console.log("Admin auth is getting checked...");
  const token = "admin-token";
  const isAdminAuthorized = token === "admin-token";
  if (!isAdminAuthorized) {
    res.status(401).send("Unauthorized request");
  } else {
    next();
  }
});
*/

app.use("/admin", adminAuth);

app.get("/userProfile/login", (req, res) => {
  res.send("User login successful");
});

app.use("/userProfile", userAuth, (req, res) => {
  res.send("Hello from the user profile route");
});

app.use("/admin/getAllData", (req, res) => {
  res.send("All Data Sent to the admin");
});

app.use("/admin/DeleteUser", (req, res) => {
  res.send("User deleted successfully");
});

//! Handle Error Middleware - Error handling middleware is defined after all the other route handlers and middleware. It takes four arguments: (err, req, res, next). The err argument is the error object that was thrown in the previous middleware or route handler. The req and res arguments are the same as in the other middleware and route handlers. The next argument is a function that can be called to pass control to the next error handling middleware. If we don't call next() in the error handling middleware, the request will be terminated and no further middleware or route handlers will be executed.
//! remember that to define error - it goes (err, req, res, next) and not (req, res, next, err) - the order matters.
//! proper way of handling error is try and catch block, but always keep "/" - wild route at last so it will handle error gracefully

app.get("/getUserData", (req, res) => {
  // Simulating an error
  try {
    // handle some logic that might throw an error
    throw new Error("Simulated error while fetching user data");
  } catch (err) {
    res.status(500).send("some error contact support");
  }
  // throw new Error("Simulated error while fetching user data");
  // res.status(500).send("some error contact support");
});

app.use("/", (err, req, res, next) => {
  if (err) {
    console.error("Error occurred:", err.message);
    res.status(500).send("Internal Server Error");
  }
});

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

//! exploring route handlers with regex patterns - /a{b}c  or /ab?c will match /ac and /abc but not /abbc or /abbbc, here 'b' is optional and can occur 0 or 1 times. Similarly, /ab+c will match /abc, /abbc, /abbbc but not /ac, here 'b' is mandatory and can occur 1 or more times.
// app.get("/a{b}c", (req, res) => {
//   res.send("Hello from the user route");
// });

//! exploring route handlers with regex patterns - /ab*cd will match It matches any URL beginning with /ab and having at least one character afterward, including:/abc,/abcd, /abbcd, /abbbcd, /abXYZcd, /ab/foo/cd
// app.get("/ab*cd", (req, res) => {
//   res.send("Hello from the Itu route");
// });

//! exploring route handlers with regex patterns - /a{bc}d will match It matches /ad , /abcd; The bc inside {} is optional, so it can occur zero or one time. It does not match: /abd , /abccd

// ! we can also write regex patterns in the route handlers using regex literals. For example, /a will match /a, /ab, /abc, /abcd, /cab etc.

// app.get("/a{bc}d", (req, res) => {
//   res.send("Hello from the Itu route");
// });

//! we can also use dynamic route parameters in the route handlers. For example, /user/:id will match /user/1, /user/2, /user/abc etc. The value of the dynamic parameter can be accessed using req.params.id

// app.get("/user{}/:userId", (req, res) => {
//   const userId = req.params.userId;
//   console.log("check only params", req.params);
//   console.log(`Received request for user ID: ${userId}`);
//   res.send(`Hello from the user route for ID: ${userId}`);
// });

//! This will match only GET requests to /user route
/*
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
*/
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
