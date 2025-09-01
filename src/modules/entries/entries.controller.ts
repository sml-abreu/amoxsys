import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { EntriesService } from './entries.service';
import { ProductsService } from '../products/products.service';
import { CreateEntryDto } from './dto/create-entry.dto';
import { UpdateEntryDto } from './dto/update-entry.dto';
import { SessionGuard } from '../../common/guards/session.guard';

// Controlador de Entradas de estoque (rotas protegidas por sessão)
@Controller('api/entries')
@UseGuards(SessionGuard)
export class EntriesController {
  // Injeta os serviços necessários (entradas e produtos)
  constructor(
    private readonly entriesService: EntriesService,
    private readonly productsService: ProductsService,
  ) {}

  // Cria uma nova entrada de produto no estoque
  @Post()
  create(@Body() createEntryDto: CreateEntryDto) {
    return this.entriesService.create(createEntryDto);
  }

  // Lista entradas com filtros opcionais por produto e período
  @Get()
  findAll(
    @Query('productId') productId?: string,
    @Query('period') period?: string
  ) {
    return this.entriesService.findAll(productId, period);
  }

  // Exporta as entradas para CSV, respeitando filtros
  @Get('export')
  async exportCsv(
    @Res() res: Response,
    @Query('productId') productId?: string,
    @Query('period') period?: string
  ) {
    // Busca dados filtrados e catálogo de produtos para enriquecer o CSV
    const entries = await this.entriesService.findAll(productId, period);
    const products = await this.productsService.findAll();
    
    // Monta conteúdo com cabeçalho e linhas formatadas
    const csvContent = [
      'Product,Quantity,Entry Date,Supplier',
      ...entries.map(entry => {
        const product = products.find(p => p.id === entry.productId);
        // Usa descrição do produto e data local (pt-BR)
        return `"${product?.description || 'N/A'}","${entry.quantity}","${new Date(entry.entryDate).toLocaleDateString('pt-BR')}","${entry.supplier}"`;
      })
    ].join('\n');

    // Cabeçalhos para download do CSV + BOM para Excel
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=entries.csv');
    res.send('\uFEFF' + csvContent);
  }

  // Retorna uma entrada pelo ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.entriesService.findOne(id);
  }

  // Atualiza dados de uma entrada
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateEntryDto: UpdateEntryDto) {
    return this.entriesService.update(id, updateEntryDto);
  }

  // Remove uma entrada e ajusta o estoque do produto
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.entriesService.remove(id);
  }
}