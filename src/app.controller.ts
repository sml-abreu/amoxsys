import { Controller, Get } from '@nestjs/common';

// Controller raiz da aplicação
@Controller()
export class AppController {
  // Endpoint de health-check: status e timestamp ISO
  @Get('api/health')
  getHealth(): { status: string; timestamp: string } {
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
    };
  }
}