import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { SessionService } from '../../modules/session/session.service';

// Guard de Sessão: exige token Bearer válido para acessar rotas protegidas
@Injectable()
export class SessionGuard implements CanActivate {
  // Injeta o serviço de sessão para validar o token
  constructor(private readonly sessionService: SessionService) {}

  // Extrai o token do header Authorization e valida contra o token ativo salvo
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = request.headers.authorization?.replace('Bearer ', '');

    // Verifica se o token foi fornecido no header Authorization
    if (!token) {
      throw new UnauthorizedException('Token de sessão não fornecido');
    }

    // Valida o token contra o token ativo salvo
    const isValid = await this.sessionService.validateToken(token);
    if (!isValid) {
      throw new UnauthorizedException('Token de sessão inválido ou expirado');
    }

    return true;
  }
}