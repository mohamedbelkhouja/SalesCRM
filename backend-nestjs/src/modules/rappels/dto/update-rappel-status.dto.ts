import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateRappelStatusDto {
  @IsNotEmpty({ message: 'The etat field is required.' })
  @IsIn(['En attente', 'Traité', 'Non traité'], {
    message: 'The selected etat is invalid.',
  })
  etat: string;

  @IsOptional()
  @IsString()
  raison?: string;
}
