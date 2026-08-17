import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from './entities/role.entity';
import { Permission } from '../permissions/entities/permission.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  async findAll(): Promise<Role[]> {
    return this.roleRepository.find({
      relations: ['permissions'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async findByName(name: string): Promise<Role | null> {
    return this.roleRepository.findOne({
      where: { name },
      relations: ['permissions'],
    });
  }

  async create(data: { name: string; description?: string; permissionIds?: string[] }): Promise<Role> {
    const existing = await this.roleRepository.findOne({ where: { name: data.name } });
    if (existing) {
      throw new ConflictException(`Role "${data.name}" already exists`);
    }

    let permissions: Permission[] = [];
    if (data.permissionIds && data.permissionIds.length > 0) {
      permissions = await this.permissionRepository.find({
        where: { id: In(data.permissionIds) },
      });
    }

    const role = this.roleRepository.create({
      name: data.name,
      description: data.description || null,
      permissions,
    });

    return this.roleRepository.save(role);
  }

  async updatePermissions(id: string, permissionIds: string[]): Promise<Role> {
    const role = await this.findOne(id);

    const permissions = await this.permissionRepository.find({
      where: { id: In(permissionIds) },
    });

    role.permissions = permissions;
    return this.roleRepository.save(role);
  }
}
