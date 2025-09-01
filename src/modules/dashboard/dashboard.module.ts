import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { SessionModule } from '../session/session.module';

// Módulo de Dashboard: expõe estatísticas agregadas do sistema
@Module({
  // Importa módulo de sessão para proteger rotas via guard
  imports: [SessionModule],
  // Controller responsável pelas rotas de métricas
  controllers: [DashboardController],
  // Providers necessários: serviço do dashboard + utilitários (CSV e auditoria)
  providers: [DashboardService, CsvService, AuditService],
})
export class DashboardModule {}