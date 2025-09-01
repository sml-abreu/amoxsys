import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Res } from '@nestjs/common';
import type { Response } from 'express';
import { DepartmentsService } from './departments.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { SessionGuard } from '../../common/guards/session.guard';

// Controlador de Setores (rotas protegidas pelo SessionGuard)
@Controller('api/departments')
@UseGuards(SessionGuard)
export class DepartmentsController {
  // Injeta o serviço de departamentos
  constructor(private readonly departmentsService: DepartmentsService) {}

  // Cria um novo setor
  @Post()
  create(@Body() createDepartmentDto: CreateDepartmentDto) {
    return this.departmentsService.create(createDepartmentDto);
  }

  // Lista todos os setores ativos
  @Get()
  findAll() {
    return this.departmentsService.findAll();
  }

  // Exporta a lista de setores para CSV
  @Get('export')
  async exportCsv(@Res() res: Response) {
    // Busca setores ativos
    const departments = await this.departmentsService.findAll();
    
    // Monta conteúdo CSV com cabeçalho e linhas
    const csvContent = [
      'Name,Description,Created At',
      ...departments.map(department => 
        // Linha formatada com data local (pt-BR)
        `"${department.name}","${department.description || ''}","${new Date(department.createdAt).toLocaleString('pt-BR')}"`
      )
    ].join('\n');

    // Cabeçalhos para download do arquivo CSV
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=departments.csv');
    // Adiciona BOM para compatibilidade com Excel
    res.send('\uFEFF' + csvContent);
  }

  // Retorna um setor pelo ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.departmentsService.findOne(id);
  }

  // Atualiza dados de um setor
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDepartmentDto: UpdateDepartmentDto) {
    return this.departmentsService.update(id, updateDepartmentDto);
  }

  // Remove um setor (soft delete)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.departmentsService.remove(id);
  }
}