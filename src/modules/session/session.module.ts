import { Module } from '@nestjs/common';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';

// Módulo de Sessão: centraliza geração/validação de token para proteger rotas
@Module({
  // Controller que expõe endpoint para gerar token
  controllers: [SessionController],
  // Provider responsável por persistir e validar o token
  providers: [SessionService],
  // Exporta o serviço para uso em guards e outros módulos
  exports: [SessionService],
})
export class SessionModule {}