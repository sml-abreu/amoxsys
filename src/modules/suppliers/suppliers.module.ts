import { Module } from '@nestjs/common';
import { SuppliersController } from './suppliers.controller';
import { SuppliersService } from './suppliers.service';
import { CsvService } from '../../common/services/csv.service';
import { SessionModule } from '../session/session.module';

// Módulo de Fornecedores/CNPJ
@Module({
  imports: [SessionModule],
  controllers: [SuppliersController],
  providers: [SuppliersService, CsvService],
  exports: [SuppliersService],
})
export class SuppliersModule {}
