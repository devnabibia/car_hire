import "dotenv/config";
import { timingSafeEqual } from "node:crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { rateLimit } from "express-rate-limit";

const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET;
const MONGODB_URI = process.env.MONGODB_URI;
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) return callback(new Error("Only image uploads are allowed."));
    callback(null, true);
  },
});

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be set and contain at least 32 characters.");
}
if (!MONGODB_URI) throw new Error("MONGODB_URI is required.");

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: "draft-7", legacyHeaders: false });
const bookingLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: "draft-7", legacyHeaders: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone_number: { type: String, trim: true, default: "" },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["normal", "partner", "admin"], default: "normal" },
  partnerStatus: { type: String, enum: ["pending", "approved", "rejected", null], default: null },
  active: { type: Boolean, default: true },
}, { timestamps: true });

const vehicleSchema = new mongoose.Schema({
  vihicle_name: { type: String, required: true, trim: true },
  vihicle_type: { type: String, default: "sedan" },
  vihicle_images: { type: [String], default: [] },
  description: { type: String, default: "" },
  features: { type: [String], default: [] },
  hire_price: { type: Number, required: true, min: 0 },
  transmission_type: { type: String, enum: ["manual", "auto", "automatic"], default: "manual" },
  no_of_passengers: { type: Number, default: 4, min: 1 },
  fuel_consumption: { type: String, default: "" },
  location: { type: String, default: "Nairobi" },
  badge: { type: String, enum: ["Hire", "Sale"], default: "Hire" },
  isAvailable: { type: Boolean, default: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  postStatus: { type: String, enum: ["active", "pending", "suspended"], default: "active" },
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true, index: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  pickupLocation: { type: String, required: true, trim: true, maxlength: 160 },
  returnLocation: { type: String, required: true, trim: true, maxlength: 160 },
  notes: { type: String, default: "", maxlength: 1000 },
  days: { type: Number, required: true, min: 1 },
  dailyRate: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "KES" },
  status: { type: String, enum: ["pending", "confirmed", "cancelled", "completed"], default: "pending", index: true },
  paymentStatus: { type: String, enum: ["unpaid", "pending", "paid", "failed", "refunded"], default: "unpaid" },
  mpesaPhone: { type: String, default: "" },
  mpesaCheckoutRequestId: { type: String, default: "", index: true },
  mpesaMerchantRequestId: { type: String, default: "" },
  mpesaReceiptNumber: { type: String, default: "" },
  mpesaPaidAt: { type: Date, default: null },
  mpesaResultDescription: { type: String, default: "" },
}, { timestamps: true });

const User = mongoose.model("User", userSchema);
const Vehicle = mongoose.model("Vehicle", vehicleSchema);
const Booking = mongoose.model("Booking", bookingSchema);

const mpesaConfig = () => ({
  environment: (process.env.MPESA_ENV || "sandbox").toLowerCase(),
  consumerKey: process.env.MPESA_CONSUMER_KEY,
  consumerSecret: process.env.MPESA_CONSUMER_SECRET,
  shortcode: process.env.MPESA_SHORTCODE,
  passkey: process.env.MPESA_PASSKEY,
  callbackUrl: process.env.MPESA_CALLBACK_URL,
});
const mpesaBaseUrl = (environment) => environment === "production"
  ? "https://api.safaricom.co.ke"
  : "https://sandbox.safaricom.co.ke";
const mpesaTimestamp = () => new Date(Date.now() + 3 * 60 * 60 * 1000)
  .toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
const normalizeKenyanPhone = (value) => {
  const digits = String(value || "").replace(/[\\s+()-]/g, "");
  if (/^0[17]\\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\\d{8}$/.test(digits)) return `254${digits}`;
  if (/^254[17]\\d{8}$/.test(digits)) return digits;
  return null;
};
const getMpesaAccessToken = async (config) => {
  const credentials = Buffer.from(`${config.consumerKey}:${config.consumerSecret}`).toString("base64");
  const response = await fetch(`${mpesaBaseUrl(config.environment)}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` },
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error(data.errorMessage || "Could not authenticate with M-Pesa.");
  return data.access_token;
};


const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const createToken = (user) => jwt.sign(
  { sub: user._id.toString(), role: user.role },
  JWT_SECRET,
  { expiresIn: "7d", issuer: "car-hire-api" },
);

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone_number: user.phone_number,
  role: user.role,
  partnerStatus: user.partnerStatus,
  active: user.active,
  createdAt: user.createdAt,
});

const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ msg: "Authentication required." });
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { issuer: "car-hire-api" });
  } catch {
    return res.status(401).json({ msg: "Your session is invalid or has expired. Please sign in again." });
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.active) return res.status(401).json({ msg: "This account is unavailable." });
  req.user = user;
  next();
});

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ msg: "You do not have permission to perform this action." });
  next();
};

const parseList = (value) => Array.isArray(value)
  ? value
  : typeof value === "string" && value.trim()
    ? value.split(",").map((item) => item.trim()).filter(Boolean)
    : [];

const normalizeVehicleFields = (body) => {
  const fields = {};
  for (const key of ["vihicle_name", "vihicle_type", "description", "transmission_type", "fuel_consumption", "location"]) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  if (body.features !== undefined) fields.features = parseList(body.features);
  if (body.hire_price !== undefined) fields.hire_price = Number(body.hire_price);
  if (body.no_of_passengers !== undefined) fields.no_of_passengers = Number(body.no_of_passengers);
  if (body.badge !== undefined) fields.badge = String(body.badge).toLowerCase() === "sale" ? "Sale" : "Hire";
  return fields;
};

const uploadImage = (file) => new Promise((resolve, reject) => {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return reject(new Error("Image storage is not configured. Add Cloudinary credentials to the API environment."));
  }
  const stream = cloudinary.uploader.upload_stream(
    { folder: "car-hire/vehicles", resource_type: "image" },
    (error, result) => error ? reject(error) : resolve(result.secure_url),
  );
  stream.end(file.buffer);
});

const vehicleOutput = (vehicle) => ({
  ...vehicle.toObject(),
  car_type: vehicle.vihicle_type,
});

app.get("/health", (_req, res) => res.json({ status: "ok", service: "car-hire-api" }));

app.post("/api/register", authLimiter, asyncHandler(async (req, res) => {
  const { name, email, password, phone_number = "", role: requestedRole = "normal" } = req.body || {};
  if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || password.length < 10) {
    return res.status(400).json({ msg: "Name, valid email and a password of at least 10 characters are required." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ msg: "Enter a valid email address." });
  if (req.body.tnc !== true) return res.status(400).json({ msg: "You must accept the terms and conditions." });
  const normalizedEmail = email.toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ msg: "An account with this email already exists." });
  const passwordHash = await bcrypt.hash(password, 12);
  const role = requestedRole === "partner" ? "partner" : "normal";
  const user = await User.create({ name: name.trim(), email: normalizedEmail, phone_number, password: passwordHash, role, partnerStatus: role === "partner" ? "pending" : null });
  return res.status(201).json({ msg: "Account created successfully.", _id: user._id, data: publicUser(user), token: createToken(user) });
}));

app.post("/api/login", authLimiter, asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ msg: "Email and password are required." });
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !user.active || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ msg: "Email or password is incorrect." });
  }
  return res.json({ msg: "Signed in successfully.", _id: user._id, data: publicUser(user), token: createToken(user) });
}));

app.post("/api/logout", requireAuth, (_req, res) => res.json({ msg: "Signed out successfully." }));

app.get("/api/me", requireAuth, (req, res) => res.json({ data: publicUser(req.user) }));

app.get("/api/user/:id", requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid user ID." });
  if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) {
    return res.status(403).json({ msg: "You cannot view this account." });
  }
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ msg: "User not found." });
  res.json({ data: publicUser(user) });
}));

app.get("/api/all-users", requireAuth, requireRole("admin"), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const filters = {};
  if (req.query.role) filters.role = String(req.query.role);
  if (req.query.status === "active") filters.active = true;
  if (req.query.status === "suspended") filters.active = false;
  if (req.query.q) {
    const escaped = String(req.query.q).replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
    filters.$or = [{ name: { $regex: escaped, $options: "i" } }, { email: { $regex: escaped, $options: "i" } }];
  }
  const [users, totalDocs] = await Promise.all([
    User.find(filters).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filters),
  ]);
  res.json({ data: [{ data: users.map(publicUser), tatalDocs: totalDocs, totalDocs }] });
}));

app.patch("/api/partners/:id/status", requireAuth, requireRole("admin"), asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid partner ID." });
  const { status } = req.body || {};
  if (!["approved", "rejected"].includes(status)) return res.status(400).json({ msg: "Partner status must be approved or rejected." });
  const partner = await User.findOneAndUpdate(
    { _id: req.params.id, role: "partner" },
    { partnerStatus: status },
    { new: true },
  );
  if (!partner) return res.status(404).json({ msg: "Partner account not found." });
  res.json({ msg: `Partner application ${status}.`, data: publicUser(partner) });
}));

app.post("/api/suspend-account/:id", requireAuth, requireRole("admin"), asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid user ID." });
  const user = await User.findByIdAndUpdate(req.params.id, { active: Boolean(req.body?.active) }, { new: true });
  if (!user) return res.status(404).json({ msg: "User not found." });
  res.json({ msg: "Account status updated.", data: publicUser(user) });
}));

app.delete("/api/remove-user/:id", requireAuth, requireRole("admin"), asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid user ID." });
  if (req.params.id === req.user._id.toString()) return res.status(400).json({ msg: "You cannot delete your own admin account." });
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ msg: "User not found." });
  res.json({ msg: "User account removed." });
}));

app.get("/api/all-vihicles-default", asyncHandler(async (_req, res) => {
  const vehicles = await Vehicle.find({ postStatus: "active", isAvailable: true }).sort({ createdAt: -1 }).limit(24);
  res.json(vehicles.map(vehicleOutput));
}));

app.get("/api/all-vihicles-by-params", asyncHandler(async (req, res) => {
  const { car_name = "", car_type = "", transmission_type = "", min_price = "", max_price = "", page = "1", limit = "12" } = req.query;
  const filters = { postStatus: "active", isAvailable: true };
  if (car_name) filters.vihicle_name = { $regex: String(car_name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (car_type) filters.vihicle_type = String(car_type);
  if (transmission_type) filters.transmission_type = String(transmission_type).toLowerCase();
  if (min_price !== "") filters.hire_price = { ...filters.hire_price, $gte: Number(min_price) };
  if (max_price !== "") filters.hire_price = { ...filters.hire_price, $lte: Number(max_price) };
  if ((min_price !== "" && (!Number.isFinite(Number(min_price)) || Number(min_price) < 0)) ||
      (max_price !== "" && (!Number.isFinite(Number(max_price)) || Number(max_price) < 0))) {
    return res.status(400).json({ msg: "Price filters must be valid non-negative numbers." });
  }
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(48, Math.max(1, Number.parseInt(limit, 10) || 12));
  const [vehicles, totalDocs] = await Promise.all([
    Vehicle.find(filters).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
    Vehicle.countDocuments(filters),
  ]);
  res.json([{ data: vehicles.map(vehicleOutput), tatalDocs: totalDocs, totalDocs, page: safePage, pages: Math.ceil(totalDocs / safeLimit) }]);
}));

app.get("/api/all-vihicles", asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = 12;
  const [vehicles, totalDocs] = await Promise.all([
    Vehicle.find({ postStatus: "active" }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Vehicle.countDocuments({ postStatus: "active" }),
  ]);
  res.json({ data: vehicles.map(vehicleOutput), totalDocs, page, pages: Math.ceil(totalDocs / limit) });
}));

app.get("/api/get-vihicle/:id", asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid vehicle ID." });
  const vehicle = await Vehicle.findOne({ _id: req.params.id, postStatus: "active" });
  if (!vehicle) return res.status(404).json({ msg: "Vehicle not found." });
  res.json({ data: vehicleOutput(vehicle) });
}));

app.get("/api/all-vihicles-by-owner/:ownerId", requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.ownerId)) return res.status(400).json({ msg: "Invalid owner ID." });
  if (req.user.role !== "admin" && req.user._id.toString() !== req.params.ownerId) {
    return res.status(403).json({ msg: "You cannot view another owner's vehicles." });
  }
  const vehicles = await Vehicle.find({ owner: req.params.ownerId }).sort({ createdAt: -1 });
  res.json(vehicles.map(vehicleOutput));
}));

app.post("/api/create-vihicle", requireAuth, upload.array("vihicle_images", 10), asyncHandler(async (req, res) => {
  if (req.user.role !== "admin" && (req.user.role !== "partner" || req.user.partnerStatus !== "approved")) {
    return res.status(403).json({ msg: "An approved partner account is required to list a vehicle." });
  }
  const fields = normalizeVehicleFields(req.body);
  if (!fields.vihicle_name || !Number.isFinite(fields.hire_price) || fields.hire_price < 0) {
    return res.status(400).json({ msg: "Vehicle name and a valid daily hire price are required." });
  }
  const files = req.files || [];
  const images = files.length
    ? await Promise.all(files.map(uploadImage))
    : parseList(req.body.vihicle_images);
  const vehicle = await Vehicle.create({ ...fields, vihicle_images: images, owner: req.user._id });
  res.status(201).json({ msg: "Vehicle listing created.", data: vehicleOutput(vehicle) });
}));

app.post("/api/update-vihicle/:id", requireAuth, upload.array("vihicle_images", 10), asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid vehicle ID." });
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return res.status(404).json({ msg: "Vehicle not found." });
  if (req.user.role !== "admin" && !vehicle.owner.equals(req.user._id)) return res.status(403).json({ msg: "You cannot update this vehicle." });
  const fields = normalizeVehicleFields(req.body);
  const files = req.files || [];
  if (files.length) fields.vihicle_images = await Promise.all(files.map(uploadImage));
  else if (req.body.vihicle_images !== undefined) fields.vihicle_images = parseList(req.body.vihicle_images);
  Object.assign(vehicle, fields);
  await vehicle.save();
  res.json({ msg: "Vehicle listing updated.", data: vehicleOutput(vehicle) });
}));

app.post("/api/delete-vihicle/:id", requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid vehicle ID." });
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return res.status(404).json({ msg: "Vehicle not found." });
  if (req.user.role !== "admin" && !vehicle.owner.equals(req.user._id)) return res.status(403).json({ msg: "You cannot delete this vehicle." });
  await vehicle.deleteOne();
  res.json({ msg: "Vehicle listing deleted." });
}));

app.post("/api/bookings", requireAuth, bookingLimiter, asyncHandler(async (req, res) => {
  const { vehicleId, startDate, endDate, pickupLocation, returnLocation, notes = "" } = req.body || {};
  if (!mongoose.isValidObjectId(vehicleId)) return res.status(400).json({ msg: "Select a valid vehicle." });
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (!startDate || !endDate || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start < new Date(new Date().setHours(0, 0, 0, 0)) || end <= start) {
    return res.status(400).json({ msg: "Choose a valid future pickup date and a return date after pickup." });
  }
  if (!pickupLocation?.trim() || !returnLocation?.trim()) return res.status(400).json({ msg: "Pickup and return locations are required." });
  const vehicle = await Vehicle.findOne({ _id: vehicleId, postStatus: "active", isAvailable: true });
  if (!vehicle || vehicle.badge === "Sale") return res.status(404).json({ msg: "This vehicle is not currently available for hire." });
  const conflict = await Booking.exists({
    vehicle: vehicle._id,
    status: { $in: ["pending", "confirmed"] },
    startDate: { $lt: end },
    endDate: { $gt: start },
  });
  if (conflict) return res.status(409).json({ msg: "This vehicle has a booking that overlaps those dates. Please choose another date range." });
  const days = Math.max(1, Math.ceil((end - start) / 86400000));
  const booking = await Booking.create({
    customer: req.user._id,
    vehicle: vehicle._id,
    startDate: start,
    endDate: end,
    pickupLocation: pickupLocation.trim(),
    returnLocation: returnLocation.trim(),
    notes: String(notes).slice(0, 1000),
    days,
    dailyRate: vehicle.hire_price,
    totalPrice: days * vehicle.hire_price,
  });
  res.status(201).json({ msg: "Booking request submitted. The vehicle owner will review it.", data: booking });
}));


app.post("/api/bookings/:id/payments/mpesa", requireAuth, bookingLimiter, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid booking ID." });
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id }).populate("vehicle", "vihicle_name");
  if (!booking) return res.status(404).json({ msg: "Booking not found." });
  if (booking.status !== "confirmed") return res.status(409).json({ msg: "The vehicle owner must confirm this booking before payment." });
  if (booking.paymentStatus === "paid") return res.status(409).json({ msg: "This booking has already been paid." });
  if (booking.paymentStatus === "pending") return res.status(409).json({ msg: "An M-Pesa payment request is already awaiting a response. Check your phone before trying again." });
  const config = mpesaConfig();
  if (!["sandbox", "production"].includes(config.environment) ||
      !config.consumerKey || !config.consumerSecret || !config.shortcode || !config.passkey ||
      !config.callbackUrl || !config.callbackUrl.startsWith("https://")) {
    return res.status(503).json({ msg: "M-Pesa is not configured. Set the Daraja credentials and an HTTPS callback URL on the API." });
  }
  const phone = normalizeKenyanPhone(req.body?.phoneNumber);
  if (!phone) return res.status(400).json({ msg: "Enter a valid Kenyan Safaricom number, for example 0712345678." });
  const amount = Math.round(Number(booking.totalPrice));
  if (!Number.isSafeInteger(amount) || amount < 1) return res.status(400).json({ msg: "This booking has an invalid payment amount." });
  const timestamp = mpesaTimestamp();
  const password = Buffer.from(`${config.shortcode}${config.passkey}${timestamp}`).toString("base64");
  const accessToken = await getMpesaAccessToken(config);
  const response = await fetch(`${mpesaBaseUrl(config.environment)}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: config.shortcode,
      PhoneNumber: phone,
      CallBackURL: config.callbackUrl,
      AccountReference: `CAR-${booking._id.toString().slice(-8).toUpperCase()}`,
      TransactionDesc: "Car hire booking",
    }),
  });
  const data = await response.json();
  if (!response.ok || data.ResponseCode !== "0" || !data.CheckoutRequestID) {
    return res.status(502).json({ msg: data.errorMessage || data.ResponseDescription || "Safaricom could not start the M-Pesa payment request." });
  }
  booking.paymentStatus = "pending";
  booking.mpesaPhone = phone;
  booking.mpesaCheckoutRequestId = data.CheckoutRequestID;
  booking.mpesaMerchantRequestId = data.MerchantRequestID || "";
  booking.mpesaResultDescription = "STK Push sent. Awaiting customer confirmation.";
  await booking.save();
  res.status(202).json({
    msg: "M-Pesa prompt sent. Enter your M-Pesa PIN on your phone to complete payment.",
    data: { bookingId: booking._id, paymentStatus: booking.paymentStatus, checkoutRequestId: data.CheckoutRequestID, customerMessage: data.CustomerMessage || "" },
  });
}));

app.post("/api/payments/mpesa/callback", asyncHandler(async (req, res) => {
  const callbackSecret = process.env.MPESA_CALLBACK_SECRET || "";
  const suppliedSecret = typeof req.query.token === "string" ? req.query.token : "";
  if (!callbackSecret || Buffer.byteLength(callbackSecret) !== Buffer.byteLength(suppliedSecret) ||
      !timingSafeEqual(Buffer.from(callbackSecret), Buffer.from(suppliedSecret))) {
    return res.status(401).json({ ResultCode: 1, ResultDesc: "Callback authentication failed." });
  }
  const callback = req.body?.Body?.stkCallback;
  if (!callback?.CheckoutRequestID) return res.status(400).json({ ResultCode: 1, ResultDesc: "Invalid callback payload." });
  const booking = await Booking.findOne({ mpesaCheckoutRequestId: callback.CheckoutRequestID });
  if (!booking) return res.status(200).json({ ResultCode: 0, ResultDesc: "Callback acknowledged." });
  if (booking.paymentStatus === "paid") return res.status(200).json({ ResultCode: 0, ResultDesc: "Payment already processed." });
  const resultCode = Number(callback.ResultCode);
  const metadata = callback.CallbackMetadata?.Item || [];
  const readItem = (name) => metadata.find((item) => item.Name === name)?.Value;
  if (resultCode === 0) {
    const amount = Number(readItem("Amount"));
    const receipt = String(readItem("MpesaReceiptNumber") || "");
    const expectedAmount = Math.round(Number(booking.totalPrice));
    if (amount !== expectedAmount || !receipt) {
      booking.paymentStatus = "failed";
      booking.mpesaResultDescription = "Payment callback did not match the expected booking amount or receipt.";
    } else {
      booking.paymentStatus = "paid";
      booking.mpesaReceiptNumber = receipt;
      booking.mpesaPaidAt = new Date();
      booking.mpesaResultDescription = "Payment confirmed by Safaricom.";
    }
  } else {
    booking.paymentStatus = "failed";
    booking.mpesaResultDescription = String(callback.ResultDesc || "M-Pesa payment was not completed.").slice(0, 500);
  }
  await booking.save();
  return res.status(200).json({ ResultCode: 0, ResultDesc: "Callback processed." });
}));

app.get("/api/bookings/received", requireAuth, asyncHandler(async (req, res) => {
  const ownedVehicles = await Vehicle.find(req.user.role === "admin" ? {} : { owner: req.user._id }).select("_id");
  const vehicleIds = ownedVehicles.map((vehicle) => vehicle._id);
  const bookings = await Booking.find({ vehicle: { $in: vehicleIds } })
    .populate("vehicle", "vihicle_name vihicle_images location hire_price")
    .populate("customer", "name email phone_number")
    .sort({ createdAt: -1 });
  res.json({ data: bookings });
}));

app.get("/api/bookings/mine", requireAuth, asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ customer: req.user._id })
    .populate("vehicle", "vihicle_name vihicle_images location hire_price")
    .sort({ createdAt: -1 });
  res.json({ data: bookings });
}));

app.get("/api/bookings/:id", requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid booking ID." });
  const booking = await Booking.findById(req.params.id).populate("vehicle").populate("customer", "name email phone_number");
  if (!booking) return res.status(404).json({ msg: "Booking not found." });
  const isOwner = booking.customer._id.equals(req.user._id);
  const isVehicleOwner = booking.vehicle.owner.equals(req.user._id);
  if (!isOwner && !isVehicleOwner && req.user.role !== "admin") return res.status(403).json({ msg: "You cannot view this booking." });
  res.json({ data: booking });
}));

app.patch("/api/bookings/:id/status", requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ msg: "Invalid booking ID." });
  const { status } = req.body || {};
  if (!["confirmed", "cancelled", "completed"].includes(status)) return res.status(400).json({ msg: "Invalid booking status." });
  const booking = await Booking.findById(req.params.id).populate("vehicle");
  if (!booking) return res.status(404).json({ msg: "Booking not found." });
  const isVehicleOwner = booking.vehicle.owner.equals(req.user._id);
  const isCustomerCancellation = booking.customer.equals(req.user._id) && status === "cancelled";
  if (!isVehicleOwner && req.user.role !== "admin" && !isCustomerCancellation) return res.status(403).json({ msg: "You cannot update this booking." });
  if (booking.status !== "pending" && !(isCustomerCancellation && booking.status === "confirmed")) {
    return res.status(409).json({ msg: "This booking can no longer be changed." });
  }
  booking.status = status;
  await booking.save();
  res.json({ msg: "Booking updated.", data: booking });
}));

app.use((req, res) => res.status(404).json({ msg: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  if (error?.message === "Origin not allowed by CORS") return res.status(403).json({ msg: error.message });
  if (error?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ msg: "Each image must be 5 MB or smaller." });
  if (error?.code === "LIMIT_FILE_COUNT") return res.status(400).json({ msg: "You can upload up to 10 vehicle images." });
  if (error?.message === "Only image uploads are allowed.") return res.status(400).json({ msg: error.message });
  if (error?.message?.includes("Image storage is not configured")) return res.status(503).json({ msg: error.message });
  if (error?.code === 11000) return res.status(409).json({ msg: "An account with this email already exists." });
  if (error?.name === "ValidationError") return res.status(400).json({ msg: error.message });
  console.error(error);
  res.status(500).json({ msg: "An unexpected server error occurred." });
});

mongoose.connect(MONGODB_URI)
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => console.log(`Car Hire API listening on port ${PORT}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
