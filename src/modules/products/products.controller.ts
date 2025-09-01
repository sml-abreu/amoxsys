import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { SessionGuard } from '../../common/guards/session.guard';
import type { ProductType } from '../../common/interfaces/product.interface';

// Controlador de Produtos (rotas protegidas pelo SessionGuard)
@Controller('api/products')
@UseGuards(SessionGuard)
export class ProductsController {
  // Injeta o serviço de produtos
  constructor(private readonly productsService: ProductsService) {}

  // Cria um novo produto
  @Post()
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  // Lista produtos com filtros opcionais de tipo e estoque
  @Get()
  findAll(
    @Query('type') type?: ProductType,
    @Query('stock') stock?: 'zero' | 'low' | 'all'
  ) {
    return this.productsService.findAll(type, stock);
  }

  // Exporta a lista de produtos para CSV
  @Get('export')
  async exportCsv(
    @Res() res: Response,
    @Query('type') type?: ProductType,
    @Query('stock') stock?: 'zero' | 'low' | 'all'
  ) {
    // Busca os produtos com filtros aplicados
    const products = await this.productsService.findAll(type, stock);
    
    // Monta conteúdo CSV com cabeçalho e linhas
    const csvContent = [
      'Description,Brand,Type,Quantity,Created At',
      ...products.map(product => 
        // Gera linha formatada e data local em pt-BR
        `"${product.description}","${product.brand}","${product.type}","${product.quantity}","${new Date(product.createdAt).toLocaleString('pt-BR')}"`
      )
    ].join('\n');

    // Define cabeçalhos para download do arquivo CSV
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
    // Adiciona BOM para compatibilidade com Excel
    res.send('\uFEFF' + csvContent);
  }

  // Retorna um produto pelo ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  // Atualiza dados de um produto (exceto quantidade)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  // Remove um produto (soft delete)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}