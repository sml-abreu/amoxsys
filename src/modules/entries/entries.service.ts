import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { PendingOperationsService } from '../../common/services/pending-operations.service';
import { ProductsService } from '../products/products.service';
import { Entry } from '../../common/interfaces/entry.interface';
import { CreateEntryDto } from './dto/create-entry.dto';
import { UpdateEntryDto } from './dto/update-entry.dto';
import { v4 as uuidv4 } from 'uuid';
import { firstValueFrom } from 'rxjs';

@Injectable()
// Serviço de Entradas: gerencia criação, listagem, atualização e remoção de entradas
export class EntriesService {
  // Injeção de serviços utilitários (CSV, auditoria, operações pendentes e produtos)
  constructor(
    private readonly httpService: HttpService,
    private readonly csvService: CsvService,
    private readonly auditService: AuditService,
    private readonly pendingOperationsService: PendingOperationsService,
    private readonly productsService: ProductsService,
  ) {}

  // Cabeçalhos usados na persistência CSV de entradas
  private readonly headers = [
    { id: 'id', title: 'id' },
    { id: 'productId', title: 'productId' },
    { id: 'quantity', title: 'quantity' },
    { id: 'entryDate', title: 'entryDate' },
    { id: 'supplier', title: 'supplier' },
    { id: 'createdAt', title: 'createdAt' },
    { id: 'updatedAt', title: 'updatedAt' },
  ];

  // Busca dados da empresa pelo CNPJ na API do Brasil API
  private async fetchCompanyData(cnpj: string): Promise<string> {
    try {
      // Remove caracteres especiais do CNPJ
      const cleanCnpj = cnpj.replace(/[^\d]/g, '');
      
      // Faz a requisição para a API do Brasil API
      const response = await firstValueFrom(
        this.httpService.get(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`)
      );
      
      const data = response.data;
      
      // Retorna nome fantasia se disponível, senão razão social
      return data.nome_fantasia || data.razao_social || 'Empresa não identificada';
    } catch (error) {
      console.error('Erro ao buscar dados do CNPJ:', error);
      // Em caso de erro, retorna uma mensagem genérica
      return 'Fornecedor não identificado';
    }
  }
  // Lista entradas com filtros opcionais (por produto e período)
  async findAll(productId?: string, period?: string): Promise<Entry[]> {
    const entries = await this.csvService.readCsv<Entry>('entries.csv');
    // Remove linhas vazias/malformadas que podem surgir do CSV
    let filteredEntries = entries.filter(e => 
      e && e.id && e.productId && e.entryDate && e.quantity !== undefined
    );
    
    if (productId) {
      filteredEntries = filteredEntries.filter(entry => entry.productId === productId);
    }
    
    if (period) {
      const now = new Date();
      let limitDate: Date;
      
      // Define data limite conforme o período solicitado
      switch (period) {
        case 'today':
          limitDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          limitDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          limitDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          limitDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          limitDate = new Date(0);
      }
      
      filteredEntries = filteredEntries.filter(entry => 
        new Date(entry.entryDate) >= limitDate
      );
    }
    
    // Enriquecer com descrição e status de ativo do produto
    const products = await this.csvService.readCsv<any>('products.csv');
    const productMap = new Map(products.map((p: any) => [p.id, p]));
    const enriched = filteredEntries.map(entry => {
      const p = productMap.get(entry.productId);
      return {
        ...entry,
        productDescription: p?.description,
        productActive: p ? (p.active === true || p.active === 'true') : undefined,
      } as Entry;
    });

    return enriched.sort((a, b) => 
      new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()
    );
  }

  // Busca uma entrada pelo ID
  async findOne(id: string): Promise<Entry> {
    const entries = await this.csvService.readCsv<Entry>('entries.csv');
    const entry = entries.find(e => e.id === id);
    
    if (!entry) {
      throw new NotFoundException('Entrada não encontrada');
    }
    
    // Enriquecer com descrição e status de ativo do produto
    const products = await this.csvService.readCsv<any>('products.csv');
    const p = products.find((x: any) => x.id === entry.productId);
    
    return {
      ...entry,
      productDescription: p?.description,
      productActive: p ? (p.active === true || p.active === 'true') : undefined,
    } as Entry;
  }

  // Cria uma nova entrada e ajusta o estoque do produto
  async create(createEntryDto: CreateEntryDto): Promise<Entry> {
    // Verificar se o produto existe e está ativo
    const product = await this.productsService.findOne(createEntryDto.productId);

    // Buscar dados da empresa pelo CNPJ
    const supplierName = await this.fetchCompanyData(createEntryDto.cnpj);
    // Inicia controle de operação pendente para consistência
    const operationId = await this.pendingOperationsService.startOperation(
      'CREATE_ENTRY',
      createEntryDto.productId,
      createEntryDto
    );

    try {
      // Monta o objeto da nova entrada
      const newEntry: Entry = {
        id: uuidv4(),
        productId: createEntryDto.productId,
        quantity: createEntryDto.quantity,
        entryDate: createEntryDto.entryDate,
        supplier: supplierName,
        createdAt: new Date().toISOString(),
      };

      // Transação: Criar entrada + Atualizar estoque
      const entries = await this.csvService.readCsv<Entry>('entries.csv');
      entries.push(newEntry);
      // Persiste a alteração em CSV
      await this.csvService.writeCsv('entries.csv', entries, this.headers);

      // Atualizar quantidade do produto
      const newQuantity = Number(product.quantity) + Number(createEntryDto.quantity);
      // Ajusta o estoque do produto
      await this.productsService.updateQuantity(createEntryDto.productId, newQuantity);

      // Registra log de auditoria da criação
      await this.auditService.registerLog(
        'CREATE_ENTRY',
        'Entries',
        newEntry.id,
        { entry: newEntry, previousQuantity: Number(product.quantity), newQuantity }
      );

      // Finaliza com sucesso a operação pendente
      await this.pendingOperationsService.finishOperation(operationId, createEntryDto.productId);

      return newEntry;
    } catch (error) {
      // Marca falha na operação pendente e propaga o erro
      await this.pendingOperationsService.failOperation(operationId, createEntryDto.productId, error.message);
      throw error;
    }
  }

  // Atualiza uma entrada existente e recalcula o estoque
  async update(id: string, updateEntryDto: UpdateEntryDto): Promise<Entry> {
    const entries = await this.csvService.readCsv<Entry>('entries.csv');
    const index = entries.findIndex(e => e.id === id);
    
    if (index === -1) {
      throw new NotFoundException('Entrada não encontrada');
    }

    const oldEntry = { ...entries[index] };

    // Bloquear mudança de produto para manter consistência de estoque
    if (updateEntryDto.productId !== oldEntry.productId) {
      throw new BadRequestException('Não é permitido alterar o produto de uma entrada. Exclua e recrie.');
    }

    // Verificar se o produto existe e está ativo (o mesmo da entrada antiga)
    const product = await this.productsService.findOne(oldEntry.productId);

    // Buscar dados da empresa pelo CNPJ
    const supplierName = await this.fetchCompanyData(updateEntryDto.cnpj);
    // Inicia operação pendente para atualização
    const operationId = await this.pendingOperationsService.startOperation(
      'UPDATE_ENTRY',
      oldEntry.productId,
      { oldEntry, updateEntryDto }
    );

    try {
      // Calcular diferença de quantidade
      const difference = Number(updateEntryDto.quantity) - Number(oldEntry.quantity);

      // Atualizar entrada
      entries[index] = {
        ...entries[index],
        productId: updateEntryDto.productId,
        quantity: Number(updateEntryDto.quantity),
        entryDate: updateEntryDto.entryDate,
        supplier: supplierName,
        updatedAt: new Date().toISOString(),
      };

      // Persiste a alteração em CSV
      await this.csvService.writeCsv('entries.csv', entries, this.headers);

      // Atualizar quantidade do produto
      const newQuantity = Number(product.quantity) + Number(difference);
      // Validar para não permitir estoque negativo
      if (newQuantity < 0) {
        throw new BadRequestException('Atualização resultaria em estoque negativo');
      }
      // Aplica ajuste no estoque do produto
      await this.productsService.updateQuantity(oldEntry.productId, newQuantity);

      // Registra log de auditoria da atualização
      await this.auditService.registerLog(
        'UPDATE_ENTRY',
        'Entries',
        id,
        { 
          old: oldEntry, 
          new: entries[index], 
          difference,
          previousQuantity: Number(product.quantity),
          newQuantity 
        }
      );

      // Finaliza com sucesso a operação pendente
      await this.pendingOperationsService.finishOperation(operationId, oldEntry.productId);

      return entries[index];
    } catch (error) {
      // Marca falha na operação pendente e propaga o erro
      await this.pendingOperationsService.failOperation(operationId, oldEntry.productId, error.message);
      throw error;
    }
  }

  // Remove uma entrada e reverte o impacto no estoque
  async remove(id: string): Promise<void> {
    const entries = await this.csvService.readCsv<Entry>('entries.csv');
    const index = entries.findIndex(e => e.id === id);
    
    if (index === -1) {
      throw new NotFoundException('Entrada não encontrada');
    }

    const entry = entries[index];
    const product = await this.productsService.findOne(entry.productId);

    // Inicia operação pendente para exclusão
    const operationId = await this.pendingOperationsService.startOperation(
      'DELETE_ENTRY',
      entry.productId,
      entry
    );

    try {
      // Calcular novo estoque e validar antes de alterar CSV
      const newQuantity = Number(product.quantity) - Number(entry.quantity);
      if (newQuantity < 0) {
        throw new BadRequestException('Não é possível excluir esta entrada, pois resultaria em estoque negativo');
      }
      
      // Remover entrada
      entries.splice(index, 1);
      // Persiste remoção no CSV
      await this.csvService.writeCsv('entries.csv', entries, this.headers);
      
      // Atualiza estoque do produto após remoção
      await this.productsService.updateQuantity(entry.productId, newQuantity);

      // Registra log de auditoria da exclusão
      await this.auditService.registerLog(
        'DELETE_ENTRY',
        'Entries',
        id,
        { 
          entry, 
          previousQuantity: product.quantity,
          newQuantity 
        }
      );

      // Finaliza com sucesso a operação pendente
      await this.pendingOperationsService.finishOperation(operationId, entry.productId);
    } catch (error) {
      // Marca falha na operação pendente e propaga o erro
      await this.pendingOperationsService.failOperation(operationId, entry.productId, error.message);
      throw error;
    }
  }
}