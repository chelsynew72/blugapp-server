// server/src/user/user.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  // --- Find user by email ---
  async findOne(email: string): Promise<User | null> {
    return this.userModel.findOne({ email }).exec();
  }

  // --- Find user by ID ---
  async findById(id: string): Promise<User | null> {
    return this.userModel.findById(id).exec();
  }

  // --- Create new user ---
  async create(email: string, hashedPassword: string): Promise<User> {
    const newUser = new this.userModel({ email, password: hashedPassword });
    return newUser.save();
  }

  // --- Find user by reset token ---
  async findByResetToken(token: string): Promise<User | null> {
    return this.userModel.findOne({ resetToken: token }).exec();
  }

  // --- Update reset token and expiration ---
  async updateResetToken(
    userId: string,
    token: string | null,
    expiration: number | null,
  ): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      resetToken: token,
      resetTokenExpiry: expiration,
    });
  }

  // --- Update password and clear reset token ---
  async updatePassword(userId: string, hashedPassword: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      password: hashedPassword,
      resetToken: null,
      resetTokenExpiry: null,
    });
  }
}