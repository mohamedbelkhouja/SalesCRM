import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const parentCan = await super.canActivate(context);
    if (!parentCan) {
      return false;
    }

    const request = context.switchToHttp().getRequest();
    const jwtPayload = request.user; // populated by JwtStrategy validate()

    if (!jwtPayload || !jwtPayload.id) {
      throw new UnauthorizedException({ message: 'Unauthenticated.' });
    }

    // Always re-read user from database on every request
    const user = await this.prisma.users.findUnique({
      where: { id: BigInt(jwtPayload.id) },
    });

    if (!user) {
      throw new UnauthorizedException({ message: 'Unauthenticated.' });
    }

    if (!user.active) {
      throw new ForbiddenException({
        message: 'Ce compte est désactivé. Veuillez contacter l\'administrateur.',
      });
    }

    // Attach fresh formatted user to request
    request.user = {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      active: Boolean(user.active),
      must_change_password: Boolean(user.must_change_password),
    };

    return true;
  }
}
