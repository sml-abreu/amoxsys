import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { SessionModule } from '../session/session.module';

// Módulo de Produtos: agrupa controller, service e dependências
@Module({
  // Importa SessionModule para uso de guard/autenticação
  imports: [SessionModule],
  // Controlador responsável pelas rotas de produtos
  controllers: [ProductsController],
  // Providers necessários: serviço de produtos e utilidades
  providers: [ProductsService, CsvService, AuditService],
  // Exporta o serviço para uso em outros módulos
  exports: [ProductsService],
})
export class ProductsModule {}