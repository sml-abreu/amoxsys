import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { UsersService } from './users.service';
import { DepartmentsService } from '../departments/departments.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { SessionGuard } from '../../common/guards/session.guard';

// Controller de Usuários: expõe rotas de gestão (protegidas por sessão)
@Controller('api/users')
@UseGuards(SessionGuard)
export class UsersController {
  // Injeta os serviços de usuários e setores (para exportação e validações)
  constructor(
    private readonly usersService: UsersService,
    private readonly departmentsService: DepartmentsService,
  ) {}

  // Cria um novo usuário
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // Lista usuários ativos, com filtro opcional por departmentId
  @Get()
  findAll(@Query('departmentId') departmentId?: string) {
    return this.usersService.findAll(departmentId);
  }

  // Exporta usuários para CSV (com BOM e cabeçalhos) respeitando o filtro de departmentId
  @Get('export')
  async exportCsv(@Res() res: Response, @Query('departmentId') departmentId?: string) {
    const users = await this.usersService.findAll(departmentId);
    const departments = await this.departmentsService.findAll();
    
    // Monta conteúdo CSV com colunas informativas
    const csvContent = [
      'Name,Registration,Position,Department,Created At',
      ...users.map(user => {
        const department = departments.find(d => d.id === user.departmentId);
        return `"${user.name}","${user.registration}","${user.position}","${department?.name || 'N/A'}","${new Date(user.createdAt).toLocaleString('pt-BR')}"`;
      })
    ].join('\n');

    // Define cabeçalhos e adiciona BOM para compatibilidade com Excel
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
    res.send('\uFEFF' + csvContent);
  }

  // Retorna um usuário pelo ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  // Atualiza dados de um usuário
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  // Realiza soft delete (desativa) de um usuário
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}