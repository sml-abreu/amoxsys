import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { PendingOperationsService } from './common/services/pending-operations.service';

// Função de inicialização da aplicação
async function bootstrap() {
  // Cria a instância do NestJS com o módulo raiz
  const app = await NestFactory.create(AppModule);
  
  // Habilita CORS para permitir acesso do frontend
  app.enableCors({
    origin: true, // aceita qualquer origem (ajustar em prod)
    credentials: true, // permite cookies/credenciais
  });
 
  // Habilita validação global (class-validator)
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // remove campos não permitidos
    forbidNonWhitelisted: true, // rejeita payloads com campos extras
    transform: true, // transforma tipos automaticamente
    transformOptions: {
      enableImplicitConversion: true, // conversão implícita (ex.: string->number)
    },
  }));
 
  // Recupera/limpa operações pendentes ao subir o servidor
  const pendingOperationsService = app.get(PendingOperationsService);
  await pendingOperationsService.recoverPendingOperations();
 
  // Sobe o servidor HTTP na porta 3000
  await app.listen(3000, '0.0.0.0');
  // Logs de inicialização (endereços úteis)
  console.log('🚀 Servidor AMOX rodando na porta 3000');
  console.log('📊 Dashboard: http://localhost:3000');
  console.log('🔗 API: http://localhost:3000/api');
}
bootstrap();