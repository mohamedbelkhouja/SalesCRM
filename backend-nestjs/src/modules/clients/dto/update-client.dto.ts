import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateClientDto {
  @IsNotEmpty({ message: 'The nom field is required.' })
  @IsString()
  @MaxLength(255)
  nom: string;

  @IsNotEmpty({ message: 'The prenom field is required.' })
  @IsString()
  @MaxLength(255)
  prenom: string;

  @IsNotEmpty({ message: 'The telephone field is required.' })
  @IsString()
  @MaxLength(20)
  telephone: string;

  @IsNotEmpty({ message: 'The email field is required.' })
  @IsEmail({}, { message: 'The email field must be a valid email address.' })
  @MaxLength(255)
  email: string;

  @IsNotEmpty({ message: 'The adresse field is required.' })
  @IsString()
  adresse: string;

  @IsNotEmpty({ message: 'The region field is required.' })
  @IsString()
  @MaxLength(100)
  region: string;

  @IsNotEmpty({ message: 'The entreprise field is required.' })
  @IsString()
  @MaxLength(255)
  entreprise: string;

  @IsOptional()
  commercial_id?: number;
}
