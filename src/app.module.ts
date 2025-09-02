import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { SessionModule } from './modules/session/session.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { UsersModule } from './modules/users/users.module';
import { ProductsModule } from './modules/products/products.module';
import { EntriesModule } from './modules/entries/entries.module';
import { RequestsModule } from './modules/requests/requests.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AuditModule } from './modules/audit/audit.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';

// Módulo raiz da aplicação: centraliza configuração e módulos de domínio
@Module({
  imports: [
    // Configuração global via variáveis de ambiente
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Servir frontend estático de public/ na raiz
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      exclude: ['/api(.*)'],
    }),
    // Módulos de funcionalidade
    SessionModule,
    DepartmentsModule,
    UsersModule,
    ProductsModule,
    EntriesModule,
    RequestsModule,
    DashboardModule,
    AuditModule,
    SuppliersModule,
  ],
  // Controller básico para health-check
  controllers: [AppController],
  providers: [],
})
export class AppModule {}