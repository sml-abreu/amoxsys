import { IsString, IsNotEmpty, IsOptional, Length } from 'class-validator';

// DTO de atualização de departamento
export class UpdateDepartmentDto {
  // Nome do departamento
  @IsString()
  @IsNotEmpty()
  @Length(2, 100, { message: 'Nome deve ter entre 2 e 100 caracteres' })
  name: string;

  // Descrição do departamento (opcional)
  @IsString()
  @IsOptional()
  @Length(0, 500, { message: 'Descrição deve ter no máximo 500 caracteres' })
  description?: string;
}