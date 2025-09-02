import { IsString, IsNotEmpty, IsNumber, IsPositive, IsDateString, Length, Min, Max } from 'class-validator';

// DTO de criação de entrada
export class CreateEntryDto {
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

  // Nome do fornecedor
  @IsString()
  @IsNotEmpty()
  @Length(2, 100, { message: 'Fornecedor deve ter entre 2 e 100 caracteres' })
  supplier: string;
}