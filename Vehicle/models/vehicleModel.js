const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  front: String,
  back: String,
  left: String,
  right: String
}, { _id: false });

const imageVerificationSchema = new mongoose.Schema({
  front: { verified: Boolean, verifiedAt: Date, rejectionReason: String },
  back: { verified: Boolean, verifiedAt: Date, rejectionReason: String },
  left: { verified: Boolean, verifiedAt: Date, rejectionReason: String },
  right: { verified: Boolean, verifiedAt: Date, rejectionReason: String }
}, { _id: false });

const driverDocumentSchema = new mongoose.Schema({
  url: String,
  number: String,
  expiryDate: Date,
  verified: { type: Boolean, default: false },
  verifiedAt: Date,
  rejectionReason: String
}, { _id: false });

const documentsSchema = new mongoose.Schema({
  registration: String,
  insurance: String,
  inspection: String,
  registrationExpiry: Date,
  insuranceExpiry: Date,
  inspectionExpiry: Date
}, { _id: false });

const vehicleSchema = new mongoose.Schema({
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  make: String,
  model: String,
  year: Number,
  color: String,
  plateNumber: String,
  vehicleType: { type: String, enum: ["sedan", "suv", "motorcycle"], default: "sedan" },

  capacity: { type: String, enum: ["small", "medium", "large"], default: "small" },
  maxWeight: { type: Number, default: 0 },
  dimensions: { length: Number, width: Number, height: Number },

  images: { type: imageSchema, default: {} },
  imageVerification: { type: imageVerificationSchema, default: {} },

  driverDocuments: {
    drivingLicense: { type: driverDocumentSchema, default: {} },
    carLibre: { type: driverDocumentSchema, default: {} },
    wklna: { type: driverDocumentSchema, default: {} },
    nationalId: { type: driverDocumentSchema, default: {} }
  },

  documents: { type: documentsSchema, default: {} },

  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ["pending_verification", "documents_incomplete", "under_review", "verified", "rejected", "suspended"],
    default: "pending_verification"
  },
  verificationChecklist: {
    basicDetails: Boolean,
    vehicleImages: Boolean,
    drivingLicense: Boolean,
    carLibre: Boolean,
    wklna: Boolean,
    nationalId: Boolean
  },

  rejectionReason: String,
  suspensionReason: String,
  verifiedAt: Date,
  lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

const Vehicle = mongoose.model("Vehicle", vehicleSchema);
module.exports = Vehicle;
