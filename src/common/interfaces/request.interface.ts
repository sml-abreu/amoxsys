// Interface de Requisição: representa pedido/saída de produto por usuário/departamento
export interface Request {
  id: string;
  productId: string;
  userId: string;
  departmentId: string;
  quantity: number;
  requestDate: string;
  createdAt: string;
  updatedAt?: string;
  // Campos denormalizados para facilitar renderização no frontend
  // Observação: podem não estar presentes em todos os endpoints
  productDescription?: string;
  productActive?: boolean;
  userName?: string;
  userActive?: boolean;
  departmentName?: string;
  departmentActive?: boolean;
}