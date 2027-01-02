const mongoose = require("mongoose");
const validator = require("validator");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
    },
    emailId: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (value) => validator.isEmail(value),
        message: (props) => `${props.value} is not a valid email address`,
      },
      // match: [
      //   /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      //   "Please enter a valid email address",
      // ],
    },
    password: {
      type: String,
      required: true,
      validate(value) {
        if (!validator.isStrongPassword(value)) {
          throw new Error("Enter a strong password " + value);
        }
      },
    },
    age: {
      type: Number,
      min: 18,
    },
    gender: {
      type: String,
      validate(value) {
        if (!["male", "female", "other"].includes(value.toLowerCase())) {
          throw new Error("Gender must be either male, female, or other.");
        }
      },
    },
    photoUrl: {
      type: String,
      default:
        "https://static.vecteezy.com/system/resources/thumbnails/036/594/092/small/man-empty-avatar-photo-placeholder-for-social-networks-resumes-forums-and-dating-sites-male-and-female-no-photo-images-for-unfilled-user-profile-free-vector.jpg",
      validate(value) {
        if (!validator.isURL(value)) {
          throw new Error("Invalid Photo URL.. " + value);
        }
      },
    },
    about: {
      type: String,
      default: "This is a default about user.",
    },
    skills: {
      type: [String],
      // validate(value) {
      //   if (value.length <= 5) {
      //     throw new Error("You can add a maximum of 5 skills");
      //   }
      // },

      validate: {
        validator: (value) => value.length <= 5,
        message: "You can add a maximum of 5 skills",
      },
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  },
);

userSchema.methods.getJWTToken = async function () {
  // why arrow function is not used here because arrow functions do not bind their own `this` context, so `this` would not refer to the user instance. Instead, a regular function is used to ensure that `this` correctly refers to the user instance when generating the JWT token.
  const user = this;
  const token = await jwt.sign({ _id: user._id }, "secretkey", {
    expiresIn: "7d",
  });
  return token;
};

userSchema.methods.validatePassword = async function (passwordInputByUser) {
  const user = this;
  const passwordHash = user.password;
  const isPasswordValid = await bcrypt.compare(
    passwordInputByUser,
    passwordHash,
  );
  return isPasswordValid;
};

module.exports = mongoose.model("User", userSchema);
