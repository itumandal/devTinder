const mongoose = require("mongoose");

const connectDB = async () => {
  await mongoose.connect(
    "mongodb+srv://itumandal22_db_user:ikumarimandal22dbuser@namastenodejs.ghns8tm.mongodb.net/devTinder",
  );
};

module.exports = { connectDB };
