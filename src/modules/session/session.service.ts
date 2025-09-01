import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

interface SessionData {
  token: string;
  createdAt: string;
}

// Serviço de Sessão: gera, valida e recupera token persistido em arquivo JSON
@Injectable()
export class SessionService {
  // Logger para auditoria de eventos de sessão
  private readonly logger = new Logger(SessionService.name);
  // Caminho do arquivo onde o token ativo é armazenado
  private readonly sessionFilePath = join(process.cwd(), 'data', 'session.json');

  // Gera um novo token, salva em disco e retorna o valor
  async generateNewToken(): Promise<string> {
    const newToken = uuidv4();
    const sessionData: SessionData = {
      token: newToken,
      createdAt: new Date().toISOString(),
    };

    try {
      await fs.mkdir(join(process.cwd(), 'data'), { recursive: true });
      await fs.writeFile(this.sessionFilePath, JSON.stringify(sessionData, null, 2));
      this.logger.log(`Novo token de sessão gerado: ${newToken.substring(0, 8)}...`);
      return newToken;
    } catch (error) {
      this.logger.error('Erro ao gerar novo token:', error);
      throw error;
    }
  }

  // Valida se o token informado corresponde ao token ativo salvo em disco
  async validateToken(token: string): Promise<boolean> {
    try {
      const data = await fs.readFile(this.sessionFilePath, 'utf-8');
      const sessionData: SessionData = JSON.parse(data);
      return sessionData.token === token;
    } catch {
      return false;
    }
  }

  // Retorna o token ativo atual ou null se não existir
  async getActiveToken(): Promise<string | null> {
    try {
      const data = await fs.readFile(this.sessionFilePath, 'utf-8');
      const sessionData: SessionData = JSON.parse(data);
      return sessionData.token;
    } catch {
      return null;
    }
  }
}