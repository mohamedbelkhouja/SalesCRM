import {
  Injectable,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { comparePassword, hashPassword } from '../../common/utils/password.util';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.prisma.users.findUnique({
      where: { email: loginDto.email },
    });

    const isPasswordValid = user
      ? await comparePassword(loginDto.password, user.password)
      : false;

    if (!user || !isPasswordValid) {
      throw new HttpException(
        {
          message: 'Les identifiants fournis sont incorrects.',
          errors: {
            email: ['Les identifiants fournis sont incorrects.'],
          },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (!user.active) {
      throw new HttpException(
        {
          message: 'Ce compte est désactivé. Veuillez contacter l\'administrateur.',
        },
        HttpStatus.FORBIDDEN,
      );
    }

    const payload = {
      sub: Number(user.id),
      email: user.email,
      role: user.role,
    };

    const token = this.jwtService.sign(payload);

    return {
      token,
      user: this.formatUserResponse(user),
    };
  }

  async me(user: any) {
    const dbUser = await this.prisma.users.findUnique({
      where: { id: BigInt(user.id) },
    });

    if (!dbUser) {
      throw new HttpException({ message: 'Unauthenticated.' }, HttpStatus.UNAUTHORIZED);
    }

    return {
      user: this.formatUserResponse(dbUser),
    };
  }

  async logout() {
    return {
      message: 'Déconnexion réussie.',
    };
  }

  async changePassword(user: any, dto: ChangePasswordDto) {
    const dbUser = await this.prisma.users.findUnique({
      where: { id: BigInt(user.id) },
    });

    if (!dbUser) {
      throw new HttpException({ message: 'Unauthenticated.' }, HttpStatus.UNAUTHORIZED);
    }

    if (!(await comparePassword(dto.current_password, dbUser.password))) {
      throw new HttpException(
        {
          message: 'Le mot de passe actuel est incorrect.',
          errors: {
            current_password: ['Le mot de passe actuel est incorrect.'],
          },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    if (dto.password !== dto.password_confirmation) {
      throw new HttpException(
        {
          message: 'La confirmation du mot de passe ne correspond pas.',
          errors: {
            password: ['La confirmation du mot de passe ne correspond pas.'],
          },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const hashedPassword = await hashPassword(dto.password);

    const updatedUser = await this.prisma.users.update({
      where: { id: dbUser.id },
      data: {
        password: hashedPassword,
        must_change_password: false,
      },
    });

    return {
      message: 'Mot de passe modifié avec succès.',
      user: this.formatUserResponse(updatedUser),
    };
  }

  formatUserResponse(user: any) {
    return {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      active: Boolean(user.active),
      must_change_password: Boolean(user.must_change_password),
    };
  }
}
