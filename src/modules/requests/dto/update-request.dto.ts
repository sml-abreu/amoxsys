import { IsString, IsNotEmpty, IsNumber, IsPositive, IsDateString, Min, Max } from 'class-validator';

// DTO de atualização de requisição
export class UpdateRequestDto {
  // ID do produto solicitado
  @IsString()
  @IsNotEmpty()
  productId: string;

  // ID do usuário que solicita
  @IsString()
  @IsNotEmpty()
  userId: string;

  // ID do departamento solicitante
  @IsString()
  @IsNotEmpty()
  departmentId: string;

  // Quantidade solicitada
  @IsNumber()
  @IsPositive()
  @Min(1, { message: 'Quantidade deve ser no mínimo 1' })
  @Max(999999, { message: 'Quantidade deve ser no máximo 999.999' })
  quantity: number;

  // Data da requisição (ISO)
  @IsDateString()
  requestDate: string;
}