import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { AuditService } from '../../common/services/audit.service';
import { SessionGuard } from '../../common/guards/session.guard';

// Controller de Auditoria: expõe rotas para consulta de logs (protegidas por sessão)
@Controller('api/audit')
@UseGuards(SessionGuard)
export class AuditController {
  // Injeta o serviço de auditoria para leitura dos logs
  constructor(private readonly auditService: AuditService) {}

  // Retorna os logs mais recentes; parâmetro opcional "limit" (default 50)
  @Get('logs')
  getLogs(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    return this.auditService.getLogs(limitNum);
  }
}