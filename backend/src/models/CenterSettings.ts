import mongoose, { Document, Schema, Model } from 'mongoose';

/**
 * واجهة وثيقة إعدادات المركز القرآني في قاعدة البيانات
 */
export interface ICenterSettings extends Document {
  centerName: string;
  slogan: string;
  phone: string;
  email: string;
  address: string;
  academicPolicy: {
    minimumPassingScore: number;
    maxMemorizationMistakesAllowed: number;
    maxTajweedMistakesAllowed: number;
    consecutiveFailsAlertThreshold: number;
    absenceAlertThreshold: number;
  };
  aiSettings: {
    modelName: string;
    enableAdaptivePlans: boolean;
    enableMonthlyReports: boolean;
  };
  studentPinSettings: {
    pinLength: number;
    maxAttempts: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

// مخطط إعدادات المركز والسياسات الأكاديمية ومحرك الذكاء الاصطناعي
const centerSettingsSchema = new Schema<ICenterSettings>(
  {
    centerName: {
      type: String,
      default: 'مَرْكَزُ بَيَانٍ لِتَعْلِيمِ وَإِتْقَانِ القُرْآنِ الكَرِيمِ',
      trim: true,
    },
    slogan: {
      type: String,
      default: 'وُضُوحُ المُتَابَعَةِ • وَإِتْقَانُ التِّلَاوَةِ',
      trim: true,
    },
    phone: {
      type: String,
      default: '0599000000',
      trim: true,
    },
    email: {
      type: String,
      default: 'info@bayan.com',
      trim: true,
    },
    address: {
      type: String,
      default: 'المملكة العربية السعودية — الرياض',
      trim: true,
    },
    academicPolicy: {
      minimumPassingScore: {
        type: Number,
        default: 80,
        min: 50,
        max: 100,
      },
      maxMemorizationMistakesAllowed: {
        type: Number,
        default: 3,
        min: 0,
        max: 10,
      },
      maxTajweedMistakesAllowed: {
        type: Number,
        default: 5,
        min: 0,
        max: 20,
      },
      consecutiveFailsAlertThreshold: {
        type: Number,
        default: 2,
        min: 1,
        max: 5,
      },
      absenceAlertThreshold: {
        type: Number,
        default: 3,
        min: 1,
        max: 10,
      },
    },
    aiSettings: {
      modelName: {
        type: String,
        default: 'gemini-3.5-flash-lite',
      },
      enableAdaptivePlans: {
        type: Boolean,
        default: true,
      },
      enableMonthlyReports: {
        type: Boolean,
        default: true,
      },
    },
    studentPinSettings: {
      pinLength: {
        type: Number,
        default: 4,
      },
      maxAttempts: {
        type: Number,
        default: 5,
      },
    },
  },
  {
    timestamps: true,
  }
);

export const CenterSettings: Model<ICenterSettings> =
  mongoose.models.CenterSettings ||
  mongoose.model<ICenterSettings>('CenterSettings', centerSettingsSchema);
