import mongoose, { Document, Schema } from 'mongoose';

export const EVENT_CATEGORIES = [
  'AI/ML',
  'Web Development',
  'Cloud Computing',
  'Cybersecurity',
  'Data Science',
  'DevOps',
  'Mobile Development',
  'Other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type EventStatus = 'draft' | 'published' | 'cancelled';

export interface IEvent extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  category: EventCategory;
  organizerId: mongoose.Types.ObjectId;
  venue: string;
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date;
  capacity: number;
  availableSeats: number;
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: EVENT_CATEGORIES,
      required: true,
    },
    organizerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 240,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    registrationDeadline: {
      type: Date,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 100000,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'cancelled'],
      default: 'draft',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ category: 1, status: 1, startDate: 1 });
eventSchema.index({ organizerId: 1, createdAt: -1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text' });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
