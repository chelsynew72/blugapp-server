// server/src/auth/jwt-auth.guard.ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  /*
  By extending AuthGuard('jwt'):
  1. It automatically looks for the JWT in the request header (as defined in JwtStrategy).
  2. It validates the JWT's signature and expiration time.
  3. It executes the validate() method in your JwtStrategy.
  4. If validation succeeds, it populates req.user with the object returned by the validate() method.
  5. If validation fails (expired, invalid signature, or user not found), it returns a 401 Unauthorized response.

  You don't need to add any custom logic here unless you have a highly specific requirement
  (e.g., handling multiple authentication schemes).
  */
}