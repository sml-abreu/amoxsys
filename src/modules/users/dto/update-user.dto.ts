import { IsString, IsNotEmpty, Length, Matches } from 'class-validator';

// DTO de atualização de usuário
export class UpdateUserDto {
  // Nome do usuário
  @IsString()
  @IsNotEmpty()
  @Length(2, 100, { message: 'Nome deve ter entre 2 e 100 caracteres' })
  name: string;

  // Matrícula (apenas letras e números)
  @IsString()
  @IsNotEmpty()
  @Length(3, 20, { message: 'Matrícula deve ter entre 3 e 20 caracteres' })
  @Matches(/^[A-Za-z0-9]+$/, { message: 'Matrícula deve conter apenas letras e números' })
  registration: string;

  // Cargo do usuário
  @IsString()
  @IsNotEmpty()
  @Length(2, 100, { message: 'Cargo deve ter entre 2 e 100 caracteres' })
  position: string;

  // Departamento ao qual o usuário pertence
  @IsString()
  @IsNotEmpty()
  departmentId: string;
}