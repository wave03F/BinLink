import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../users/entities/user.entity';
import { UserStatus } from '../../users/enums/user-status.enum';
import { Role } from '../../roles/entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { LeadSource } from '../../lead-sources/entities/lead-source.entity';
import { LeadScoringRule } from '../../leads/entities/lead-scoring-rule.entity';
import { Pipeline } from '../../deal-stages/entities/pipeline.entity';
import { PipelineStage } from '../../deal-stages/entities/pipeline-stage.entity';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(LeadSource)
    private readonly leadSourceRepository: Repository<LeadSource>,
    @InjectRepository(LeadScoringRule)
    private readonly scoringRuleRepository: Repository<LeadScoringRule>,
    @InjectRepository(Pipeline)
    private readonly pipelineRepository: Repository<Pipeline>,
    @InjectRepository(PipelineStage)
    private readonly stageRepository: Repository<PipelineStage>,
  ) {}

  async run() {
    await this.seedPermissions();
    await this.seedRoles();
    await this.seedUsers();
    await this.seedLeadSources();
    await this.seedScoringRules();
    await this.seedPipeline();
  }

  private async seedPermissions() {
    const permissions = [
      // Customers
      { name: 'customers:create', resource: 'customers', action: 'create', description: 'Create customers' },
      { name: 'customers:read', resource: 'customers', action: 'read', description: 'View customers' },
      { name: 'customers:update', resource: 'customers', action: 'update', description: 'Update customers' },
      { name: 'customers:delete', resource: 'customers', action: 'delete', description: 'Delete customers' },
      // Contacts
      { name: 'contacts:create', resource: 'contacts', action: 'create', description: 'Create contacts' },
      { name: 'contacts:read', resource: 'contacts', action: 'read', description: 'View contacts' },
      { name: 'contacts:update', resource: 'contacts', action: 'update', description: 'Update contacts' },
      { name: 'contacts:delete', resource: 'contacts', action: 'delete', description: 'Delete contacts' },
      // Leads
      { name: 'leads:create', resource: 'leads', action: 'create', description: 'Create leads' },
      { name: 'leads:read', resource: 'leads', action: 'read', description: 'View leads' },
      { name: 'leads:update', resource: 'leads', action: 'update', description: 'Update leads' },
      { name: 'leads:delete', resource: 'leads', action: 'delete', description: 'Delete leads' },
      { name: 'leads:convert', resource: 'leads', action: 'convert', description: 'Convert leads to deals' },
      // Deals
      { name: 'deals:create', resource: 'deals', action: 'create', description: 'Create deals' },
      { name: 'deals:read', resource: 'deals', action: 'read', description: 'View deals' },
      { name: 'deals:update', resource: 'deals', action: 'update', description: 'Update deals' },
      { name: 'deals:delete', resource: 'deals', action: 'delete', description: 'Delete deals' },
      { name: 'deals:change_stage', resource: 'deals', action: 'change_stage', description: 'Change deal stage' },
      // Products
      { name: 'products:create', resource: 'products', action: 'create', description: 'Create products' },
      { name: 'products:read', resource: 'products', action: 'read', description: 'View products' },
      { name: 'products:update', resource: 'products', action: 'update', description: 'Update products' },
      { name: 'products:delete', resource: 'products', action: 'delete', description: 'Delete products' },
      // Quotations
      { name: 'quotations:create', resource: 'quotations', action: 'create', description: 'Create quotations' },
      { name: 'quotations:read', resource: 'quotations', action: 'read', description: 'View quotations' },
      { name: 'quotations:update', resource: 'quotations', action: 'update', description: 'Update quotations' },
      { name: 'quotations:delete', resource: 'quotations', action: 'delete', description: 'Delete quotations' },
      { name: 'quotations:send', resource: 'quotations', action: 'send', description: 'Send quotations' },
      { name: 'quotations:approve', resource: 'quotations', action: 'approve', description: 'Approve quotations' },
      // Reports
      { name: 'reports:read', resource: 'reports', action: 'read', description: 'View reports' },
      // Users
      { name: 'users:create', resource: 'users', action: 'create', description: 'Create users' },
      { name: 'users:read', resource: 'users', action: 'read', description: 'View users' },
      { name: 'users:update', resource: 'users', action: 'update', description: 'Update users' },
      { name: 'users:delete', resource: 'users', action: 'delete', description: 'Delete users' },
      // Settings
      { name: 'settings:manage', resource: 'settings', action: 'manage', description: 'Manage system settings' },
      // Audit Logs
      { name: 'audit_logs:read', resource: 'audit_logs', action: 'read', description: 'View audit logs' },
    ];

    for (const perm of permissions) {
      const exists = await this.permissionRepository.findOne({
        where: { name: perm.name },
      });
      if (!exists) {
        await this.permissionRepository.save(this.permissionRepository.create(perm));
        console.log(`  Permission created: ${perm.name}`);
      }
    }
  }

  private async seedRoles() {
    const allPermissions = await this.permissionRepository.find();

    const roleConfigs = [
      {
        name: 'ADMIN',
        description: 'Full system access',
        permissions: allPermissions, // All permissions
      },
      {
        name: 'SALES_MANAGER',
        description: 'Manage sales team and view reports',
        permissions: allPermissions.filter((p) =>
          [
            'customers:create', 'customers:read', 'customers:update',
            'contacts:create', 'contacts:read', 'contacts:update', 'contacts:delete',
            'leads:create', 'leads:read', 'leads:update', 'leads:convert',
            'deals:create', 'deals:read', 'deals:update', 'deals:change_stage',
            'products:create', 'products:read', 'products:update',
            'quotations:create', 'quotations:read', 'quotations:update', 'quotations:send', 'quotations:approve',
            'reports:read',
            'users:read',
          ].includes(p.name),
        ),
      },
      {
        name: 'SALES',
        description: 'Create and manage own sales data',
        permissions: allPermissions.filter((p) =>
          [
            'customers:create', 'customers:read', 'customers:update',
            'contacts:create', 'contacts:read', 'contacts:update',
            'leads:create', 'leads:read', 'leads:update', 'leads:convert',
            'deals:create', 'deals:read', 'deals:update', 'deals:change_stage',
            'products:read',
            'quotations:create', 'quotations:read', 'quotations:update', 'quotations:send',
          ].includes(p.name),
        ),
      },
      {
        name: 'VIEWER',
        description: 'Read-only access to assigned data',
        permissions: allPermissions.filter((p) =>
          [
            'customers:read',
            'contacts:read',
            'leads:read',
            'deals:read',
            'products:read',
            'quotations:read',
          ].includes(p.name),
        ),
      },
    ];

    for (const config of roleConfigs) {
      let role = await this.roleRepository.findOne({
        where: { name: config.name },
      });

      if (!role) {
        role = this.roleRepository.create({
          name: config.name,
          description: config.description,
          permissions: config.permissions,
        });
        await this.roleRepository.save(role);
        console.log(`  Role created: ${config.name} (${config.permissions.length} permissions)`);
      } else {
        role.permissions = config.permissions;
        await this.roleRepository.save(role);
        console.log(`  Role updated: ${config.name} (${config.permissions.length} permissions)`);
      }
    }
  }

  private async seedUsers() {
    const roles = await this.roleRepository.find();
    const adminRole = roles.find((r) => r.name === 'ADMIN');
    const managerRole = roles.find((r) => r.name === 'SALES_MANAGER');
    const salesRole = roles.find((r) => r.name === 'SALES');

    const users = [
      {
        email: 'admin@example.com',
        password: 'Admin@123',
        firstName: 'System',
        lastName: 'Admin',
        phone: '0800000001',
        status: UserStatus.ACTIVE,
        roles: adminRole ? [adminRole] : [],
      },
      {
        email: 'manager@example.com',
        password: 'Manager@123',
        firstName: 'Sales',
        lastName: 'Manager',
        phone: '0800000002',
        status: UserStatus.ACTIVE,
        roles: managerRole ? [managerRole] : [],
      },
      {
        email: 'sales@example.com',
        password: 'Sales@123',
        firstName: 'Sales',
        lastName: 'Person',
        phone: '0800000003',
        status: UserStatus.ACTIVE,
        roles: salesRole ? [salesRole] : [],
      },
    ];

    for (const userData of users) {
      const exists = await this.userRepository.findOne({
        where: { email: userData.email },
      });

      if (!exists) {
        const hashedPassword = await bcrypt.hash(userData.password, 12);
        const user = this.userRepository.create({
          ...userData,
          password: hashedPassword,
        });
        await this.userRepository.save(user);
        console.log(`  User created: ${userData.email} (Role: ${userData.roles.map((r) => r.name).join(', ')})`);
      }
    }
  }

  private async seedLeadSources() {
    const sources = [
      { name: 'WEBSITE', description: 'Leads from website contact form' },
      { name: 'FACEBOOK', description: 'Leads from Facebook ads or page' },
      { name: 'LINE', description: 'Leads from LINE OA' },
      { name: 'PHONE', description: 'Leads from phone calls' },
      { name: 'EMAIL', description: 'Leads from email inquiries' },
      { name: 'REFERRAL', description: 'Referred by existing customers' },
      { name: 'EVENT', description: 'Leads from events or exhibitions' },
      { name: 'WALK_IN', description: 'Walk-in customers' },
      { name: 'OTHER', description: 'Other sources' },
    ];

    for (const src of sources) {
      const exists = await this.leadSourceRepository.findOne({ where: { name: src.name } });
      if (!exists) {
        await this.leadSourceRepository.save(this.leadSourceRepository.create(src));
        console.log(`  Lead source created: ${src.name}`);
      }
    }
  }

  private async seedScoringRules() {
    const rules = [
      { name: 'Email Open', eventType: 'EMAIL_OPEN', score: 10 },
      { name: 'Email Reply', eventType: 'EMAIL_REPLY', score: 20 },
      { name: 'Phone Contact', eventType: 'PHONE_CONTACT', score: 20 },
      { name: 'Meeting', eventType: 'MEETING', score: 25 },
      { name: 'Request Quotation', eventType: 'REQUEST_QUOTATION', score: 30 },
      { name: 'Website Visit', eventType: 'WEBSITE_VISIT', score: 5 },
      { name: 'Purchase', eventType: 'PURCHASE', score: 50 },
      { name: 'LINE Contact', eventType: 'LINE_CONTACT', score: 15 },
      { name: 'Visit', eventType: 'VISIT', score: 20 },
      { name: 'Note', eventType: 'NOTE', score: 5 },
      { name: 'Other Activity', eventType: 'OTHER', score: 5 },
    ];

    for (const rule of rules) {
      const exists = await this.scoringRuleRepository.findOne({ where: { eventType: rule.eventType } });
      if (!exists) {
        await this.scoringRuleRepository.save(this.scoringRuleRepository.create(rule));
        console.log(`  Scoring rule created: ${rule.name} (+${rule.score})`);
      }
    }
  }

  private async seedPipeline() {
    const existing = await this.pipelineRepository.findOne({ where: { isDefault: true } });
    if (existing) return;

    const pipeline = this.pipelineRepository.create({
      name: 'Default Sales Pipeline',
      isDefault: true,
      isActive: true,
    });
    const savedPipeline = await this.pipelineRepository.save(pipeline);

    const stages = [
      { name: 'NEW', order: 1, probability: 10, color: '#6B7280', isWon: false, isLost: false },
      { name: 'QUALIFIED', order: 2, probability: 25, color: '#3B82F6', isWon: false, isLost: false },
      { name: 'PROPOSAL', order: 3, probability: 50, color: '#8B5CF6', isWon: false, isLost: false },
      { name: 'NEGOTIATION', order: 4, probability: 75, color: '#F59E0B', isWon: false, isLost: false },
      { name: 'WON', order: 5, probability: 100, color: '#10B981', isWon: true, isLost: false },
      { name: 'LOST', order: 6, probability: 0, color: '#EF4444', isWon: false, isLost: true },
    ];

    for (const stageData of stages) {
      const stage = this.stageRepository.create({
        ...stageData,
        pipelineId: savedPipeline.id,
      });
      await this.stageRepository.save(stage);
      console.log(`  Pipeline stage created: ${stageData.name} (${stageData.probability}%)`);
    }

    console.log(`  Pipeline created: ${savedPipeline.name} with ${stages.length} stages`);
  }
}
