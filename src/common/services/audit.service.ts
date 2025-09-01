import { Injectable } from '@nestjs/common';
import { CsvService } from './csv.service';
import { AuditLog } from '../interfaces/audit.interface';
import { v4 as uuidv4 } from 'uuid';

// Serviço de Auditoria: registra e consulta logs persistidos em CSV
@Injectable()
export class AuditService {
  // Injeta o serviço de CSV para escrita/leitura dos logs
  constructor(private readonly csvService: CsvService) {}

  // Registra um novo log de auditoria com metadados da ação
  async registerLog(
    action: string,
    entity: string,
    entityId: string,
    details: any,
  ): Promise<void> {
    const log: AuditLog = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      action,
      entity,
      entityId,
      details: JSON.stringify(details),
    };

    const headers = [
      { id: 'id', title: 'id' },
      { id: 'timestamp', title: 'timestamp' },
      { id: 'action', title: 'action' },
      { id: 'entity', title: 'entity' },
      { id: 'entityId', title: 'entityId' },
      { id: 'details', title: 'details' },
    ];

    await this.csvService.appendCsv('audit.csv', [log], headers);
  }

  // Retorna os logs ordenados por data (desc) com limite opcional
  async getLogs(limit = 10): Promise<AuditLog[]> {
    const logs = await this.csvService.readCsv<AuditLog>('audit.csv');
    return logs
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }
}