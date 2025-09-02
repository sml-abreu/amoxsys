import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { SessionGuard } from '../../common/guards/session.guard';

// Controlador de consulta de CNPJ com cache em CSV
@UseGuards(SessionGuard)
@Controller('api/suppliers')
export class SuppliersController {
  constructor(private readonly suppliers: SuppliersService) {}

  // GET /api/suppliers/cnpj/:cnpj
  @Get('cnpj/:cnpj')
  async getByCnpj(@Param('cnpj') cnpj: string) {
    return this.suppliers.resolveSupplierByCnpj(cnpj);
  }
}
