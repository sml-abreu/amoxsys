// Interface de Operação Pendente: representa ações em andamento/recuperação
export interface PendingOperation {
  id: string;
  type: 'CREATE_ENTRY' | 'UPDATE_ENTRY' | 'DELETE_ENTRY' | 'CREATE_REQUEST' | 'UPDATE_REQUEST' | 'DELETE_REQUEST';
  productId: string;
  data: any;
  timestamp: string;
}