import { Controller, Post } from '@nestjs/common';
import { SessionService } from './session.service';

// Controller de Sessão: expõe endpoint para gerar token de acesso
@Controller('api/session')
export class SessionController {
  // Injeta o serviço de sessão que gerencia tokens em arquivo local
  constructor(private readonly sessionService: SessionService) {}

  // Gera e retorna um novo token de sessão
  @Post('token')
  async generateToken(): Promise<{ token: string }> {
    const token = await this.sessionService.generateNewToken();
    return { token };
  }
}