import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsNotEmpty({ message: 'Le mot de passe actuel est obligatoire.' })
  @IsString()
  current_password: string;

  @IsNotEmpty({ message: 'Le nouveau mot de passe est obligatoire.' })
  @IsString()
  @MinLength(6, { message: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' })
  password: string;

  @IsNotEmpty({ message: 'La confirmation du mot de passe ne correspond pas.' })
  @IsString()
  password_confirmation: string;
}
