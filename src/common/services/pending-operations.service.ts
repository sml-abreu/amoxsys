import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { PendingOperation } from '../interfaces/pending-operation.interface';
import { v4 as uuidv4 } from 'uuid';

// Serviço para controle de operações pendentes e lock por produto (persistência em JSON)
@Injectable()
export class PendingOperationsService {
  // Logger para acompanhamento das operações
  private readonly logger = new Logger(PendingOperationsService.name);
  // Caminho do arquivo de persistência de operações pendentes
  private readonly pendingFilePath = join(process.cwd(), 'data', 'pending_operations.json');
  // Mapa de locks por productId para evitar concorrência
  private readonly locks = new Map<string, boolean>();

  // Inicia operação: cria lock, persiste e retorna operationId
  async startOperation(type: PendingOperation['type'], productId: string, data: any): Promise<string> {
    // Verificar se já existe uma operação pendente para este produto
    if (this.locks.get(productId)) {
      throw new Error(`Operação já em andamento para o produto ${productId}. Aguarde a conclusão da operação anterior.`);
    }

    const operationId = uuidv4();
    const operation: PendingOperation = {
      id: operationId,
      type,
      productId,
      data,
      timestamp: new Date().toISOString(),
    };

    // Marcar como locked
    this.locks.set(productId, true);

    // Salvar operação pendente
    await this.savePendingOperation(operation);

    this.logger.log(`Operação ${type} iniciada para produto ${productId} - ID: ${operationId}`);
    return operationId;
  }

  // Finaliza operação: remove lock e registro persistido
  async finishOperation(operationId: string, productId: string): Promise<void> {
    // Remover lock
    this.locks.delete(productId);

    // Remover operação pendente
    await this.removePendingOperation(operationId);

    this.logger.log(`Operação ${operationId} finalizada para produto ${productId}`);
  }

  // Marca falha: remove lock, remove registro e loga erro
  async failOperation(operationId: string, productId: string, error: string): Promise<void> {
    // Remover lock
    this.locks.delete(productId);

    // Remover operação pendente
    await this.removePendingOperation(operationId);

    this.logger.error(`Operação ${operationId} falhou para produto ${productId}: ${error}`);
  }

  // Persiste/atualiza lista de operações pendentes
  private async savePendingOperation(operation: PendingOperation): Promise<void> {
    try {
      await fs.mkdir(join(process.cwd(), 'data'), { recursive: true });
      const operations = await this.readPendingOperations();
      operations.push(operation);
      await fs.writeFile(this.pendingFilePath, JSON.stringify(operations, null, 2));
    } catch (error) {
      this.logger.error('Erro ao salvar operação pendente:', error);
      throw error;
    }
  }

  // Remove operação do arquivo de pendências
  private async removePendingOperation(operationId: string): Promise<void> {
    try {
      await fs.mkdir(join(process.cwd(), 'data'), { recursive: true });
      const operations = await this.readPendingOperations();
      const filteredOperations = operations.filter(op => op.id !== operationId);
      await fs.writeFile(this.pendingFilePath, JSON.stringify(filteredOperations, null, 2));
    } catch (error) {
      this.logger.error('Erro ao remover operação pendente:', error);
    }
  }

  // Lê operações pendentes do arquivo (ou retorna vazio)
  private async readPendingOperations(): Promise<PendingOperation[]> {
    try {
      const data = await fs.readFile(this.pendingFilePath, 'utf-8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  // Recupera/limpa pendências na inicialização do sistema
  async recoverPendingOperations(): Promise<void> {
    this.logger.log('Verificando operações pendentes...');
    const operations = await this.readPendingOperations();
    
    if (operations.length > 0) {
      this.logger.warn(`Encontradas ${operations.length} operações pendentes. Sistema será reinicializado.`);
      // Limpar todas as operações pendentes na inicialização
      await fs.writeFile(this.pendingFilePath, JSON.stringify([], null, 2));
    }
  }
}