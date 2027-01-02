const express = require("express");
const requestRouter = express.Router();
const { userLoginAuth } = require("../middlewares/auth");

//! This api is to send connection request
requestRouter.post(
  "/sendConnectionRequest",
  userLoginAuth,
  async (req, res) => {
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
  },
);

module.exports = requestRouter;
