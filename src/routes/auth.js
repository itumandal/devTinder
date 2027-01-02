const express = require("express");
const authRouter = express.Router();
const User = require("../models/user");
const { validateSignUpData } = require("../utils/validation");
const bcrypt = require("bcrypt");
const validator = require("validator");

//! This api is to handle singup page - we are using POST method to send data to the server.
authRouter.post("/signup", async (req, res) => {
  try {
    //! Step 1 - Validation of data
    validateSignUpData(req);
    const { firstName, lastName, emailId, password, gender } = req.body;

    //! step 2 - encrypt the pw
    const passwordHash = await bcrypt.hash(password, 10);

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
authRouter.post("/login", async (req, res) => {
  try {
    const { emailId, password } = req.body;
    if (!validator.isEmail(emailId)) {
      /** Never ever expose the correct data to user, coz attacker will know which field is not valid, always write generic error message */
      throw new Error("Invalid credentials!");
    }
    const user = await User.findOne({ emailId: emailId });
    if (!user) {
      throw new Error("EmailID is not present in DB!!!");
    }
    const isPasswordValid = await user.validatePassword(password);
    if (isPasswordValid) {
      //! create a jwt token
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
      throw new Error("Invalid Password credentials!");
    }
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

//! This api is for logout page
authRouter.post("/logout", async (req, res) => {
  try {
    // res.clearCookie("token");
    res.cookie("token", null, { expires: new Date(Date.now()) });
    res.send("Logout Successfull!!!!");
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

module.exports = authRouter;
