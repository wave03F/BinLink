import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';

@ApiTags('Products')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // ---- Products ----

  @Post()
  @Permissions('products:create')
  @ApiOperation({ summary: 'Create a new product' })
  @ApiResponse({ status: 201, description: 'Product created' })
  @ApiResponse({ status: 409, description: 'SKU already exists' })
  async createProduct(@Body() dto: CreateProductDto) {
    return this.productsService.createProduct(dto);
  }

  @Get()
  @Permissions('products:read')
  @ApiOperation({ summary: 'Get all products with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Products retrieved' })
  async findAllProducts(@Query() query: QueryProductDto) {
    return this.productsService.findAllProducts(query);
  }

  @Get(':id')
  @Permissions('products:read')
  @ApiOperation({ summary: 'Get product by ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Product retrieved' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findProduct(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findProduct(id);
  }

  @Patch(':id')
  @Permissions('products:update')
  @ApiOperation({ summary: 'Update a product' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Product updated' })
  async updateProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.updateProduct(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Soft delete a product' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Product deleted' })
  async removeProduct(@Param('id', ParseUUIDPipe) id: string) {
    await this.productsService.removeProduct(id);
    return { message: 'Product deleted successfully' };
  }

  // ---- Categories ----

  @Post('categories')
  @Roles(RoleName.ADMIN, RoleName.SALES_MANAGER)
  @ApiOperation({ summary: 'Create a product category' })
  @ApiResponse({ status: 201, description: 'Category created' })
  @ApiResponse({ status: 409, description: 'Category name already exists' })
  async createCategory(@Body() dto: CreateCategoryDto) {
    return this.productsService.createCategory(dto);
  }

  @Get('categories/all')
  @Permissions('products:read')
  @ApiOperation({ summary: 'Get all product categories' })
  @ApiResponse({ status: 200, description: 'Categories retrieved' })
  async findAllCategories() {
    return this.productsService.findAllCategories();
  }

  @Get('categories/active')
  @Permissions('products:read')
  @ApiOperation({ summary: 'Get active product categories' })
  @ApiResponse({ status: 200, description: 'Active categories retrieved' })
  async findActiveCategories() {
    return this.productsService.findActiveCategories();
  }

  @Patch('categories/:id')
  @Roles(RoleName.ADMIN, RoleName.SALES_MANAGER)
  @ApiOperation({ summary: 'Update a product category' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Category updated' })
  async updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.productsService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete a product category' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Category deleted' })
  async removeCategory(@Param('id', ParseUUIDPipe) id: string) {
    await this.productsService.removeCategory(id);
    return { message: 'Category deleted successfully' };
  }
}
