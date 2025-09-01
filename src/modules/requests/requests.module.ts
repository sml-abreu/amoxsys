import { Module } from '@nestjs/common';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { PendingOperationsService } from '../../common/services/pending-operations.service';
import { SessionModule } from '../session/session.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import { DepartmentsModule } from '../departments/departments.module';

// Módulo de Requisições: centraliza regras de uso/consumo e integra com produtos/usuários/setores
@Module({
  // Importa módulos necessários (sessão p/ guard e domínios relacionados)
  imports: [SessionModule, ProductsModule, UsersModule, DepartmentsModule],
  // Controller que expõe rotas de requisições
  controllers: [RequestsController],
  // Providers: serviço de requisições e utilitários (CSV, auditoria, operações pendentes)
  providers: [RequestsService, CsvService, AuditService, PendingOperationsService],
  // Exporta o service para uso em outros módulos (se necessário)
  exports: [RequestsService],
})
export class RequestsModule {}