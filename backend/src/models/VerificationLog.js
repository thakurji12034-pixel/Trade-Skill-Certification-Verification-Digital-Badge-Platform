import mongoose from 'mongoose';

const verificationLogSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    certificate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Certificate',
      default: null,
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institute',
      default: null,
      index: true,
    },
    result: {
      type: String,
      enum: ['VALID', 'REVOKED', 'NOT_FOUND', 'TAMPERED'],
      required: true,
      index: true,
    },
    method: {
      type: String,
      enum: ['ID_LOOKUP', 'QR_SCAN', 'API'],
      default: 'ID_LOOKUP',
    },
    verifierType: {
      type: String,
      enum: ['employer', 'public', 'student'],
      default: 'employer',
    },
    ipHash: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

verificationLogSchema.index({ createdAt: -1 });

export default mongoose.model('VerificationLog', verificationLogSchema);
