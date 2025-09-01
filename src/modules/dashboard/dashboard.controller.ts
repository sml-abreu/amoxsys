import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { SessionGuard } from '../../common/guards/session.guard';

// Controller do Dashboard: expõe endpoints de métricas (protegidos por sessão)
@Controller('api/dashboard')
@UseGuards(SessionGuard)
export class DashboardController {
  // Injeta o serviço de dashboard
  constructor(private readonly dashboardService: DashboardService) {}

  // Retorna estatísticas agregadas para alimentar o painel
  @Get('statistics')
  getStatistics() {
    return this.dashboardService.getStatistics();
  }
}