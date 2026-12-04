import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateRappelDto {
  @IsNotEmpty({ message: 'The client id field is required.' })
  @IsInt()
  client_id: number;

  @IsNotEmpty({ message: 'The service id field is required.' })
  @IsInt()
  service_id: number;

  @IsNotEmpty({ message: 'The date rappel field is required.' })
  @IsString()
  date_rappel: string;
}
