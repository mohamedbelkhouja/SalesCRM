import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateContactDto {
  @IsNotEmpty({ message: 'The client id field is required.' })
  @IsInt()
  client_id: number;

  @IsNotEmpty({ message: 'The service id field is required.' })
  @IsInt()
  service_id: number;

  @IsNotEmpty({ message: 'The date contact field is required.' })
  @IsString()
  date_contact: string;

  @IsNotEmpty({ message: 'The type contact field is required.' })
  @IsIn(['Appel', 'Email', 'Visite'], {
    message: 'The selected type contact is invalid.',
  })
  type_contact: string;

  @IsNotEmpty({ message: 'The duree field is required.' })
  @IsInt()
  @Min(1)
  duree: number;

  @IsOptional()
  @IsString()
  remarque?: string;

  @IsNotEmpty({ message: 'The avis field is required.' })
  @IsIn(['Intéressé', 'Non intéressé'], {
    message: 'The selected avis is invalid.',
  })
  avis: string;

  @IsOptional()
  @IsString()
  date_rappel?: string;
}
