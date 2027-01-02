const express = require("express");
const profileRouter = express.Router();
const { userLoginAuth, allowUpdates } = require("../middlewares/auth");
const bcrypt = require("bcrypt");
const User = require("../models/user");
const validator = require("validator");

//! This api is to get user profile
profileRouter.get("/profile/view", userLoginAuth, async (req, res) => {
  try {
    const user = req.user; // user object is attached to the request in the userLoginAuth middleware
    res.send(user);
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

const USER_ALLOWED_UPDATES = [
  "firstName",
  "lastName",
  "age",
  "gender",
  "photoUrl",
  "about",
  "skills",
];

//! This api is to update user profile
profileRouter.patch(
  "/profile/edit",
  userLoginAuth,
  allowUpdates(USER_ALLOWED_UPDATES),
  async (req, res) => {
    try {
      const loggedInUser = req.user;
      if (req.body.age && typeof req.body.age !== "number") {
        return res.status(400).send("Age must be a number");
      }
      Object.keys(req.body).forEach((key) => {
        loggedInUser[key] = req.body[key];
      });
      await loggedInUser.save();
      res.json({ message: "Profile updated successfully", user: loggedInUser });
    } catch (error) {
      res.status(400).send("Error : " + error.message);
    }
  },
);

//! This api is for forgot password api for user
profileRouter.patch(
  "/profile/updatePassword",
  userLoginAuth,
  async (req, res) => {
    try {
      const { emailId, password } = req.body;
      const user = await User.findOne({ emailId });
      if (!user) {
        return res.status(404).send("User not found");
      }
      //! check whether my pw from req.body is strong or not using validator.isStrongPassword() method
      if (!validator.isStrongPassword(password)) {
        throw new Error("Please enter a strong password!");
      }
      //! generate a new password and encrypt it and save it to the user object
      user.password = await bcrypt.hash(password, 10);
      await user.save();

      res.json({ message: "Password reset successfully", password });
    } catch (error) {
      res.status(400).send("Error : " + error.message);
    }
  },
);

module.exports = profileRouter;
