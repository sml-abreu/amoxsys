import { Injectable } from '@nestjs/common';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { Product } from '../../common/interfaces/product.interface';
import { Entry } from '../../common/interfaces/entry.interface';
import { Request } from '../../common/interfaces/request.interface';

@Injectable()
// Serviço de Dashboard: consolida métricas de produtos, entradas, requisições e atividades
export class DashboardService {
  // Injeção dos serviços utilitários (CSV para leitura de dados e Auditoria para logs recentes)
  constructor(
    private readonly csvService: CsvService,
    private readonly auditService: AuditService,
  ) {}

  // Retorna estatísticas agregadas para o painel
  async getStatistics() {
    // Leitura de dados de produtos, entradas e requisições a partir dos CSVs
    const products = await this.csvService.readCsv<Product>('products.csv');
    const entries = await this.csvService.readCsv<Entry>('entries.csv');
    const requests = await this.csvService.readCsv<Request>('requests.csv');

    // Considera apenas produtos ativos (valores podem vir como boolean ou string)
    const activeProducts = products.filter(p => p.active === true || p.active === 'true');
    const lowStockProducts = activeProducts.filter(p => {
      const qty = Number(p.quantity);
      return qty > 0 && qty < 10;
    });
    const zeroStockProducts = activeProducts.filter(p => Number(p.quantity) === 0);

    // Entradas do último mês
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const lastMonthEntries = entries.filter(e => 
      new Date(e.entryDate) >= oneMonthAgo
    );

    // Requisições da última semana
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const lastWeekRequests = requests.filter(r => 
      new Date(r.requestDate) >= oneWeekAgo
    );

    // Atividades recentes
    const recentActivities = await this.auditService.getLogs(10);

    // Estrutura do resultado: métricas resumidas e últimas atividades com descrição amigável
    return {
      products: {
        total: activeProducts.length,
        lowStock: lowStockProducts.length,
        zeroStock: zeroStockProducts.length,
        status: lowStockProducts.length > 0 || zeroStockProducts.length > 0 ? 'alert' : 'adequate'
      },
      entries: {
        total: entries.length,
        lastMonth: lastMonthEntries.length
      },
      requests: {
        total: requests.length,
        lastWeek: lastWeekRequests.length
      },
      recentActivities: recentActivities.map(log => ({
        id: log.id,
        action: log.action,
        entity: log.entity,
        timestamp: log.timestamp,
        description: this.formatActivityDescription(log.action, log.entity)
      }))
    };
  }

  // Converte o código da ação em uma descrição curta em pt-BR
  private formatActivityDescription(action: string, entity: string): string {
    const actionMap = {
      'CREATE_PRODUCT': 'Produto criado',
      'UPDATE_PRODUCT': 'Produto atualizado',
      'UPDATE_PRODUCT_QUANTITY': 'Estoque atualizado',
      'DELETE_PRODUCT': 'Produto desativado',
      'CREATE_ENTRY': 'Entrada registrada',
      'UPDATE_ENTRY': 'Entrada atualizada',
      'DELETE_ENTRY': 'Entrada removida',
      'CREATE_REQUEST': 'Requisição criada',
      'UPDATE_REQUEST': 'Requisição atualizada',
      'DELETE_REQUEST': 'Requisição removida',
      'CREATE_DEPARTMENT': 'Setor criado',
      'UPDATE_DEPARTMENT': 'Setor atualizado',
      'DELETE_DEPARTMENT': 'Setor desativado',
      'REACTIVATE_DEPARTMENT': 'Setor reativado',
      'CREATE_USER': 'Usuário criado',
      'UPDATE_USER': 'Usuário atualizado',
      'DELETE_USER': 'Usuário desativado',
      'REACTIVATE_USER': 'Usuário reativado',
    };

    // Fallback genérico caso a ação não esteja mapeada
    return actionMap[action] || `${action} em ${entity}`;
  }
}