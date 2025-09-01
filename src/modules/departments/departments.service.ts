import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { Department } from '../../common/interfaces/department.interface';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
// Serviço responsável pelas operações de Setores (persistência em CSV e auditoria)
export class DepartmentsService {
  // Injeção dos serviços utilitários (CSV e auditoria)
  constructor(
    private readonly csvService: CsvService,
    private readonly auditService: AuditService,
  ) {}

  // Cabeçalhos usados ao salvar o CSV de departamentos
  private readonly headers = [
    { id: 'id', title: 'id' },
    { id: 'name', title: 'name' },
    { id: 'description', title: 'description' },
    { id: 'active', title: 'active' },
    { id: 'createdAt', title: 'createdAt' },
    { id: 'updatedAt', title: 'updatedAt' },
  ];

  // Lista todos os setores ativos
  async findAll(): Promise<Department[]> {
    const departments = await this.csvService.readCsv<Department>('departments.csv');
    // Filtra apenas itens ativos (pode vir boolean ou string do CSV)
    return departments.filter(department => department.active === true || department.active === 'true');
  }

  // Busca um setor ativo pelo ID
  async findOne(id: string): Promise<Department> {
    const departments = await this.csvService.readCsv<Department>('departments.csv');
    const department = departments.find(d => d.id === id && (d.active === true || d.active === 'true'));
    
    if (!department) {
      throw new NotFoundException('Setor não encontrado');
    }
    
    return department;
  }

  // Cria um novo setor garantindo unicidade por nome
  async create(createDepartmentDto: CreateDepartmentDto): Promise<Department> {
    const departments = await this.csvService.readCsv<Department>('departments.csv');
    
    const normalizedName = createDepartmentDto.name.toLowerCase().trim();
    // Se já existe QUALQUER setor ativo com o mesmo nome, lançar conflito
    const activeExists = departments.some(
      d => d.name.toLowerCase().trim() === normalizedName && (d.active === true || d.active === 'true')
    );
    if (activeExists) {
      throw new ConflictException('Setor já existe e está ativo');
    }

    // Senão, se existe inativo com o mesmo nome, reativar
    const inactiveIndex = departments.findIndex(
      d => d.name.toLowerCase().trim() === normalizedName && !(d.active === true || d.active === 'true')
    );

    if (inactiveIndex !== -1) {
      const existing = departments[inactiveIndex];
      const oldDepartment = { ...existing };
      departments[inactiveIndex] = {
        ...existing,
        description: (createDepartmentDto.description ?? existing.description) || '',
        active: true,
        updatedAt: new Date().toISOString(),
      } as Department;

      await this.csvService.writeCsv('departments.csv', departments, this.headers);

      await this.auditService.registerLog(
        'REACTIVATE_DEPARTMENT',
        'Departments',
        existing.id,
        { old: oldDepartment, new: departments[inactiveIndex] }
      );

      return departments[inactiveIndex];
    }

    // Monta o objeto do novo setor
    const newDepartment: Department = {
      id: uuidv4(),
      name: createDepartmentDto.name,
      description: createDepartmentDto.description || '',
      active: true,
      createdAt: new Date().toISOString(),
    };

    departments.push(newDepartment);
    await this.csvService.writeCsv('departments.csv', departments, this.headers);

    // Registra log de auditoria da criação
    await this.auditService.registerLog(
      'CREATE_DEPARTMENT',
      'Departments',
      newDepartment.id,
      { department: newDepartment }
    );

    return newDepartment;
  }

  // Atualiza dados do setor
  async update(id: string, updateDepartmentDto: UpdateDepartmentDto): Promise<Department> {
    const departments = await this.csvService.readCsv<Department>('departments.csv');
    const index = departments.findIndex(d => d.id === id);
    
    if (index === -1 || !(departments[index].active === true || departments[index].active === 'true')) {
      throw new NotFoundException('Setor não encontrado');
    }

    // Verificar se o nome já existe em outro setor ativo
    const nameExists = departments.some(
      department => department.name.toLowerCase().trim() === updateDepartmentDto.name.toLowerCase().trim() && 
      department.id !== id && 
      (department.active === true || department.active === 'true')
    );
    
    if (nameExists) {
      throw new ConflictException('Já existe um setor com este nome');
    }

    const oldDepartment = { ...departments[index] };
    
    departments[index] = {
      ...departments[index],
      name: updateDepartmentDto.name,
      description: updateDepartmentDto.description || departments[index].description,
      updatedAt: new Date().toISOString(),
    };

    await this.csvService.writeCsv('departments.csv', departments, this.headers);

    // Registra log de auditoria da atualização
    await this.auditService.registerLog(
      'UPDATE_DEPARTMENT',
      'Departments',
      id,
      { old: oldDepartment, new: departments[index] }
    );

    return departments[index];
  }

  // Realiza soft delete do setor
  async remove(id: string): Promise<void> {
    const departments = await this.csvService.readCsv<Department>('departments.csv');
    const index = departments.findIndex(d => d.id === id);
    
    if (index === -1 || !(departments[index].active === true || departments[index].active === 'true')) {
      throw new NotFoundException('Setor não encontrado');
    }

    const oldDepartment = { ...departments[index] };
    
    // Soft delete
    departments[index].active = false;
    departments[index].updatedAt = new Date().toISOString();

    await this.csvService.writeCsv('departments.csv', departments, this.headers);

    // Registra log de auditoria da remoção
    await this.auditService.registerLog(
      'DELETE_DEPARTMENT',
      'Departments',
      id,
      { department: oldDepartment }
    );
  }
}