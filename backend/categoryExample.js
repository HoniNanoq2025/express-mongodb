const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(express.json());
app.use(cors());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("Forbundet til MongoDB"))
  .catch((err) => console.error("Fejl ved forbindelse", err));

// CATEGORY SCHEMA med parent/child struktur
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: String,
  parentCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    default: null, // null = hovedkategori
  },
});

const Category = mongoose.model("Category", categorySchema);

// PRODUCT SCHEMA med reference til Category
const productSchema = new mongoose.Schema({
  name: String,
  price: Number,
  description: String,
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    required: true,
  },
});

const Product = mongoose.model("Product", productSchema);

// ========== CATEGORY ROUTES ============

// GET alle kategorier
app.get("/categories", async (req, res) => {
  try {
    const categories = await Category.find().populate("parentCategory");
    res.json(categories);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved hentning af kategorier", error: err.message });
  }
});

// GET hovedkategorier (dem uden parent)
app.get("/categories/main", async (req, res) => {
  try {
    const mainCategories = await Category.find({ parentCategory: null });
    res.json(mainCategories);
  } catch (err) {
    res.status(500).json({
      message: "Fejl ved hentning af hovedkategorier",
      error: err.message,
    });
  }
});

// GET underkategorier for en specifik kategori
app.get("/categories/:id/subcategories", async (req, res) => {
  try {
    const subcategories = await Category.find({
      parentCategory: req.params.id,
    });
    res.json(subcategories);
  } catch (err) {
    res.status(500).json({
      message: "Fejl ved hentning af underkategorier",
      error: err.message,
    });
  }
});

// GET enkelt kategori
app.get("/categories/:id", async (req, res) => {
  try {
    const category = await Category.findById(req.params.id).populate(
      "parentCategory"
    );
    if (!category)
      return res.status(404).json({ message: "Kategori findes ikke" });
    res.json(category);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved hentning af kategori", error: err.message });
  }
});

// POST ny kategori
app.post("/categories", async (req, res) => {
  try {
    const newCategory = new Category(req.body);
    await newCategory.save();
    res.json(newCategory);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved oprettelse af kategori", error: err.message });
  }
});

// =========== PRODUCT ROUTES ==================

//GET alle produkter (med populated category)
app.get("/products", async (req, res) => {
  try {
    const products = await Product.find().populate({
      path: "category",
      populate: { path: "parentCategory" }, // Populate også parent
    });
    res.json(products);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved hentning af produkter", error: err.message });
  }
});

// GET produkter per kategori (inkl. underkategorier)
app.get("/products/category/:categoryId", async (req, res) => {
  try {
    // Find kategorien
    const category = await Category.findById(req.params.categoryId);
    if (!category)
      return res.status(404).json({ message: "Kategori findes ikke" });

    // Find alle underkategorier
    const subcategories = await Category.find({
      parentCategory: req.params.categoryId,
    });
    const subcategoryIds = subcategories.map((sub) => sub._id);

    // Find produkter i både hovedkategori og dens underkategorier
    const products = await Product.find({
      category: { $in: [req.params.categoryId, ...subcategoryIds] },
    }).populate({
      path: "category",
      populate: { path: "parentCategory" },
    });

    res.json(products);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved hentning af produkter", error: err.message });
  }
});

// GET enkelt produkt
app.get("/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate({
      path: "category",
      populate: { path: "parentCategory" },
    });
    if (!product)
      return res.status(404).json({ message: "Produkt findes ikke" });
    res.json(product);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved hentning af produkt", error: err.message });
  }
});

// POST nyt produkt
app.post("/products", async (req, res) => {
  try {
    const newProduct = new Product(req.body);
    await newProduct.save();
    const populatedProduct = await Product.findById(newProduct._id).populate({
      path: "category",
      populate: { path: "parentCategory" },
    });
    res.json(populatedProduct);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved oprettelse af produk", error: err.message });
  }
});

// PUT opdatér produkt
app.put("/products/:id", async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate({
      path: "category",
      populate: { path: "parentCategory" },
    });
    if (!updatedProduct)
      return res.status(404).json({ message: "Produkt findes ikke" });
    res.json(updatedProduct);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved opdatering af produkt", error: err.message });
  }
});

// PATCH opdatering af produkt
app.patch("/product/:id", async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate({
      path: "category",
      populate: { path: "parentCategory" },
    });
    if (!updatedProduct)
      return res.status(404).json({
        message: "Podukt findes ikke",
        error: err.message,
      });
    res.json(updatedProduct);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved opdatering af produkt", error: err.message });
  }
});

// DELETE produkt
app.delete("products/:id", async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);
    if (!deletedProduct)
      return res.status(404).json({ message: "Produkt findes ikke" });
    res.json({ message: "Produkt slettet", product: deletedProduct });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Fejl ved sletning af produkt", error: err.message });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Serveren kører på port ${PORT}`);
});
