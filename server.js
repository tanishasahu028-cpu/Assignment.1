const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");

const Auth = require("./authModel");
const Product = require("./productModel");
const auth = require("./authMiddleware");

const app = express();
const PORT = 5000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

mongoose
  .connect("mongodb://127.0.0.1:27017/backendAssignment")
  .then(() => {
    console.log("Database Connected");
  })
  .catch((err) => {
    console.error("Database Connection Error:", err.message);
  });

app.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const user = await Auth.findOne({ email });

    if (user) {
      return res.json({
        message: "User Already Exists",
      });
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const newUser = new Auth({
      name,
      email,
      password: hashPassword,
    });

    await newUser.save();

    return res.json({
      message: "Registration Successful",
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await Auth.findOne({ email });

    if (!user) {
      return res.json({
        message: "User Not Found",
      });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.json({
        message: "Wrong Password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
      },
      "mysecret",
      { expiresIn: "1h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
    });

    return res.json({
      message: "Login Successful",
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
});

app.get("/logout", (req, res) => {
  res.clearCookie("token");

  return res.json({
    message: "Logout Successful",
  });
});

app.post("/createProduct", auth, async (req, res) => {
  try {
    const { name, SKU, description, price, category } = req.body;

    if (!name || !SKU || !description || !price || !category) {
      return res.status(400).json({ message: "All product fields are required" });
    }

    const product = await Product.findOne({ SKU });

    if (product) {
      return res.json({
        message: "Product Already Exists",
      });
    }

    const newProduct = new Product({
      name,
      SKU,
      description,
      price,
      category,
    });

    await newProduct.save();

    return res.json({
      message: "Product Created",
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message,
    });
  }
});

app.get("/products", auth, async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    const products = await Product.find()
      .skip(skip)
      .limit(limit)
      .sort({ price: 1 });

    return res.json(products);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.get("/getSingleProduct/:id", auth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json(product);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.patch("/updateSingleProduct/:id", auth, async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    if (!updatedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json({
      message: "Updated",
      product: updatedProduct,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.delete("/deleteProduct/:id", auth, async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);

    if (!deletedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json({
      message: "Deleted",
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server Running at ${PORT} port`);
});