import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { CsvService } from '../../common/services/csv.service';
import { AuditService } from '../../common/services/audit.service';
import { Product, ProductType } from '../../common/interfaces/product.interface';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
// Serviço responsável pelas operações de Produtos (persistência em CSV e auditoria)
export class ProductsService {
  // Injeção dos serviços utilitários (CSV e auditoria)
  constructor(
    private readonly csvService: CsvService,
    private readonly auditService: AuditService,
  ) {}

  // Cabeçalhos usados ao salvar o CSV de produtos
  private readonly headers = [
    { id: 'id', title: 'id' },
    { id: 'description', title: 'description' },
    { id: 'brand', title: 'brand' },
    { id: 'type', title: 'type' },
    { id: 'quantity', title: 'quantity' },
    { id: 'active', title: 'active' },
    { id: 'createdAt', title: 'createdAt' },
    { id: 'updatedAt', title: 'updatedAt' },
  ];

  // Lista produtos ativos, com filtros opcionais por tipo e nível de estoque
  async findAll(type?: ProductType, stock?: 'zero' | 'low' | 'all'): Promise<Product[]> {
    // Lê todos os produtos do arquivo CSV
    const products = await this.csvService.readCsv<Product>('products.csv');
    // Filtra apenas produtos ativos (CSV pode trazer boolean ou string)
    let activeProducts = products.filter(product => product.active === true || product.active === 'true');
    
    if (type) {
      activeProducts = activeProducts.filter(product => product.type === type);
    }
    
    if (stock) {
      // Aplica filtro de estoque: zero (0), low (entre 1 e 9), all (sem filtro)
      switch (stock) {
        case 'zero':
          activeProducts = activeProducts.filter(product => Number(product.quantity) === 0);
          break;
        case 'low':
          activeProducts = activeProducts.filter(product => Number(product.quantity) > 0 && Number(product.quantity) < 10);
          break;
        // 'all' não filtra
      }
    }
    
    return activeProducts;
  }

  // Busca um produto ativo pelo ID
  async findOne(id: string): Promise<Product> {
    // Lê o CSV e procura pelo ID informado
    const products = await this.csvService.readCsv<Product>('products.csv');
    const product = products.find(p => p.id === id && (p.active === true || p.active === 'true'));
    
    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }
    
    return product;
  }

  // Cria um novo produto garantindo unicidade por (description + brand)
  async create(createProductDto: CreateProductDto): Promise<Product> {
    const products = await this.csvService.readCsv<Product>('products.csv');
    
    // Verificar se a combinação descrição + marca já existe entre os produtos ativos
    const combinationExists = products.some(
      product => product.description.toLowerCase().trim() === createProductDto.description.toLowerCase().trim() && 
      product.brand.toLowerCase().trim() === createProductDto.brand.toLowerCase().trim() &&
      (product.active === true || product.active === 'true')
    );
    
    if (combinationExists) {
      throw new ConflictException('Já existe um produto com esta descrição e marca');
    }

    // Monta o objeto do novo produto (quantidade inicia em 0)
    const newProduct: Product = {
      id: uuidv4(),
      description: createProductDto.description,
      brand: createProductDto.brand,
      type: createProductDto.type,
      quantity: 0, // Sempre inicia com 0
      active: true,
      createdAt: new Date().toISOString(),
    };

    products.push(newProduct);
    await this.csvService.writeCsv('products.csv', products, this.headers);

    // Registra log de auditoria da criação
    await this.auditService.registerLog(
      'CREATE_PRODUCT',
      'Products',
      newProduct.id,
      { product: newProduct }
    );

    return newProduct;
  }

  // Atualiza dados do produto (sem alterar a quantidade)
  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const products = await this.csvService.readCsv<Product>('products.csv');
    const index = products.findIndex(p => p.id === id);
    
    if (index === -1 || !(products[index].active === true || products[index].active === 'true')) {
      throw new NotFoundException('Produto não encontrado');
    }

    // Verificar se a combinação descrição + marca já existe em outro produto ativo
    const combinationExists = products.some(
      product => product.description.toLowerCase().trim() === updateProductDto.description.toLowerCase().trim() && 
      product.brand.toLowerCase().trim() === updateProductDto.brand.toLowerCase().trim() &&
      product.id !== id && 
      (product.active === true || product.active === 'true')
    );
    
    if (combinationExists) {
      throw new ConflictException('Já existe um produto com esta descrição e marca');
    }

    const oldProduct = { ...products[index] };
    
    products[index] = {
      ...products[index],
      description: updateProductDto.description,
      brand: updateProductDto.brand,
      type: updateProductDto.type,
      // quantity NÃO pode ser editada diretamente
      updatedAt: new Date().toISOString(),
    };

    await this.csvService.writeCsv('products.csv', products, this.headers);

    // Registra log de auditoria da atualização
    await this.auditService.registerLog(
      'UPDATE_PRODUCT',
      'Products',
      id,
      { old: oldProduct, new: products[index] }
    );

    return products[index];
  }

  // Realiza soft delete do produto
  async remove(id: string): Promise<void> {
    const products = await this.csvService.readCsv<Product>('products.csv');
    const index = products.findIndex(p => p.id === id);
    
    if (index === -1 || !(products[index].active === true || products[index].active === 'true')) {
      throw new NotFoundException('Produto não encontrado');
    }

    const oldProduct = { ...products[index] };
    
    // Soft delete
    products[index].active = false;
    products[index].updatedAt = new Date().toISOString();

    await this.csvService.writeCsv('products.csv', products, this.headers);

    // Registra log de auditoria da remoção
    await this.auditService.registerLog(
      'DELETE_PRODUCT',
      'Products',
      id,
      { product: oldProduct }
    );
  }

  // Atualiza a quantidade do produto com validações de integridade
  async updateQuantity(id: string, newQuantity: number): Promise<void> {
    const products = await this.csvService.readCsv<Product>('products.csv');
    const index = products.findIndex(p => p.id === id);
    
    if (index === -1) {
      throw new NotFoundException('Produto não encontrado');
    }

    if (newQuantity < 0) {
      throw new BadRequestException('Quantidade não pode ser negativa');
    }

    const oldQuantity = Number(products[index].quantity);
    products[index].quantity = newQuantity;
    products[index].updatedAt = new Date().toISOString();

    await this.csvService.writeCsv('products.csv', products, this.headers);

    // Registra log de auditoria da alteração de quantidade
    await this.auditService.registerLog(
      'UPDATE_PRODUCT_QUANTITY',
      'Products',
      id,
      { oldQuantity, newQuantity }
    );
  }
}