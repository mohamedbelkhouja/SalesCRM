import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateRendezVousDto {
  @IsNotEmpty({ message: 'The client id field is required.' })
  @IsInt()
  client_id: number;

  @IsNotEmpty({ message: 'The service id field is required.' })
  @IsInt()
  service_id: number;

  @IsOptional()
  @IsInt()
  contact_id?: number;

  @IsNotEmpty({ message: 'The date rdv field is required.' })
  @IsString()
  date_rdv: string;

  @IsNotEmpty({ message: 'The heure field is required.' })
  @IsString()
  heure: string;

  @IsOptional()
  @IsString()
  remarque?: string;

  @IsOptional()
  commercial_id?: number;
}
