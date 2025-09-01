import { BaseEntity } from './base-entity.interface';

// Interface de Usuário: herda campos base e define dados funcionais do colaborador
export interface User extends BaseEntity {
  name: string;
  registration: string;
  position: string;
  departmentId: string;
  // Campos denormalizados (opcionais) para facilitar renderização no frontend
  departmentName?: string;
  departmentActive?: boolean;
}