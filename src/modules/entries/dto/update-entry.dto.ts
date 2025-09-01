import { IsString, IsNotEmpty, IsNumber, IsPositive, IsDateString, Length, Min, Max } from 'class-validator';

// DTO de atualização de entrada
export class UpdateEntryDto {
  // ID do produto
  @IsString()
  @IsNotEmpty()
  productId: string;

  // Quantidade da entrada
  @IsNumber()
  @IsPositive()
  @Min(1, { message: 'Quantidade deve ser no mínimo 1' })
  @Max(999999, { message: 'Quantidade deve ser no máximo 999.999' })
  quantity: number;

  // Data da entrada (ISO)
  @IsDateString()
  entryDate: string;

  // CNPJ do fornecedor (será convertido para nome via API)
  @IsString()
  @IsNotEmpty()
  @Length(14, 18, { message: 'CNPJ deve ter entre 14 e 18 caracteres' })
  cnpj: string;
}