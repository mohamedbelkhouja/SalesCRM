import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class UpdateRendezVousDto {
  @IsNotEmpty({ message: 'The service id field is required.' })
  @IsInt()
  service_id: number;

  @IsNotEmpty({ message: 'The date rdv field is required.' })
  @IsString()
  date_rdv: string;

  @IsNotEmpty({ message: 'The heure field is required.' })
  @IsString()
  heure: string;

  @IsNotEmpty({ message: 'The etat field is required.' })
  @IsIn(['Planifié', 'Réalisé', 'Annulé'], {
    message: 'The selected etat is invalid.',
  })
  etat: string;

  @IsOptional()
  @IsIn(['Validé', 'Non validé'], {
    message: 'The selected resultat is invalid.',
  })
  resultat?: string;

  @IsOptional()
  @IsString()
  remarque?: string;
}
