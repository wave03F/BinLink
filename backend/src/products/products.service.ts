import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductCategory } from './entities/product-category.entity';
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductCategory)
    private readonly categoryRepository: Repository<ProductCategory>,
  ) {}

  // ---- Products ----

  async createProduct(dto: CreateProductDto): Promise<Product> {
    const existing = await this.productRepository.findOne({ where: { sku: dto.sku } });
    if (existing) {
      throw new ConflictException({
        code: 'PRODUCT_SKU_TAKEN',
        message: `SKU "${dto.sku}" already exists`,
      });
    }

    const product = this.productRepository.create(dto);
    const saved = await this.productRepository.save(product);
    this.logger.log(`Product created: ${saved.sku} - ${saved.name}`);
    return this.findProduct(saved.id);
  }

  async findAllProducts(query: QueryProductDto): Promise<PaginatedResult<Product>> {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'DESC', status, categoryId } = query;
    const skip = (page - 1) * limit;

    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .select([
        'product.id', 'product.sku', 'product.name', 'product.description',
        'product.unit', 'product.price', 'product.cost', 'product.taxRate',
        'product.status', 'product.categoryId', 'product.createdAt', 'product.updatedAt',
        'category.id', 'category.name',
      ]);

    if (search) {
      qb.where('(product.sku ILIKE :search OR product.name ILIKE :search)', { search: `%${search}%` });
    }
    if (status) qb.andWhere('product.status = :status', { status });
    if (categoryId) qb.andWhere('product.categoryId = :categoryId', { categoryId });

    const allowedSortFields = ['sku', 'name', 'price', 'status', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`product.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async findProduct(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!product) {
      throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
    }
    return product;
  }

  async updateProduct(id: string, dto: UpdateProductDto): Promise<Product> {
    // Load the row for mutation WITHOUT relations. `findProduct()` pulls in the
    // category relation; TypeORM derives the FK from the loaded relation object on
    // save, so a `categoryId` change from the DTO would be silently reverted.
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
    }

    if (dto.sku && dto.sku !== product.sku) {
      const existing = await this.productRepository.findOne({ where: { sku: dto.sku } });
      if (existing) {
        throw new ConflictException({ code: 'PRODUCT_SKU_TAKEN', message: `SKU "${dto.sku}" already exists` });
      }
    }

    Object.assign(product, dto);
    await this.productRepository.save(product);
    this.logger.log(`Product updated: ${product.sku}`);
    return this.findProduct(id);
  }

  async removeProduct(id: string): Promise<void> {
    const product = await this.findProduct(id);
    await this.productRepository.softRemove(product);
    this.logger.log(`Product soft deleted: ${product.sku}`);
  }

  // ---- Categories ----

  async createCategory(dto: CreateCategoryDto): Promise<ProductCategory> {
    const existing = await this.categoryRepository.findOne({ where: { name: dto.name } });
    if (existing) {
      throw new ConflictException(`Category "${dto.name}" already exists`);
    }
    const category = this.categoryRepository.create(dto);
    return this.categoryRepository.save(category);
  }

  async findAllCategories(): Promise<ProductCategory[]> {
    return this.categoryRepository.find({ order: { name: 'ASC' } });
  }

  async findActiveCategories(): Promise<ProductCategory[]> {
    return this.categoryRepository.find({ where: { isActive: true }, order: { name: 'ASC' } });
  }

  async findCategory(id: string): Promise<ProductCategory> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Product category not found');
    }
    return category;
  }

  async updateCategory(id: string, dto: UpdateCategoryDto): Promise<ProductCategory> {
    const category = await this.findCategory(id);
    if (dto.name && dto.name !== category.name) {
      const existing = await this.categoryRepository.findOne({ where: { name: dto.name } });
      if (existing) throw new ConflictException(`Category "${dto.name}" already exists`);
    }
    Object.assign(category, dto);
    return this.categoryRepository.save(category);
  }

  async removeCategory(id: string): Promise<void> {
    const category = await this.findCategory(id);
    await this.categoryRepository.remove(category);
  }
}
