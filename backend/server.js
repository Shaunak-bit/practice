require("dotenv").config();
const express = require("express");
const rateLimit = require("express-rate-limit");

const app = express();

app.use(express.json()); // first

const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000,
     max: 100 }
    );
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000,
     max: 5,
      message: { message: "Too many login attempts" } 
    });

app.use(generalLimiter);
app.use("/login", loginLimiter);

const productRoutes = require("./routes/product");
const customerRoutes = require("./routes/customer");
const orderRoutes = require("./routes/orders");
const reportRoutes = require("./routes/reports");

app.use("/api/products", productRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reports", reportRoutes);

app.listen(3000, () => console.log("running on http://localhost:3000"));