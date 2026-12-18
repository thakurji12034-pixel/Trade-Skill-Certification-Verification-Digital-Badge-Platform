import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    studentEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    enrollmentNumber: {
      type: String,
      trim: true,
      default: '',
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institute',
      required: true,
      index: true,
    },
    tradeProgram: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TradeProgram',
      default: null,
    },
    tradeName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    nsqfLevel: {
      type: Number,
      default: 4,
      min: 1,
      max: 8,
    },
    issueDate: {
      type: Date,
      required: true,
      index: true,
    },
    grade: {
      type: String,
      enum: ['Distinction', 'A+', 'A', 'B+', 'B', 'Pass'],
      required: true,
    },
    assessmentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 80,
    },
    status: {
      type: String,
      enum: ['valid', 'revoked'],
      default: 'valid',
      index: true,
    },
    revokeReason: {
      type: String,
      trim: true,
      default: '',
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    reissuedFrom: {
      type: String,
      default: '',
    },
    signature: {
      type: String,
      required: true,
    },
    verificationCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

certificateSchema.index({ institute: 1, createdAt: -1 });
certificateSchema.index({ studentEmail: 1, createdAt: -1 });

export default mongoose.model('Certificate', certificateSchema);
