const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  front: { type: String, required: true },
  back: { type: String, required: true },
  left: { type: String, required: true },
  right: { type: String, required: true }
}, { _id: false });

const imageVerificationSchema = new mongoose.Schema({
  front: { verified: { type: Boolean, required: true }, verifiedAt: Date, rejectionReason: String },
  back: { verified: { type: Boolean, required: true }, verifiedAt: Date, rejectionReason: String },
  left: { verified: { type: Boolean, required: true }, verifiedAt: Date, rejectionReason: String },
  right: { verified: { type: Boolean, required: true }, verifiedAt: Date, rejectionReason: String }
}, { _id: false });

const driverDocumentSchema = new mongoose.Schema({
  url: { type: String, required: true },
  number: { type: String, required: true },
  expiryDate: { type: Date, required: true },
  verified: { type: Boolean, default: false },
  verifiedAt: Date,
  rejectionReason: String
}, { _id: false });

const documentsSchema = new mongoose.Schema({
  registration: { type: String, required: true },
  insurance: { type: String, required: true },
  inspection: { type: String, required: true },
  registrationExpiry: { type: Date, required: true },
  insuranceExpiry: { type: Date, required: true },
  inspectionExpiry: { type: Date, required: true }
}, { _id: false });

const vehicleSchema = new mongoose.Schema({
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  make: { type: String, required: true },
  model: { type: String, required: true },
  year: { type: Number, required: true },
  color: { type: String, required: true },
  plateNumber: { type: String, required: true },
  vehicleType: { type: String, enum: ["sedan", "suv", "motorcycle"], default: "sedan", required: true },

  capacity: { type: String, enum: ["small", "medium", "large"], default: "small", required: true },
  maxWeight: { type: Number, default: 0, required: true },
  dimensions: { 
    length: { type: Number, required: true }, 
    width: { type: Number, required: true }, 
    height: { type: Number, required: true } 
  },

  images: { type: imageSchema, required: true },
  imageVerification: { type: imageVerificationSchema, required: true },

  driverDocuments: {
    drivingLicense: { type: driverDocumentSchema, required: true },
    carLibre: { type: driverDocumentSchema, required: true },
    wklna: { type: driverDocumentSchema, required: true },
    nationalId: { type: driverDocumentSchema, required: true }
  },

  documents: { type: documentsSchema, required: true },

  // === Preserve this block exactly as-is ===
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
