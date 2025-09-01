import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { PendingOperationsService } from '../../common/services/pending-operations.service';
import { ProductsService } from '../products/products.service';
import { UsersService } from '../users/users.service';
import { DepartmentsService } from '../departments/departments.service';
import { Request } from '../../common/interfaces/request.interface';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { v4 as uuidv4 } from 'uuid';

// Serviço de Requisições: gerencia criação/consulta/atualização/remoção e ajuste de estoque
@Injectable()
export class RequestsService {
  // Injeção de serviços utilitários (CSV, auditoria, operações pendentes e domínios)
  constructor(
    private readonly csvService: CsvService,
    private readonly auditService: AuditService,
    private readonly pendingOperationsService: PendingOperationsService,
    private readonly productsService: ProductsService,
    private readonly usersService: UsersService,
    private readonly departmentsService: DepartmentsService,
  ) {}

  // Cabeçalhos do CSV de requisições (mantêm a ordem e nome das colunas)
  private readonly headers = [
    { id: 'id', title: 'id' },
    { id: 'productId', title: 'productId' },
    { id: 'userId', title: 'userId' },
    { id: 'departmentId', title: 'departmentId' },
    { id: 'quantity', title: 'quantity' },
    { id: 'requestDate', title: 'requestDate' },
    { id: 'createdAt', title: 'createdAt' },
    { id: 'updatedAt', title: 'updatedAt' },
  ];

  // Lista requisições aplicando filtros opcionais e período
  async findAll(
    departmentId?: string, 
    userId?: string, 
    productId?: string, 
    period?: string
  ): Promise<Request[]> {
    const requests = await this.csvService.readCsv<Request>('requests.csv');
    // Remove linhas vazias/malformadas que podem surgir do CSV
    let filteredRequests = requests.filter(r => 
      r && r.id && r.productId && r.userId && r.departmentId && r.requestDate
    );
    
    // Filtros por entidade: setor, usuário e produto
    if (departmentId) {
      filteredRequests = filteredRequests.filter(req => req.departmentId === departmentId);
    }
    
    if (userId) {
      filteredRequests = filteredRequests.filter(req => req.userId === userId);
    }
    
    if (productId) {
      filteredRequests = filteredRequests.filter(req => req.productId === productId);
    }
    
    // Filtro por período: hoje, semana, mês, ano (padrão: sem limite)
    if (period) {
      const now = new Date();
      let limitDate: Date;
      
      // Calcula data limite de acordo com o período informado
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
      
      filteredRequests = filteredRequests.filter(req => 
        new Date(req.requestDate) >= limitDate
      );
    }
    
    // Enriquecer com nomes e flags de ativo (join no backend)
    const [products, users, departments] = await Promise.all([
      this.csvService.readCsv<any>('products.csv'),
      this.csvService.readCsv<any>('users.csv'),
      this.csvService.readCsv<any>('departments.csv'),
    ]);

    const productMap = new Map(products.map((p: any) => [p.id, p]));
    const userMap = new Map(users.map((u: any) => [u.id, u]));
    const departmentMap = new Map(departments.map((d: any) => [d.id, d]));

    const enriched = filteredRequests.map(req => {
      const p = productMap.get(req.productId);
      const u = userMap.get(req.userId);
      const d = departmentMap.get(req.departmentId);
      return {
        ...req,
        productDescription: p?.description,
        productActive: p ? (p.active === true || p.active === 'true') : undefined,
        userName: u?.name,
        userActive: u ? (u.active === true || u.active === 'true') : undefined,
        departmentName: d?.name,
        departmentActive: d ? (d.active === true || d.active === 'true') : undefined,
      } as Request;
    });

    // Ordena da requisição mais recente para a mais antiga
    return enriched.sort((a, b) => 
      new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime()
    );
  }

  // Busca uma requisição por ID; lança erro 404 caso não exista
  async findOne(id: string): Promise<Request> {
    const requests = await this.csvService.readCsv<Request>('requests.csv');
    const request = requests.find(r => r.id === id);
    
    if (!request) {
      throw new NotFoundException('Requisição não encontrada');
    }

    // Enriquecer com nomes e flags de ativo
    const [products, users, departments] = await Promise.all([
      this.csvService.readCsv<any>('products.csv'),
      this.csvService.readCsv<any>('users.csv'),
      this.csvService.readCsv<any>('departments.csv'),
    ]);
    const p = products.find((x: any) => x.id === request.productId);
    const u = users.find((x: any) => x.id === request.userId);
    const d = departments.find((x: any) => x.id === request.departmentId);

    return {
      ...request,
      productDescription: p?.description,
      productActive: p ? (p.active === true || p.active === 'true') : undefined,
      userName: u?.name,
      userActive: u ? (u.active === true || u.active === 'true') : undefined,
      departmentName: d?.name,
      departmentActive: d ? (d.active === true || d.active === 'true') : undefined,
    } as Request;
  }

  // Cria requisição, valida estoque e registra auditoria (transação com atualização de produto)
  async create(createRequestDto: CreateRequestDto): Promise<Request> {
    // Verificar se produto, usuário e setor existem e estão ativos
    const product = await this.productsService.findOne(createRequestDto.productId);
    await this.usersService.findOne(createRequestDto.userId);
    await this.departmentsService.findOne(createRequestDto.departmentId);

    // Verificar se há estoque suficiente
    if (Number(product.quantity) < Number(createRequestDto.quantity)) {
      throw new BadRequestException(`Estoque insuficiente. Disponível: ${product.quantity}, Solicitado: ${createRequestDto.quantity}`);
    }

    // Inicia controle de operação para garantir consistência em caso de falha
    const operationId = await this.pendingOperationsService.startOperation(
      'CREATE_REQUEST',
      createRequestDto.productId,
      createRequestDto
    );

    try {
      // Monta o registro da requisição com timestamps
      const newRequest: Request = {
        id: uuidv4(),
        productId: createRequestDto.productId,
        userId: createRequestDto.userId,
        departmentId: createRequestDto.departmentId,
        quantity: Number(createRequestDto.quantity),
        requestDate: createRequestDto.requestDate,
        createdAt: new Date().toISOString(),
      };

      // Transação: Criar requisição + Atualizar estoque
      const requests = await this.csvService.readCsv<Request>('requests.csv');
      requests.push(newRequest);
      await this.csvService.writeCsv('requests.csv', requests, this.headers);

      // Atualiza estoque do produto subtraindo a quantidade solicitada
      const newQuantity = Number(product.quantity) - Number(createRequestDto.quantity);
      await this.productsService.updateQuantity(createRequestDto.productId, newQuantity);

      // Registra auditoria com dados do impacto no estoque
      await this.auditService.registerLog(
        'CREATE_REQUEST',
        'Requests',
        newRequest.id,
        { request: newRequest, previousQuantity: Number(product.quantity), newQuantity }
      );

      // Marca a operação como concluída com sucesso
      await this.pendingOperationsService.finishOperation(operationId, createRequestDto.productId);

      return newRequest;
    } catch (error) {
      await this.pendingOperationsService.failOperation(operationId, createRequestDto.productId, error.message);
      throw error;
    }
  }

  // Atualiza dados da requisição e ajusta diferença no estoque
  async update(id: string, updateRequestDto: UpdateRequestDto): Promise<Request> {
    // Carregar requisição atual
    const requests = await this.csvService.readCsv<Request>('requests.csv');
    const index = requests.findIndex(r => r.id === id);
    
    if (index === -1) {
      throw new NotFoundException('Requisição não encontrada');
    }

    const oldRequest = { ...requests[index] };

    // Bloquear mudança de produto
    if (updateRequestDto.productId !== oldRequest.productId) {
      throw new BadRequestException('Não é permitido alterar o produto de uma requisição. Exclua e recrie.');
    }

    // Verificar se usuário e setor existem e estão ativos
    await this.usersService.findOne(updateRequestDto.userId);
    await this.departmentsService.findOne(updateRequestDto.departmentId);

    // Buscar produto atual (igual ao da requisição antiga)
    const product = await this.productsService.findOne(oldRequest.productId);

    // Calcula a diferença de quantidade para ajustar o estoque
    const difference = Number(updateRequestDto.quantity) - Number(oldRequest.quantity);

    // Valida estoque somente quando a diferença é positiva (solicitando mais)
    if (difference > 0 && Number(product.quantity) < Number(difference)) {
      throw new BadRequestException(`Estoque insuficiente. Disponível: ${product.quantity}, Necessário: ${difference}`);
    }

    // Inicia controle de operação para atualizar a requisição
    const operationId = await this.pendingOperationsService.startOperation(
      'UPDATE_REQUEST',
      oldRequest.productId,
      { oldRequest, updateRequestDto }
    );

    try {
      // Atualizar requisição (mantendo o mesmo productId)
      requests[index] = {
        ...requests[index],
        productId: oldRequest.productId,
        userId: updateRequestDto.userId,
        departmentId: updateRequestDto.departmentId,
        quantity: Number(updateRequestDto.quantity),
        requestDate: updateRequestDto.requestDate,
        updatedAt: new Date().toISOString(),
      };

      await this.csvService.writeCsv('requests.csv', requests, this.headers);

      // Atualiza quantidade do produto subtraindo a diferença
      const newQuantity = Number(product.quantity) - Number(difference);
      await this.productsService.updateQuantity(oldRequest.productId, newQuantity);

      // Registra auditoria com dados antes/depois e impacto no estoque
      await this.auditService.registerLog(
        'UPDATE_REQUEST',
        'Requests',
        id,
        { 
          old: oldRequest, 
          new: requests[index], 
          difference,
          previousQuantity: Number(product.quantity),
          newQuantity 
        }
      );

      // Conclui a operação com sucesso
      await this.pendingOperationsService.finishOperation(operationId, oldRequest.productId);

      return requests[index];
    } catch (error) {
      await this.pendingOperationsService.failOperation(operationId, oldRequest.productId, error.message);
      throw error;
    }
  }

  // Remove requisição e devolve a quantidade ao estoque do produto
  async remove(id: string): Promise<void> {
    const requests = await this.csvService.readCsv<Request>('requests.csv');
    const index = requests.findIndex(r => r.id === id);
    
    if (index === -1) {
      throw new NotFoundException('Requisição não encontrada');
    }

    const request = requests[index];
    const product = await this.productsService.findOne(request.productId);

    // Inicia controle de operação para remoção
    const operationId = await this.pendingOperationsService.startOperation(
      'DELETE_REQUEST',
      request.productId,
      request
    );

    try {
      // Remover requisição
      requests.splice(index, 1);
      await this.csvService.writeCsv('requests.csv', requests, this.headers);

      // Devolve ao estoque a quantidade que havia sido requisitada
      const newQuantity = Number(product.quantity) + Number(request.quantity);
      await this.productsService.updateQuantity(request.productId, newQuantity);

      // Registra auditoria da remoção com ajuste de estoque
      await this.auditService.registerLog(
        'DELETE_REQUEST',
        'Requests',
        id,
        { 
          request, 
          previousQuantity: Number(product.quantity),
          newQuantity 
        }
      );

      // Finaliza a operação com sucesso
      await this.pendingOperationsService.finishOperation(operationId, request.productId);
    } catch (error) {
      await this.pendingOperationsService.failOperation(operationId, request.productId, error.message);
      throw error;
    }
  }
}