require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const validator = require("validator");
const ejs = require("ejs"); 
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(cors({
    origin: "http://localhost:4000",
    methods: ["GET", "POST"]
}));

const contactLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 25,
    message: "Too many requests. Please try again later."
});
app.use("/contact", contactLimiter);

if (!process.env.EMAIL || !process.env.EMAIL_PASSWORD) {
    console.error("❌ Missing EMAIL or EMAIL_PASSWORD in .env file");
    process.exit(1);
}

app.set("view engine", "ejs");
app.set("views", "pages");
app.use(express.static(path.join(__dirname, "public")));


app.get("/contact", (req, res) => {
    res.render("client.ejs");
});

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASSWORD
    },
    tls: {
        rejectUnauthorized: true
    },  
});


app.post("/contact", async (req, res) => {
  const { name, email, message } = req.body;

  const cleanName = validator.escape(name.trim());
  const cleanEmail = validator.normalizeEmail(email.trim());
  const cleanMessage = validator.escape(message.trim());

  if (!validator.isEmail(cleanEmail)) return res.status(400).send("Invalid email.");
  if (cleanName.length < 2 || cleanMessage.length < 5) return res.status(400).send("Invalid input.");

  try {
    const templatePath = path.join(__dirname, "pages", "contactEmail.ejs");

    
    const sampleProducts = [
      {
        title: "Organic Apples",
        description: "Fresh red apples, 1kg",
        price: "Rs.5.99",
        image: "cid:apple"
      },
      {
        title: "Fresh Carrots",
        description: "Organic carrots, 1kg",
        price: "R.s3.99",
        image: "cid:carrot"
      }
    ];

    const htmlContent = await ejs.renderFile(templatePath, {
      name: cleanName,
      email: cleanEmail,
      message: cleanMessage,
      company: "Pick Freshy",
      company_address: "123 Market Street, City, Country",
      facebook_url: "https://facebook.com/pickfreshy",
      twitter_url: "https://twitter.com/pickfreshy",
      linkedin_url: "https://linkedin.com/company/pickfreshy",
      instagram_url: "https://instagram.com/pickfreshy",
      products: sampleProducts
    });

    await transporter.sendMail({
      from: `"Pick Freshy Contact" <${process.env.EMAIL}>`,
      replyTo: cleanEmail,
      to: process.env.EMAIL,
      subject: `New Contact Message from ${cleanName}`,
      html: htmlContent,
      attachments: [
        
        { filename: "apple.jpg", path: path.join(__dirname, "public/images/apple.jpg"), cid: "apple" },
        { filename: "carrot.jpg", path: path.join(__dirname, "public/images/fresh carrots.jpg"), cid: "carrot" }
      ]
    });

    res.send("Message Sent Successfully!");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error. Try again later.");
  }
});
app.listen(4000, () => {
    console.log("Secure server running: http://localhost:4000/contact");
});
