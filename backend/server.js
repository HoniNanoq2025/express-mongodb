const express = require("express");
const mongoose = require("mongoose"); // Bruges til at forbinde til MongoDB
const cors = require("cors"); // for at undgå Cross-Origin fejl
require("dotenv").config(); // Loader variabler fra .env

// Opret Express app
const app = express();

//Middleware
app.use(express.json());
app.use(cors());

//Forbind til MongoDB Atlas med env variabel
mongoose
  .connect(process.env.MONGO_URI) // fetch i frontend fetch(`${(process.env.MONGO_URI}`) - lav .env i fil i frontend også
  .then(() => console.log("Forbundet til MongoDB"))
  .catch((err) => console.error("Fejl ved forbindelse", err));

// Mongoose Schema & Model
const productSchema = new mongoose.Schema({
  name: String,
  price: Number,
  description: String,
  category: String,
});

const Product = mongoose.model("Product", productSchema);

// Routes

//GET
app.get("/products", async (req, res) => {
  const products = await Product.find();
  res.json(products);
});

app.get("/products/:id", async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Produkt findes ikke" });
  res.json(product);
});

//POST
app.post("/products", async (req, res) => {
  const newProduct = new Product(req.body);
  await newProduct.save(); // Gemmes i DB
  res.json(newProduct);
});

// UPDATE
app.put("/products/:id", async (req, res) => {
  const updatedProduct = await Product.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true } //
  );
  if (!updatedProduct)
    return res.status(404).json({ message: "Produkt findes ikke" });
  res.json(updatedProduct);
});

app.patch("/products/:id", async (req, res) => {
  const updatedProduct = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: req.body }, // $set sikrer at kun de sendte felter opdateres
    { new: true, runValidators: true } // runValidators tjekker at data følger dit schema (f.eks. at price er et tal) - God sikkerhed mod ugyldige data
    // Uden new: true opdateres databasen korrekt, men API returnerer forældet data til brugeren
    // Med new: true får brugeren den korrekte, opdaterede data tilbage med det samme!
  );
  if (!updatedProduct)
    return res.status(404).json({ message: "Produkt findes ikke" });
  res.json(updatedProduct);
});

// DELETE
app.delete("/products/:id", async (req, res) => {
  const deletedProduct = await Product.findByIdAndDelete(req.params.id);
  if (!deletedProduct)
    return res.status(404).json({ message: "Produkt findes ikke" });
  res.json({ message: "Produkt slettet", product: deletedProduct });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Serveren kører på mongodb+srv");
});
