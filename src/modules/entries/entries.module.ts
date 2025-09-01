import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { EntriesController } from './entries.controller';
import { EntriesService } from './entries.service';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { PendingOperationsService } from '../../common/services/pending-operations.service';
import { SessionModule } from '../session/session.module';
import { ProductsModule } from '../products/products.module';

// Módulo de Entradas: agrupa controller, service e dependências necessárias
@Module({
  // Importa sessão (guards) e módulo de produtos (para ajustes de estoque)
  imports: [SessionModule, ProductsModule, HttpModule],
  // Controlador responsável pelas rotas de entradas
  controllers: [EntriesController],
  // Providers: serviço de entradas + utilitários (CSV, auditoria e operações pendentes)
  providers: [EntriesService, CsvService, AuditService, PendingOperationsService],
  // Exporta o serviço para uso por outros módulos
  exports: [EntriesService],
})
export class EntriesModule {}