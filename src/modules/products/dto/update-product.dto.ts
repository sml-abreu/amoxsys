import { IsString, IsNotEmpty, IsEnum, Length } from 'class-validator';
import type { ProductType } from '../../../common/interfaces/product.interface';

// DTO de atualização de produto
export class UpdateProductDto {
  // Descrição do produto
  @IsString()
  @IsNotEmpty()
  @Length(2, 200, { message: 'Descrição deve ter entre 2 e 200 caracteres' })
  description: string;

  // Marca do produto
  @IsString()
  @IsNotEmpty()
  @Length(2, 100, { message: 'Marca deve ter entre 2 e 100 caracteres' })
  brand: string;

  // Tipo do produto (enum)
  @IsEnum(['maintenance', 'cleaning', 'packaging', 'office', 'ppe', 'electrical', 'plumbing', 'safety', 'store', 'chemicals'])
  type: ProductType;
}