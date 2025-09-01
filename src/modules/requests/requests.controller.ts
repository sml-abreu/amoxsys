import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { RequestsService } from './requests.service';
import { ProductsService } from '../products/products.service';
import { UsersService } from '../users/users.service';
import { DepartmentsService } from '../departments/departments.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { SessionGuard } from '../../common/guards/session.guard';

// Controlador de Requisições de uso/consumo (rotas protegidas por sessão)
@Controller('api/requests')
@UseGuards(SessionGuard)
export class RequestsController {
  // Injeta serviços necessários: requisições, produtos, usuários e setores
  constructor(
    private readonly requestsService: RequestsService,
    private readonly productsService: ProductsService,
    private readonly usersService: UsersService,
    private readonly departmentsService: DepartmentsService,
  ) {}

  // Cria uma nova requisição
  @Post()
  create(@Body() createRequestDto: CreateRequestDto) {
    return this.requestsService.create(createRequestDto);
  }

  // Lista requisições com filtros opcionais (departmentId, userId, productId, period)
  @Get()
  findAll(
    @Query('departmentId') departmentId?: string,
    @Query('userId') userId?: string,
    @Query('productId') productId?: string,
    @Query('period') period?: string
  ) {
    return this.requestsService.findAll(departmentId, userId, productId, period);
  }

  // Exporta as requisições para CSV respeitando os filtros informados
  @Get('export')
  async exportCsv(
    @Res() res: Response,
    @Query('departmentId') departmentId?: string,
    @Query('userId') userId?: string,
    @Query('productId') productId?: string,
    @Query('period') period?: string
  ) {
    // Busca dados filtrados e catálogos auxiliares para enriquecer o CSV
    const requests = await this.requestsService.findAll(departmentId, userId, productId, period);
    const products = await this.productsService.findAll();
    const users = await this.usersService.findAll();
    const departments = await this.departmentsService.findAll();
    
    // Monta conteúdo CSV com cabeçalho e linhas formatadas
    const csvContent = [
      'Department,User,Product,Quantity,Request Date',
      ...requests.map(request => {
        const product = products.find(p => p.id === request.productId);
        const user = users.find(u => u.id === request.userId);
        const department = departments.find(d => d.id === request.departmentId);
        return `"${department?.name || 'N/A'}","${user?.name || 'N/A'}","${product?.description || 'N/A'}","${request.quantity}","${new Date(request.requestDate).toLocaleDateString('pt-BR')}"`;
      })
    ].join('\n');

    // Cabeçalhos e BOM para compatibilidade com Excel
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=requests.csv');
    res.send('\uFEFF' + csvContent);
  }

  // Retorna uma requisição pelo ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.requestsService.findOne(id);
  }

  // Atualiza dados de uma requisição existente
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRequestDto: UpdateRequestDto) {
    return this.requestsService.update(id, updateRequestDto);
  }

  // Remove uma requisição e ajusta a quantidade do produto
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.requestsService.remove(id);
  }
}