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

module.exports = { adminAuth, userAuth };
