import { Module } from '@nestjs/common';
import { DepartmentsController } from './departments.controller';
import { DepartmentsService } from './departments.service';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { SessionModule } from '../session/session.module';

// Módulo de Setores: agrupa controller, service e serviços utilitários
@Module({
  // Importa o módulo de sessão para proteção por guard
  imports: [SessionModule],
  // Controlador responsável pelas rotas de setores
  controllers: [DepartmentsController],
  // Providers necessários (serviço de setores + CSV e auditoria)
  providers: [DepartmentsService, CsvService, AuditService],
  // Exporta o serviço para uso em outros módulos
  exports: [DepartmentsService],
})
export class DepartmentsModule {}