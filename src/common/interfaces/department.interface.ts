import { BaseEntity } from './base-entity.interface';

// Interface de Departamento: herda campos base e define dados de identificação
export interface Department extends BaseEntity {
  name: string;
  description?: string;
}