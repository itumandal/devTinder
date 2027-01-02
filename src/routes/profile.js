const express = require("express");
const profileRouter = express.Router();
const { userLoginAuth } = require("../middlewares/auth");

//! This api is to get user profile
profileRouter.get("/profile", userLoginAuth, async (req, res) => {
  try {
    const user = req.user; // user object is attached to the request in the userLoginAuth middleware
    res.send(user);
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

module.exports = profileRouter;
