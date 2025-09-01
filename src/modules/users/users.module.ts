import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { SessionModule } from '../session/session.module';
import { DepartmentsModule } from '../departments/departments.module';

// Módulo de Usuários: centraliza rotas e serviços de gestão de usuários
@Module({
  // Importa sessão (guard) e módulo de setores para validações
  imports: [SessionModule, DepartmentsModule],
  // Controller que expõe endpoints de usuários
  controllers: [UsersController],
  // Providers: serviço de usuários e utilitários (CSV e auditoria)
  providers: [UsersService, CsvService, AuditService],
  // Exporta o service para uso em outros módulos
  exports: [UsersService],
})
export class UsersModule {}