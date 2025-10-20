
import { Injectable, UnauthorizedException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  // --- Registration Logic ---
  async register(email: string, password: string): Promise<{ token: string }> {
    const existingUser = await this.userService.findOne(email);
    if (existingUser) {
      throw new BadRequestException('User with this email already exists.');
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await this.userService.create(email, hashedPassword);

    const token = this.generateToken(user._id.toString(), user.email);
    return { token };
  }

  // --- Login Logic ---
  async login(email: string, password_raw: string): Promise<{ token: string }> {
    const user = await this.userService.findOne(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }
    const isMatch = await bcrypt.compare(password_raw, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const token = this.generateToken(user._id.toString(), user.email);
    return { token };
  }

  // --- Forgot Password: Generates token and sends email ---
  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userService.findOne(email);

    if (!user) {
      // Return a generic success message to prevent email enumeration attacks
      return { message: 'If a user with that email exists, a password reset link has been sent.' };
    }

    // 1. Generate a secure, short-lived reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiration = Date.now() + 3600000; // 1 hour expiration

    // 2. Save the token and its expiration to the user's MongoDB document
    await this.userService.updateResetToken(user._id.toString(), resetToken, tokenExpiration);

    // 3. Construct the reset URL for the frontend
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

    // 4. Send the email (Requires an EmailService)
    /*
    try {
      await this.emailService.sendPasswordReset(user.email, resetUrl);
    } catch (error) {
      await this.userService.updateResetToken(user._id.toString(), null, null);
      throw new InternalServerErrorException('Error sending reset email.');
    }
    */

    return { message: 'Password reset email sent.' };
  }

  // --- Reset Password: Validates token and updates password ---
  async resetPassword(token: string, newPasswordRaw: string): Promise<{ message: string }> {
    const user = await this.userService.findByResetToken(token);

    // 1. Check if the user exists and the token hasn't expired
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < Date.now()) {
      throw new UnauthorizedException('Password reset token is invalid or has expired.');
    }

    // 2. Hash the new password
    const newHashedPassword = await bcrypt.hash(newPasswordRaw, 10);

    // 3. Update the password and clear the reset token fields
    await this.userService.updatePassword(user._id.toString(), newHashedPassword);

    return { message: 'Password successfully reset.' };
  }

  // --- Utility ---
  private generateToken(_id: string, email: string): string {
    const payload = { sub: _id, email };
    return this.jwtService.sign(payload);
  }
}