/**
 * Comprehensive E2E Test for ALL Sales CRM API Endpoints
 *
 * Prerequisites:
 * 1. PostgreSQL running on localhost:5433
 * 2. Run `npm run seed` before executing this test
 * 3. Seed users: admin@example.com/Admin@123, manager@example.com/Manager@123, sales@example.com/Sales@123
 *
 * Run: npm run test:e2e -- --testPathPattern=api-all-endpoints
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Sales CRM - All API Endpoints (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let managerToken: string;
  let salesToken: string;
  let adminRefreshToken: string;

  // Store created entity IDs for subsequent tests
  const createdIds: Record<string, string> = {};

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    // NOTE: ResponseInterceptor and HttpExceptionFilter are deliberately NOT
    // registered here. They are wired globally in AppModule via APP_INTERCEPTOR /
    // APP_FILTER, so this suite inherits the same wiring the real server uses.
    // Registering them manually here would hide a missing global registration.
    await app.init();

    // Login as admin
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@123' });

    if (adminLogin.status !== 200) {
      throw new Error(
        `Admin login failed (${adminLogin.status}): ${JSON.stringify(adminLogin.body)}. ` +
        `Make sure to run "npm run seed" before e2e tests.`,
      );
    }

    // AuthService.login() returns { user, tokens: { accessToken, refreshToken } }
    // and ResponseInterceptor wraps it as { success, data: { user, tokens } }.
    adminToken = adminLogin.body.data.tokens.accessToken;
    adminRefreshToken = adminLogin.body.data.tokens.refreshToken;

    // Login as manager
    const managerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'manager@example.com', password: 'Manager@123' });

    if (managerLogin.status !== 200) {
      throw new Error(
        `Manager login failed (${managerLogin.status}): ${JSON.stringify(managerLogin.body)}. ` +
        `Make sure to run "npm run seed" before e2e tests.`,
      );
    }

    managerToken = managerLogin.body.data.tokens.accessToken;

    // Login as sales
    const salesLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'sales@example.com', password: 'Sales@123' });

    if (salesLogin.status !== 200) {
      throw new Error(
        `Sales login failed (${salesLogin.status}): ${JSON.stringify(salesLogin.body)}. ` +
        `Make sure to run "npm run seed" before e2e tests.`,
      );
    }

    salesToken = salesLogin.body.data.tokens.accessToken;

    // Store admin user ID from profile
    const profile = await request(app.getHttpServer())
      .get('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    createdIds.adminUserId = profile.body.data.id;

    // Grab a second (seeded) user id so ownership-reassignment tests have a
    // different, non-deleted target to point at.
    const usersRes = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const otherUser = usersRes.body.data.find(
      (u: any) => u.id !== createdIds.adminUserId,
    );
    if (!otherUser) {
      throw new Error('Expected at least two seeded users for reassignment tests.');
    }
    createdIds.secondUserId = otherUser.id;
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  // ═══════════════════════════════════════════════════════════
  // HEALTH CHECK
  // ═══════════════════════════════════════════════════════════
  describe('Health Check', () => {
    it('GET /api/v1/health - should return health status', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.status).toBe('ok');
        });
    });
  });

  // ═══════════════════════════════════════════════════════════
  // AUTH MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Auth', () => {
    it('POST /api/v1/auth/login - should login with valid credentials', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Admin@123' })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.tokens.accessToken).toBeDefined();
          expect(res.body.data.tokens.refreshToken).toBeDefined();
          expect(res.body.data.user).toBeDefined();
          expect(res.body.data.user.email).toBe('admin@example.com');
        });
    });

    it('POST /api/v1/auth/login - should fail with invalid credentials', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'WrongPass1' })
        .expect(401);
    });

    it('POST /api/v1/auth/refresh - should refresh token', async () => {
      // Every successful login rotates the stored refresh-token hash, so the
      // token captured in beforeAll is already stale by now. Get a fresh one.
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Admin@123' })
        .expect(200);

      adminRefreshToken = login.body.data.tokens.refreshToken;

      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: adminRefreshToken })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.tokens.accessToken).toBeDefined();
          expect(res.body.data.tokens.refreshToken).toBeDefined();
        });
    });

    it('GET /api/v1/auth/profile - should return current user profile', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.email).toBe('admin@example.com');
        });
    });

    it('GET /api/v1/auth/profile - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .expect(401);
    });

    it('POST /api/v1/auth/change-password - should return 401 without token', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/change-password')
        .send({ currentPassword: 'Admin@123', newPassword: 'Admin@1234' })
        .expect(401);
    });

    it('POST /api/v1/auth/logout - should logout successfully', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('POST /api/v1/auth/logout - should return 401 without token', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .expect(401);
    });

    it('POST /api/v1/auth/change-password - happy path (change and restore)', async () => {
      // 1. Login fresh as sales user to get a valid token
      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'sales@example.com', password: 'Sales@123' })
        .expect(200);

      const freshSalesToken = loginRes.body.data.tokens.accessToken;

      // 2. Change password
      const changeRes = await request(app.getHttpServer())
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${freshSalesToken}`)
        .send({ currentPassword: 'Sales@123', newPassword: 'NewSales@1' })
        .expect(200);

      expect(changeRes.body.success).toBe(true);

      // 3. Old password no longer works
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'sales@example.com', password: 'Sales@123' })
        .expect(401);

      // 4. New password works
      const newLoginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'sales@example.com', password: 'NewSales@1' })
        .expect(200);

      expect(newLoginRes.body.data.tokens.accessToken).toBeDefined();

      // 5. Restore original password
      const restoreToken = newLoginRes.body.data.tokens.accessToken;
      await request(app.getHttpServer())
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${restoreToken}`)
        .send({ currentPassword: 'NewSales@1', newPassword: 'Sales@123' })
        .expect(200);

      // Verify restoration worked
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'sales@example.com', password: 'Sales@123' })
        .expect(200);
    }, 30000);
  });

  // ═══════════════════════════════════════════════════════════
  // USERS MODULE (ADMIN only)
  // ═══════════════════════════════════════════════════════════
  describe('Users', () => {
    it('GET /api/v1/users - should list users (admin)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/v1/users - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .expect(401);
    });

    it('GET /api/v1/users - should return 403 for sales user', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${salesToken}`)
        .expect(403);
    });

    it('POST /api/v1/users - should create a new user (admin)', async () => {
      // First get roles to assign
      const rolesRes = await request(app.getHttpServer())
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const salesRole = rolesRes.body.data.find(
        (r: any) => r.name === 'SALES_REP' || r.name === 'SALESPERSON',
      );
      const roleId = salesRole ? salesRole.id : rolesRes.body.data[0]?.id;

      const res = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: `test-e2e-${Date.now()}@example.com`,
          password: 'TestPass123',
          firstName: 'ทดสอบ',
          lastName: 'ระบบ',
          phone: '0891234567',
          roleIds: roleId ? [roleId] : [],
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.userId = res.body.data.id;
    });

    it('GET /api/v1/users/:id - should get user by id (admin)', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/users/${createdIds.userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.userId);
        });
    });

    it('PATCH /api/v1/users/:id - should update user (admin)', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/users/${createdIds.userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ firstName: 'อัปเดต' })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('DELETE /api/v1/users/:id - should soft delete user (admin)', () => {
      return request(app.getHttpServer())
        .delete(`/api/v1/users/${createdIds.userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // ROLES MODULE (ADMIN only)
  // ═══════════════════════════════════════════════════════════
  describe('Roles', () => {
    it('GET /api/v1/roles - should list roles (admin)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      if (res.body.data.length > 0) {
        createdIds.roleId = res.body.data[0].id;
      }
    });

    it('GET /api/v1/roles/:id - should get role by id (admin)', async () => {
      if (!createdIds.roleId) return;
      await request(app.getHttpServer())
        .get(`/api/v1/roles/${createdIds.roleId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.roleId);
        });
    });

    it('GET /api/v1/roles - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/roles')
        .expect(401);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // PERMISSIONS MODULE (ADMIN only)
  // ═══════════════════════════════════════════════════════════
  describe('Permissions', () => {
    it('GET /api/v1/permissions - should list permissions (admin)', () => {
      return request(app.getHttpServer())
        .get('/api/v1/permissions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/permissions - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/permissions')
        .expect(401);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // CUSTOMERS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Customers', () => {
    it('POST /api/v1/customers - should create customer', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          type: 'COMPANY',
          companyName: 'บริษัท ทดสอบ อีทูอี จำกัด',
          taxId: '0105560999999',
          phone: '02-999-8888',
          email: 'test-e2e@company.co.th',
          address: '999 ถนนสุขุมวิท',
          province: 'กรุงเทพมหานคร',
          district: 'วัฒนา',
          postalCode: '10110',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.customerId = res.body.data.id;
    });

    it('GET /api/v1/customers - should list customers', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/v1/customers/:id - should get customer by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/customers/${createdIds.customerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.customerId);
        });
    });

    it('PATCH /api/v1/customers/:id - should update customer', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/customers/${createdIds.customerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ phone: '02-111-2222' })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/customers/:id - should persist an ownerId reassignment', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/customers/${createdIds.customerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ownerId: createdIds.secondUserId })
        .expect(200);

      expect(res.body.data.ownerId).toBe(createdIds.secondUserId);

      const reread = await request(app.getHttpServer())
        .get(`/api/v1/customers/${createdIds.customerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.ownerId).toBe(createdIds.secondUserId);
    });

    it('GET /api/v1/customers - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/customers')
        .expect(401);
    });

    // Delete at end of suite
    it('DELETE /api/v1/customers/:id - should delete customer (admin)', () => {
      // We'll create another customer to delete so we keep the main one for other tests
      return request(app.getHttpServer())
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          type: 'INDIVIDUAL',
          companyName: 'นายทดสอบ ลบ',
        })
        .expect(201)
        .then((createRes) => {
          return request(app.getHttpServer())
            .delete(`/api/v1/customers/${createRes.body.data.id}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
        });
    });
  });

  // ═══════════════════════════════════════════════════════════
  // CONTACTS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Contacts', () => {
    it('POST /api/v1/contacts - should create contact', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          firstName: 'สมชาย',
          lastName: 'ใจดี',
          position: 'ผู้จัดการ',
          email: 'somchai@test.co.th',
          phone: '02-123-4567',
          mobile: '081-234-5678',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.contactId = res.body.data.id;
    });

    it('GET /api/v1/contacts/customer/:customerId - should get contacts by customer', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/contacts/customer/${createdIds.customerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/contacts/:id - should get contact by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/contacts/${createdIds.contactId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.contactId);
        });
    });

    it('PATCH /api/v1/contacts/:id - should update contact', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/contacts/${createdIds.contactId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ position: 'กรรมการผู้จัดการ' })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/contacts/:id - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/contacts/${createdIds.contactId}`)
        .expect(401);
    });

    it('DELETE /api/v1/contacts/:id - should delete contact', async () => {
      // Create one to delete
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          firstName: 'ลบ',
          lastName: 'ทดสอบ',
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/contacts/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // LEAD SOURCES MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Lead Sources', () => {
    it('POST /api/v1/lead-sources - should create lead source', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/lead-sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `E2E_TEST_SOURCE_${Date.now()}`,
          description: 'แหล่งที่มาจากการทดสอบ',
          isActive: true,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.leadSourceId = res.body.data.id;
    });

    it('GET /api/v1/lead-sources - should list lead sources', () => {
      return request(app.getHttpServer())
        .get('/api/v1/lead-sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/lead-sources/active - should list active lead sources', () => {
      return request(app.getHttpServer())
        .get('/api/v1/lead-sources/active')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/lead-sources/:id - should get lead source by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/lead-sources/${createdIds.leadSourceId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.leadSourceId);
        });
    });

    it('PATCH /api/v1/lead-sources/:id - should update lead source', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/lead-sources/${createdIds.leadSourceId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'อัปเดตคำอธิบาย' })
        .expect(200);
    });

    it('DELETE /api/v1/lead-sources/:id - should delete lead source (admin)', async () => {
      // Create one to delete
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/lead-sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: `DELETE_SOURCE_${Date.now()}` })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/lead-sources/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // LEADS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Leads', () => {
    it('POST /api/v1/leads - should create lead', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'ทดสอบ Lead จากระบบ E2E',
          description: 'Lead สำหรับทดสอบ API ทั้งหมด',
          customerId: createdIds.customerId,
          contactId: createdIds.contactId,
          sourceId: createdIds.leadSourceId,
          estimatedValue: 500000,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.leadId = res.body.data.id;
    });

    it('GET /api/v1/leads - should list leads', () => {
      return request(app.getHttpServer())
        .get('/api/v1/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/leads/:id - should get lead by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/leads/${createdIds.leadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.leadId);
        });
    });

    it('PATCH /api/v1/leads/:id - should update lead', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/leads/${createdIds.leadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ estimatedValue: 750000 })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/leads/:id - should persist an ownerId reassignment', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/leads/${createdIds.leadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ownerId: createdIds.secondUserId })
        .expect(200);

      expect(res.body.data.ownerId).toBe(createdIds.secondUserId);

      const reread = await request(app.getHttpServer())
        .get(`/api/v1/leads/${createdIds.leadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.ownerId).toBe(createdIds.secondUserId);
    });

    it('GET /api/v1/leads - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/leads')
        .expect(401);
    });

    it('DELETE /api/v1/leads/:id - should delete lead (admin)', async () => {
      // Create a lead to delete
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Lead สำหรับลบ' })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/leads/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // LEAD ACTIVITIES MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Lead Activities', () => {
    it('POST /api/v1/lead-activities - should create lead activity', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/lead-activities')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          leadId: createdIds.leadId,
          type: 'CALL',
          title: 'โทรติดตาม Lead ทดสอบ',
          description: 'พูดคุยเรื่องราคาและรายละเอียด',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.leadActivityId = res.body.data.id;
    });

    it('GET /api/v1/lead-activities/lead/:leadId - should get activities for lead', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/lead-activities/lead/${createdIds.leadId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/lead-activities/:id - should get lead activity by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/lead-activities/${createdIds.leadActivityId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.leadActivityId);
        });
    });

    it('PATCH /api/v1/lead-activities/:id - should update lead activity', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/lead-activities/${createdIds.leadActivityId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'อัปเดตรายละเอียดกิจกรรม' })
        .expect(200);
    });

    it('DELETE /api/v1/lead-activities/:id - should delete lead activity', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/lead-activities')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          leadId: createdIds.leadId,
          type: 'NOTE',
          title: 'กิจกรรมสำหรับลบ',
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/lead-activities/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // PIPELINES & STAGES MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Pipelines & Stages', () => {
    it('POST /api/v1/pipelines - should create pipeline (admin)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/pipelines')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `E2E Test Pipeline ${Date.now()}`,
          isDefault: false,
          isActive: true,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.pipelineId = res.body.data.id;
    });

    it('GET /api/v1/pipelines - should list all pipelines', () => {
      return request(app.getHttpServer())
        .get('/api/v1/pipelines')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/pipelines/default - should get default pipeline', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/pipelines/default')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      // Store default pipeline ID for deal tests
      if (res.body.data?.id) {
        createdIds.defaultPipelineId = res.body.data.id;
      }
    });

    it('GET /api/v1/pipelines/:id - should get pipeline by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/pipelines/${createdIds.pipelineId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.pipelineId);
        });
    });

    it('POST /api/v1/pipelines/stages - should create stage (admin)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/pipelines/stages')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          pipelineId: createdIds.pipelineId,
          name: 'ขั้นตอนทดสอบ',
          order: 1,
          probability: 25,
          color: '#3B82F6',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.stageId = res.body.data.id;
    });

    it('GET /api/v1/pipelines/:pipelineId/stages - should get stages for pipeline', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/pipelines/${createdIds.pipelineId}/stages`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('PATCH /api/v1/pipelines/stages/:id - should update stage (admin)', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/pipelines/stages/${createdIds.stageId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ probability: 50 })
        .expect(200);
    });

    it('DELETE /api/v1/pipelines/stages/:id - should delete stage (admin)', async () => {
      // Create a stage to delete
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/pipelines/stages')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          pipelineId: createdIds.pipelineId,
          name: 'สำหรับลบ',
          order: 99,
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/pipelines/stages/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // DEALS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Deals', () => {
    let defaultStageId: string;
    let defaultStages: any[] = [];

    beforeAll(async () => {
      // Get default pipeline stages for deal creation
      if (createdIds.defaultPipelineId) {
        const stagesRes = await request(app.getHttpServer())
          .get(`/api/v1/pipelines/${createdIds.defaultPipelineId}/stages`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        if (stagesRes.body.data && stagesRes.body.data.length > 0) {
          defaultStages = stagesRes.body.data;
          defaultStageId = defaultStages[0].id;
        }
      }
    });

    it('POST /api/v1/deals - should create deal', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/deals')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'ทดสอบ Deal ระบบ ERP',
          description: 'โปรเจค ERP สำหรับบริษัททดสอบ',
          customerId: createdIds.customerId,
          contactId: createdIds.contactId,
          value: 1500000,
          stageId: defaultStageId || createdIds.stageId,
          pipelineId: createdIds.defaultPipelineId || createdIds.pipelineId,
          expectedCloseDate: '2026-12-31',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.dealId = res.body.data.id;
    });

    it('GET /api/v1/deals - should list deals', () => {
      return request(app.getHttpServer())
        .get('/api/v1/deals')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/deals/:id - should get deal by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/deals/${createdIds.dealId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.dealId);
        });
    });

    it('GET /api/v1/deals/pipeline/:pipelineId - should get deals by pipeline', () => {
      const pipelineId = createdIds.defaultPipelineId || createdIds.pipelineId;
      return request(app.getHttpServer())
        .get(`/api/v1/deals/pipeline/${pipelineId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/deals/:id - should update deal', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/deals/${createdIds.dealId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ value: 2000000 })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/deals/:id - should persist an ownerId reassignment', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/deals/${createdIds.dealId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ownerId: createdIds.secondUserId })
        .expect(200);

      expect(res.body.data.ownerId).toBe(createdIds.secondUserId);

      // Re-read to prove the FK actually hit the database and was not reverted
      // by the stale `owner` relation loaded before the save.
      const reread = await request(app.getHttpServer())
        .get(`/api/v1/deals/${createdIds.dealId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.ownerId).toBe(createdIds.secondUserId);
    });

    it('PATCH /api/v1/deals/:id/stage - should change deal stage', async () => {
      // The target stage must belong to the same pipeline as the deal; the API
      // rejects cross-pipeline transitions with 400. Also avoid won/lost stages
      // so the deal stays OPEN and no lostReason is required.
      const targetStage = defaultStages.find(
        (s: any) => s.id !== defaultStageId && !s.isWon && !s.isLost,
      );
      expect(targetStage).toBeDefined();

      const res = await request(app.getHttpServer())
        .patch(`/api/v1/deals/${createdIds.dealId}/stage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stageId: targetStage.id })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.stageId).toBe(targetStage.id);
    });

    it('GET /api/v1/deals - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/deals')
        .expect(401);
    });

    it('DELETE /api/v1/deals/:id - should delete deal (admin)', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/deals')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Deal สำหรับลบ',
          value: 50000,
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/deals/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // LEAD CONVERSION
  // ═══════════════════════════════════════════════════════════
  describe('Lead Conversion', () => {
    it('POST /api/v1/leads/:id/convert - should convert lead to deal', async () => {
      // Create a fresh lead for conversion
      const leadRes = await request(app.getHttpServer())
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Lead สำหรับ Convert',
          customerId: createdIds.customerId,
          estimatedValue: 300000,
        })
        .expect(201);

      // ConvertLeadDto requires dealTitle
      const res = await request(app.getHttpServer())
        .post(`/api/v1/leads/${leadRes.body.data.id}/convert`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dealTitle: 'Deal จากการ Convert Lead', dealValue: 300000 })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('CONVERTED');
    });
  });

  // ═══════════════════════════════════════════════════════════
  // PRODUCTS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Products', () => {
    it('POST /api/v1/products/categories - should create product category', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/products/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `ซอฟต์แวร์ E2E ${Date.now()}`,
          description: 'หมวดหมู่ซอฟต์แวร์สำหรับทดสอบ',
          isActive: true,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.categoryId = res.body.data.id;
    });

    it('GET /api/v1/products/categories/all - should get all categories', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products/categories/all')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/products/categories/active - should get active categories', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products/categories/active')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/products/categories/:id - should update category', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/products/categories/${createdIds.categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'อัปเดตคำอธิบายหมวดหมู่' })
        .expect(200);
    });

    it('POST /api/v1/products - should create product', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sku: `PRD-E2E-${Date.now()}`,
          name: 'ระบบ ERP ทดสอบ',
          description: 'ซอฟต์แวร์ ERP สำหรับทดสอบ',
          categoryId: createdIds.categoryId,
          unit: 'license',
          price: 250000,
          cost: 100000,
          taxRate: 7,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.productId = res.body.data.id;
    });

    it('GET /api/v1/products - should list products', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/products/:id - should get product by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/products/${createdIds.productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.productId);
        });
    });

    it('PATCH /api/v1/products/:id - should update product', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/products/${createdIds.productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 280000 })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/products/:id - should persist a categoryId reassignment', async () => {
      const categoryRes = await request(app.getHttpServer())
        .post('/api/v1/products/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: `หมวดย้าย E2E ${Date.now()}` })
        .expect(201);

      const newCategoryId = categoryRes.body.data.id;

      const res = await request(app.getHttpServer())
        .patch(`/api/v1/products/${createdIds.productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ categoryId: newCategoryId })
        .expect(200);

      expect(res.body.data.categoryId).toBe(newCategoryId);

      const reread = await request(app.getHttpServer())
        .get(`/api/v1/products/${createdIds.productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.categoryId).toBe(newCategoryId);
    });

    it('GET /api/v1/products - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products')
        .expect(401);
    });

    it('DELETE /api/v1/products/:id - should delete product (admin)', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sku: `PRD-DEL-${Date.now()}`,
          name: 'สินค้าสำหรับลบ',
          price: 1000,
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/products/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('DELETE /api/v1/products/categories/:id - should delete category (admin)', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/products/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: `หมวดลบ ${Date.now()}` })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/products/categories/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // QUOTATIONS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Quotations', () => {
    it('POST /api/v1/quotations - should create quotation', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          contactId: createdIds.contactId,
          dealId: createdIds.dealId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          notes: 'ใบเสนอราคาทดสอบ',
          terms: 'ชำระภายใน 30 วัน',
          items: [
            {
              productId: createdIds.productId,
              description: 'ระบบ ERP License',
              quantity: 2,
              unitPrice: 250000,
              discount: 5,
              taxRate: 7,
              sortOrder: 1,
            },
          ],
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.quotationId = res.body.data.id;
    });

    it('GET /api/v1/quotations - should list quotations', () => {
      return request(app.getHttpServer())
        .get('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/quotations/:id - should get quotation by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/quotations/${createdIds.quotationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.quotationId);
        });
    });

    it('PATCH /api/v1/quotations/:id - should update quotation', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createdIds.quotationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ notes: 'อัปเดตหมายเหตุใบเสนอราคา' })
        .expect(200);
    });

    it('PATCH /api/v1/quotations/:id - should persist a customerId reassignment', async () => {
      const customerRes = await request(app.getHttpServer())
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ type: 'COMPANY', companyName: `บริษัทย้ายใบเสนอราคา ${Date.now()}` })
        .expect(201);

      const newCustomerId = customerRes.body.data.id;

      const draftRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for customer reassignment', quantity: 1, unitPrice: 5000 }],
        })
        .expect(201);

      const quotationId = draftRes.body.data.id;

      const res = await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${quotationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customerId: newCustomerId })
        .expect(200);

      expect(res.body.data.customerId).toBe(newCustomerId);

      const reread = await request(app.getHttpServer())
        .get(`/api/v1/quotations/${quotationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.customerId).toBe(newCustomerId);
    });

    it('PATCH /api/v1/quotations/:id/accept - should persist approvedBy', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for approvedBy test', quantity: 1, unitPrice: 10000 }],
        })
        .expect(201);

      const quotationId = createRes.body.data.id;

      await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${quotationId}/send`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const acceptRes = await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${quotationId}/accept`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(acceptRes.body.data.approvedBy).toBe(createdIds.adminUserId);

      const reread = await request(app.getHttpServer())
        .get(`/api/v1/quotations/${quotationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.approvedBy).toBe(createdIds.adminUserId);
    });

    it('PATCH /api/v1/quotations/:id/send - should send quotation', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createdIds.quotationId}/send`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('PATCH /api/v1/quotations/:id/accept - should accept quotation', async () => {
      // Create a new quotation to accept (since the one we sent might need a specific state)
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for accept test', quantity: 1, unitPrice: 10000 }],
        })
        .expect(201);

      // Send it first
      await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createRes.body.data.id}/send`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Accept it
      return request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createRes.body.data.id}/accept`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('PATCH /api/v1/quotations/:id/reject - should reject quotation', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for reject test', quantity: 1, unitPrice: 10000 }],
        })
        .expect(201);

      // Send it first
      await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createRes.body.data.id}/send`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Reject it
      return request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createRes.body.data.id}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('PATCH /api/v1/quotations/:id/cancel - should cancel quotation', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for cancel test', quantity: 1, unitPrice: 10000 }],
        })
        .expect(201);

      return request(app.getHttpServer())
        .patch(`/api/v1/quotations/${createRes.body.data.id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('GET /api/v1/quotations - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/quotations')
        .expect(401);
    });

    it('DELETE /api/v1/quotations/:id - should delete quotation (admin)', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for delete test', quantity: 1, unitPrice: 10000 }],
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/quotations/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // ACTIVITIES MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Activities', () => {
    it('POST /api/v1/activities - should create activity', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/activities')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          type: 'CALL',
          title: 'โทรติดตามลูกค้า E2E',
          description: 'โทรเพื่อหารือเรื่องโปรเจค',
          relatedType: 'CUSTOMER',
          relatedId: createdIds.customerId,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.activityId = res.body.data.id;
    });

    it('GET /api/v1/activities - should list activities', () => {
      return request(app.getHttpServer())
        .get('/api/v1/activities')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/activities/:id - should get activity by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/activities/${createdIds.activityId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.activityId);
        });
    });

    it('GET /api/v1/activities - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/activities')
        .expect(401);
    });

    it('DELETE /api/v1/activities/:id - should delete activity', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/activities')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          type: 'NOTE',
          title: 'กิจกรรมสำหรับลบ',
          relatedType: 'CUSTOMER',
          relatedId: createdIds.customerId,
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/activities/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // TASKS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Tasks', () => {
    it('POST /api/v1/tasks - should create task', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'จัดทำใบเสนอราคา E2E',
          description: 'จัดทำใบเสนอราคาสำหรับลูกค้าทดสอบ',
          assignedTo: createdIds.adminUserId,
          relatedType: 'DEAL',
          relatedId: createdIds.dealId,
          dueDate: '2026-09-15',
          priority: 'HIGH',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      createdIds.taskId = res.body.data.id;
    });

    it('GET /api/v1/tasks - should list tasks', () => {
      return request(app.getHttpServer())
        .get('/api/v1/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/tasks/:id - should get task by id', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/tasks/${createdIds.taskId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(createdIds.taskId);
        });
    });

    it('PATCH /api/v1/tasks/:id - should update task', () => {
      return request(app.getHttpServer())
        .patch(`/api/v1/tasks/${createdIds.taskId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ priority: 'URGENT' })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/tasks/:id - should persist an assignedTo reassignment', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/v1/tasks/${createdIds.taskId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ assignedTo: createdIds.secondUserId })
        .expect(200);

      expect(res.body.data.assignedTo).toBe(createdIds.secondUserId);

      const reread = await request(app.getHttpServer())
        .get(`/api/v1/tasks/${createdIds.taskId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(reread.body.data.assignedTo).toBe(createdIds.secondUserId);
    });

    it('GET /api/v1/tasks - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/tasks')
        .expect(401);
    });

    it('DELETE /api/v1/tasks/:id - should delete task', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'งานสำหรับลบ',
          assignedTo: createdIds.adminUserId,
        })
        .expect(201);

      return request(app.getHttpServer())
        .delete(`/api/v1/tasks/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // DASHBOARD MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Dashboard', () => {
    it('GET /api/v1/dashboard/overview - should return overview stats', () => {
      return request(app.getHttpServer())
        .get('/api/v1/dashboard/overview')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/dashboard/pipeline - should return pipeline overview', () => {
      return request(app.getHttpServer())
        .get('/api/v1/dashboard/pipeline')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/dashboard/sales-performance - should return sales performance', () => {
      return request(app.getHttpServer())
        .get('/api/v1/dashboard/sales-performance')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/dashboard/recent-activities - should return recent activities', () => {
      return request(app.getHttpServer())
        .get('/api/v1/dashboard/recent-activities')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/dashboard/overview - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/dashboard/overview')
        .expect(401);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // REPORTS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Reports', () => {
    it('GET /api/v1/reports/sales - should return sales report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/sales')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/leads - should return leads report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/conversion - should return conversion report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/conversion')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/revenue - should return revenue report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/revenue')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/pipeline - should return pipeline report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/pipeline')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/salesperson - should return salesperson report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/salesperson')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/quotations - should return quotations report', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/reports/sales - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/reports/sales')
        .expect(401);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // NOTIFICATIONS MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Notifications', () => {
    it('GET /api/v1/notifications - should get notifications', () => {
      return request(app.getHttpServer())
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('GET /api/v1/notifications/unread-count - should get unread count', () => {
      return request(app.getHttpServer())
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/notifications/read-all - should mark all notifications as read', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
        });
    });

    it('PATCH /api/v1/notifications/:id/read - should mark notification as read (or 404 if none)', () => {
      // Use a fake UUID; expect either 200 (if exists) or 404
      return request(app.getHttpServer())
        .patch('/api/v1/notifications/00000000-0000-0000-0000-000000000001/read')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect((res) => {
          expect([200, 404]).toContain(res.status);
        });
    });

    it('deal.stage_changed listener should persist a notification', async () => {
      // The notification listeners run fire-and-forget on raw SQL, so a broken
      // column name there never surfaces as a failing HTTP status. This asserts
      // the listener actually wrote a row.
      const stagesRes = await request(app.getHttpServer())
        .get(`/api/v1/pipelines/${createdIds.defaultPipelineId}/stages`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const openStages = stagesRes.body.data.filter((s: any) => !s.isWon && !s.isLost);
      expect(openStages.length).toBeGreaterThanOrEqual(2);

      const dealRes = await request(app.getHttpServer())
        .post('/api/v1/deals')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Deal ทดสอบ Notification',
          value: 12345,
          pipelineId: createdIds.defaultPipelineId,
          stageId: openStages[0].id,
        })
        .expect(201);

      const dealId = dealRes.body.data.id;

      await request(app.getHttpServer())
        .patch(`/api/v1/deals/${dealId}/stage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stageId: openStages[1].id })
        .expect(200);

      let notification: any;
      for (let attempt = 0; attempt < 30 && !notification; attempt++) {
        const list = await request(app.getHttpServer())
          .get('/api/v1/notifications?limit=50')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        notification = list.body.data.find(
          (n: any) => n.type === 'DEAL_STAGE_CHANGED' && n.data?.dealId === dealId,
        );

        if (!notification) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }

      expect(notification).toBeDefined();
      expect(notification.data.newStageId).toBe(openStages[1].id);
    }, 30000);

    it('GET /api/v1/notifications - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/notifications')
        .expect(401);
    });
  });

  // ═══════════════════════════════════════════════════════════
  // NOTIFICATION LISTENERS
  // ═══════════════════════════════════════════════════════════
  describe('Notification Listeners', () => {
    it('lead.scored → LEAD_HOT notification when score >= 70', async () => {
      // Create a lead owned by admin
      const leadRes = await request(app.getHttpServer())
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Lead HOT Notification Test' })
        .expect(201);

      const leadId = leadRes.body.data.id;

      // Create 3 MEETING activities (3 × 25 = 75 >= 70 → HOT)
      for (let i = 0; i < 3; i++) {
        await request(app.getHttpServer())
          .post('/api/v1/lead-activities')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ leadId, type: 'MEETING', title: `Meeting ${i + 1}` })
          .expect(201);
      }

      // Poll for LEAD_HOT notification
      let notification: any;
      for (let attempt = 0; attempt < 30 && !notification; attempt++) {
        const list = await request(app.getHttpServer())
          .get('/api/v1/notifications?limit=50')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        notification = list.body.data.find(
          (n: any) => n.type === 'LEAD_HOT' && n.data?.leadId === leadId,
        );

        if (!notification) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }

      expect(notification).toBeDefined();
      expect(notification.type).toBe('LEAD_HOT');
      expect(notification.data.leadId).toBe(leadId);
    }, 30000);

    it('deal.won → DEAL_WON notification', async () => {
      // Get default pipeline stages and find the WON stage
      const stagesRes = await request(app.getHttpServer())
        .get(`/api/v1/pipelines/${createdIds.defaultPipelineId}/stages`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const wonStage = stagesRes.body.data.find((s: any) => s.isWon === true);
      expect(wonStage).toBeDefined();

      const openStage = stagesRes.body.data.find((s: any) => !s.isWon && !s.isLost);
      expect(openStage).toBeDefined();

      // Create a deal
      const dealRes = await request(app.getHttpServer())
        .post('/api/v1/deals')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Deal WON Notification Test',
          value: 999999,
          pipelineId: createdIds.defaultPipelineId,
          stageId: openStage.id,
        })
        .expect(201);

      const dealId = dealRes.body.data.id;

      // Move deal to WON stage
      await request(app.getHttpServer())
        .patch(`/api/v1/deals/${dealId}/stage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stageId: wonStage.id })
        .expect(200);

      // Poll for DEAL_WON notification
      let notification: any;
      for (let attempt = 0; attempt < 30 && !notification; attempt++) {
        const list = await request(app.getHttpServer())
          .get('/api/v1/notifications?limit=50')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        notification = list.body.data.find(
          (n: any) => n.type === 'DEAL_WON' && n.data?.dealId === dealId,
        );

        if (!notification) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }

      expect(notification).toBeDefined();
      expect(notification.type).toBe('DEAL_WON');
      expect(notification.data.dealId).toBe(dealId);
    }, 30000);

    it('quotation.accepted → QUOTATION_ACCEPTED notification', async () => {
      // Create a quotation
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for accepted notification', quantity: 1, unitPrice: 50000 }],
        })
        .expect(201);

      const quotationId = createRes.body.data.id;

      // Send the quotation
      await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${quotationId}/send`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Accept the quotation
      await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${quotationId}/accept`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Poll for QUOTATION_ACCEPTED notification
      let notification: any;
      for (let attempt = 0; attempt < 30 && !notification; attempt++) {
        const list = await request(app.getHttpServer())
          .get('/api/v1/notifications?limit=50')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        notification = list.body.data.find(
          (n: any) => n.type === 'QUOTATION_ACCEPTED' && n.data?.quotationId === quotationId,
        );

        if (!notification) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }

      expect(notification).toBeDefined();
      expect(notification.type).toBe('QUOTATION_ACCEPTED');
      expect(notification.data.quotationId).toBe(quotationId);
    }, 30000);

    it('quotation.sent → QUOTATION_SENT notification', async () => {
      // Create a quotation
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/quotations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: createdIds.customerId,
          issueDate: '2026-01-15',
          validUntil: '2026-02-15',
          items: [{ description: 'Item for sent notification', quantity: 1, unitPrice: 30000 }],
        })
        .expect(201);

      const quotationId = createRes.body.data.id;

      // Send the quotation
      await request(app.getHttpServer())
        .patch(`/api/v1/quotations/${quotationId}/send`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Poll for QUOTATION_SENT notification
      let notification: any;
      for (let attempt = 0; attempt < 30 && !notification; attempt++) {
        const list = await request(app.getHttpServer())
          .get('/api/v1/notifications?limit=50')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        notification = list.body.data.find(
          (n: any) => n.type === 'QUOTATION_SENT' && n.data?.quotationId === quotationId,
        );

        if (!notification) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }

      expect(notification).toBeDefined();
      expect(notification.type).toBe('QUOTATION_SENT');
      expect(notification.data.quotationId).toBe(quotationId);
    }, 30000);
  });

  // ═══════════════════════════════════════════════════════════
  // RATE LIMITING
  // ═══════════════════════════════════════════════════════════
  describe('Rate Limiting', () => {
    it.todo('Rate limiting - requires parallel request tooling to test reliably');
  });

  // ═══════════════════════════════════════════════════════════
  // FILES MODULE
  // ═══════════════════════════════════════════════════════════
  describe('Files', () => {
    it('GET /api/v1/files/entity/:relatedType/:relatedId - should get files for entity', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/files/entity/CUSTOMER/${createdIds.customerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /api/v1/files/:id/download - should return 404 for non-existent file', () => {
      return request(app.getHttpServer())
        .get('/api/v1/files/00000000-0000-0000-0000-000000000001/download')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('DELETE /api/v1/files/:id - should return 404 for non-existent file', () => {
      return request(app.getHttpServer())
        .delete('/api/v1/files/00000000-0000-0000-0000-000000000001')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('GET /api/v1/files/entity/CUSTOMER/:id - should return 401 without token', () => {
      return request(app.getHttpServer())
        .get(`/api/v1/files/entity/CUSTOMER/${createdIds.customerId}`)
        .expect(401);
    });

    it.todo('POST /api/v1/files/upload - requires MinIO for multipart upload testing');
  });
});
