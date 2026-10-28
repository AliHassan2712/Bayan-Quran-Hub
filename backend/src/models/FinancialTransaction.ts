import mongoose, { Schema, Model } from 'mongoose';
import {
  IFinancialTransaction,
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  PaymentMethod,
} from '../types/finance.js';

const financialTransactionSchema = new Schema<IFinancialTransaction>(
  {
    receiptNumber: {
      type: String,
      required: [true, 'رقم السند مطلوب'],
      unique: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(TransactionType),
      required: [true, 'نوع المعاملة مطلوب'],
      index: true,
    },
    incomeCategory: {
      type: String,
      enum: Object.values(IncomeCategory),
      default: undefined,
    },
    expenseCategory: {
      type: String,
      enum: Object.values(ExpenseCategory),
      default: undefined,
    },
    amount: {
      type: Number,
      required: [true, 'المبلغ مطلوب'],
      min: [0.01, 'المبلغ يجب أن يكون أكبر من صفر'],
    },
    donorName: {
      type: String,
      trim: true,
      default: 'فاعل خير',
    },
    donorPhone: {
      type: String,
      trim: true,
      default: '',
    },
    beneficiaryName: {
      type: String,
      trim: true,
      default: '',
    },
    targetHalaqah: {
      type: Schema.Types.ObjectId,
      ref: 'Halaqah',
      default: null,
      index: true,
    },
    targetStudent: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      default: null,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      default: PaymentMethod.CASH,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    transactionDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'المستخدم المسجل مطلوب'],
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Helper to generate next unique receipt number
financialTransactionSchema.statics.generateReceiptNumber = async function (
  type: TransactionType,
  targetDate?: Date
): Promise<string> {
  const prefix = type === TransactionType.INCOME ? 'DON' : 'EXP';
  const txYear = (targetDate ? new Date(targetDate) : new Date()).getFullYear();
  const yearPattern = new RegExp(`^${prefix}-${txYear}-(\\d+)$`);

  // Query latest created receipt matching prefix and transaction year
  const latestTx = await this.findOne({
    receiptNumber: { $regex: `^${prefix}-${txYear}-\\d+$` },
  })
    .sort({ receiptNumber: -1 })
    .select('receiptNumber')
    .lean();

  let nextSeq = 1;
  if (latestTx && latestTx.receiptNumber) {
    const match = latestTx.receiptNumber.match(yearPattern);
    if (match && match[1]) {
      nextSeq = parseInt(match[1], 10) + 1;
    }
  }

  const seq = String(nextSeq).padStart(4, '0');
  return `${prefix}-${txYear}-${seq}`;
};

export interface FinancialTransactionModel extends Model<IFinancialTransaction> {
  generateReceiptNumber(type: TransactionType, targetDate?: Date): Promise<string>;
}

export const FinancialTransaction = mongoose.model<IFinancialTransaction, FinancialTransactionModel>(
  'FinancialTransaction',
  financialTransactionSchema
);
