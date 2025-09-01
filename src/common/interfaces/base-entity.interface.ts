// Interface base para entidades com controle de status e auditoria de datas
export interface BaseEntity {
  id: string;
  active: boolean | string;
  createdAt: string;
  updatedAt?: string;
}