import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditService } from '../../common/services/audit.service';
import { CsvService } from '../../common/services/csv.service';
import { SessionModule } from '../session/session.module';

// Módulo de Auditoria: expõe endpoints de leitura de logs
@Module({
  // Importa módulo de sessão para proteger rotas
  imports: [SessionModule],
  // Controller que disponibiliza as rotas de auditoria
  controllers: [AuditController],
  // Providers necessários para leitura/escrita de logs (CSV)
  providers: [AuditService, CsvService],
})
export class AuditModule {}