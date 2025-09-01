import { BaseEntity } from './base-entity.interface';

// Tipos de produto suportados (taxonomia do estoque)
export type ProductType = 
  | 'maintenance' 
  | 'cleaning' 
  | 'packaging' 
  | 'office' 
  | 'ppe' 
  | 'electrical' 
  | 'plumbing' 
  | 'safety' 
  | 'store' 
  | 'chemicals';

// Interface de Produto: herda campos base e define atributos de estoque
export interface Product extends BaseEntity {
  description: string;
  brand: string;
  type: ProductType;
  quantity: number;
}