import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { DepartmentsService } from '../departments/departments.service';
import { User } from '../../common/interfaces/user.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { v4 as uuidv4 } from 'uuid';

// Serviço de Usuários: CRUD com validações e auditoria, persistindo dados em CSV
@Injectable()
export class UsersService {
  // Injeção dos serviços utilitários (CSV, auditoria) e domínio de setores
  constructor(
    private readonly csvService: CsvService,
    private readonly auditService: AuditService,
    private readonly departmentsService: DepartmentsService,
  ) {}

  // Cabeçalhos do CSV de usuários
  private readonly headers = [
    { id: 'id', title: 'id' },
    { id: 'name', title: 'name' },
    { id: 'registration', title: 'registration' },
    { id: 'position', title: 'position' },
    { id: 'departmentId', title: 'departmentId' },
    { id: 'active', title: 'active' },
    { id: 'createdAt', title: 'createdAt' },
    { id: 'updatedAt', title: 'updatedAt' },
  ];

  // Lista usuários ativos; filtra por departmentId quando informado
  async findAll(departmentId?: string): Promise<User[]> {
    const users = await this.csvService.readCsv<User>('users.csv');
    let activeUsers = users.filter(user => user.active === true || user.active === 'true');
    
    if (departmentId) {
      activeUsers = activeUsers.filter(user => user.departmentId === departmentId);
    }
    
    // Enriquecer com nome e status do setor
    const departments = await this.csvService.readCsv<any>('departments.csv');
    const departmentMap = new Map(departments.map((d: any) => [d.id, d]));
    
    const enriched = activeUsers.map(u => {
      const d = departmentMap.get(u.departmentId);
      return {
        ...u,
        departmentName: d?.name,
        departmentActive: d ? (d.active === true || d.active === 'true') : undefined,
      } as User;
    });
    
    return enriched;
  }

  // Busca um usuário ativo por ID; lança 404 se não encontrado
  async findOne(id: string): Promise<User> {
    const users = await this.csvService.readCsv<User>('users.csv');
    const user = users.find(u => u.id === id && (u.active === true || u.active === 'true'));
    
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }
    
    // Enriquecer com dados do setor
    const departments = await this.csvService.readCsv<any>('departments.csv');
    const d = departments.find((x: any) => x.id === user.departmentId);
    
    return {
      ...user,
      departmentName: d?.name,
      departmentActive: d ? (d.active === true || d.active === 'true') : undefined,
    } as User;
  }

  // Cria usuário validando setor e unicidade da matrícula, com auditoria
  async create(createUserDto: CreateUserDto): Promise<User> {
    // Verificar se o setor existe e está ativo
    await this.departmentsService.findOne(createUserDto.departmentId);

    const users = await this.csvService.readCsv<User>('users.csv');
    
    const normalizedRegistration = createUserDto.registration.trim();
    // Se já existe usuário ATIVO com a mesma matrícula, conflito
    const activeExists = users.some(
      user => user.registration.trim() === normalizedRegistration && (user.active === true || user.active === 'true')
    );
    if (activeExists) {
      throw new ConflictException('Usuário já existe e está ativo');
    }

    // Se existe usuário INATIVO com a mesma matrícula, reativar
    const inactiveIndex = users.findIndex(
      user => user.registration.trim() === normalizedRegistration && !(user.active === true || user.active === 'true')
    );
    if (inactiveIndex !== -1) {
      const oldUser = { ...users[inactiveIndex] };
      users[inactiveIndex] = {
        ...users[inactiveIndex],
        name: createUserDto.name,
        registration: createUserDto.registration,
        position: createUserDto.position,
        departmentId: createUserDto.departmentId,
        active: true,
        updatedAt: new Date().toISOString(),
      } as User;

      await this.csvService.writeCsv('users.csv', users, this.headers);

      await this.auditService.registerLog(
        'REACTIVATE_USER',
        'Users',
        users[inactiveIndex].id,
        { old: oldUser, new: users[inactiveIndex] }
      );

      return users[inactiveIndex];
    }

    // Cria registro com dados básicos e ativa o usuário
    const newUser: User = {
      id: uuidv4(),
      name: createUserDto.name,
      registration: createUserDto.registration,
      position: createUserDto.position,
      departmentId: createUserDto.departmentId,
      active: true,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    await this.csvService.writeCsv('users.csv', users, this.headers);

    // Auditoria da criação de usuário
    await this.auditService.registerLog(
      'CREATE_USER',
      'Users',
      newUser.id,
      { user: newUser }
    );

    return newUser;
  }

  // Atualiza usuário validando setor e unicidade de matrícula; registra auditoria
  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    // Verificar se o setor existe e está ativo
    await this.departmentsService.findOne(updateUserDto.departmentId);

    const users = await this.csvService.readCsv<User>('users.csv');
    const index = users.findIndex(u => u.id === id);
    
    if (index === -1 || !(users[index].active === true || users[index].active === 'true')) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Verificar se a matrícula já existe em outro usuário ativo
    const registrationExists = users.some(
      user => user.registration.trim() === updateUserDto.registration.trim() && 
      user.id !== id && 
      (user.active === true || user.active === 'true')
    );
    
    if (registrationExists) {
      throw new ConflictException('Já existe um usuário com esta matrícula');
    }

    // Mantém cópia do usuário antigo para auditoria
    const oldUser = { ...users[index] };
    
    users[index] = {
      ...users[index],
      name: updateUserDto.name,
      registration: updateUserDto.registration,
      position: updateUserDto.position,
      departmentId: updateUserDto.departmentId,
      updatedAt: new Date().toISOString(),
    };

    await this.csvService.writeCsv('users.csv', users, this.headers);

    // Auditoria da atualização com comparação de dados
    await this.auditService.registerLog(
      'UPDATE_USER',
      'Users',
      id,
      { old: oldUser, new: users[index] }
    );

    return users[index];
  }

  // Soft delete: desativa o usuário e registra auditoria
  async remove(id: string): Promise<void> {
    const users = await this.csvService.readCsv<User>('users.csv');
    const index = users.findIndex(u => u.id === id);
    
    if (index === -1 || !(users[index].active === true || users[index].active === 'true')) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Guarda o registro antigo para auditoria
    const oldUser = { ...users[index] };
    
    // Soft delete
    users[index].active = false;
    users[index].updatedAt = new Date().toISOString();

    await this.csvService.writeCsv('users.csv', users, this.headers);

    // Auditoria da desativação
    await this.auditService.registerLog(
      'DELETE_USER',
      'Users',
      id,
      { user: oldUser }
    );
  }
}