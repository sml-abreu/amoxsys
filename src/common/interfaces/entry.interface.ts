// Interface de Entrada de estoque: registra movimentações de entrada de produtos
export interface Entry {
  id: string;
  productId: string;
  quantity: number;
  entryDate: string;
  supplier: string; // Nome da empresa obtido via API
  createdAt: string;
  updatedAt?: string;
  // Campos denormalizados (opcionais) para facilitar renderização no frontend
  // Podem estar presentes quando o backend enriquece as respostas
  productDescription?: string;
  productActive?: boolean;
}