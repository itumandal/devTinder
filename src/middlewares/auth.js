const jwt = require("jsonwebtoken");
const User = require("../models/user");

const adminAuth = (req, res, next) => {
  console.log("Admin auth is getting checked...");
  // req.body.token
  const token = "admin-token";
  const isAdminAuthorized = token === "admin-token";
  if (!isAdminAuthorized) {
    res.status(401).send("Unauthorized request");
  } else {
    next();
  }
};

const userAuth = (req, res, next) => {
  console.log("User auth is getting checked...");
  // req.body.token
  const token = "user-token";
  const isUserAuthorized = token === "user-token";
  if (!isUserAuthorized) {
    res.status(401).send("Unauthorized request");
  } else {
    next();
  }
};

const allowUpdates = (allowedFields) => (req, res, next) => {
  const updates = Object.keys(req.body);

  if (updates.length === 0) {
    return res.status(400).send("No fields provided to update");
  }

  const invalidFields = updates.filter((key) => !allowedFields.includes(key));

  if (invalidFields.length > 0) {
    return res.status(400).json({
      message: "Update not allowed",
      invalidFields,
    });
  }

  next(); // all fields are allowed, so go to the next handler
};

const userLoginAuth = async (req, res, next) => {
  try {
    const { token } = req.cookies;
    if (!token) {
      throw new Error("Token is not present in the cookie");
    }
    //! validate the token using jwt.verify() method - it will throw an error if the token is invalid or expired
    const decodeTokenData = await jwt.verify(token, "secretkey", {
      expiresIn: "1h",
    });
    const { _id } = decodeTokenData;
    const user = await User.findById(_id);
    if (!user) {
      throw new Error("User not found");
    }
    req.user = user; // attach the user object to the request for further use in the route handler
    next(); // user is authenticated, proceed to the next middleware or route handler
  } catch (error) {
    res.status(400).send("Unauthorized request " + error.message);
  }
};

module.exports = { adminAuth, userAuth, allowUpdates, userLoginAuth };
