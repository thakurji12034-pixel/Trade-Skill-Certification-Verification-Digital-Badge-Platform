import mongoose from 'mongoose';

const instituteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    registrationCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    instituteType: {
      type: String,
      enum: ['ITI', 'Polytechnic', 'Skill Center'],
      default: 'ITI',
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    programs: {
      type: [String],
      default: [],
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    logoData: {
      type: Buffer,
      select: false,
    },
    logoMime: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

instituteSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.logoData;
  obj.hasLogo = Boolean(this.logoMime);
  return obj;
};

export default mongoose.model('Institute', instituteSchema);
