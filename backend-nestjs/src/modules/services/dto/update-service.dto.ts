import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateServiceDto {
  @IsNotEmpty({ message: 'The name field is required.' })
  @IsString()
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;
}
