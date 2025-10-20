// server/src/user/schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

@Schema()
export class User {
  _id: Types.ObjectId; // Make it required (not optional)

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  password: string;

  // --- NEW FIELDS ADDED FOR PASSWORD RESET ---
  @Prop({ type: String, default: null })
  resetToken: string | null;

  @Prop({ type: Number, default: null })
  resetTokenExpiry: number | null;
  // ------------------------------------------

  @Prop({ default: Date.now })
  createdAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);