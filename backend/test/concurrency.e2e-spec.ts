/**
 * Concurrency E2E: entity code generators must not produce duplicates.
 *
 * Prerequisites (same as api-all-endpoints.e2e-spec.ts):
 * 1. PostgreSQL running on localhost:5433
 * 2. Run `npm run seed` before executing this test
 *
 * The generators used to do:
 *   SELECT "xxxCode" ... WHERE "xxxCode" LIKE $1 ORDER BY ... LIMIT 1 FOR UPDATE
 * `FOR UPDATE` locks only the rows it returns, so it protects nothing when no row
 * matches the prefix yet, and two readers of the same "latest" row both computed
 * `last + 1`. Every code column has a UNIQUE constraint, so the duplicate surfaced
 * as a 500 on unique violation. These tests fire N parallel creates and assert
 * every request succeeds with a distinct code.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

const PARALLEL = 12;

describe('Code generation under concurrency (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;

  const createdCustomerIds: string[] = [];
  const createdLeadIds: string[] = [];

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
    // ResponseInterceptor / HttpExceptionFilter come from AppModule
    // (APP_INTERCEPTOR / APP_FILTER) - do not register them here.
    await app.init();

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@123' });

    if (login.status !== 200) {
      throw new Error(
        `Admin login failed (${login.status}): ${JSON.stringify(login.body)}. ` +
          `Make sure to run "npm run seed" before e2e tests.`,
      );
    }

    adminToken = login.body.data.tokens.accessToken;
  }, 60000);

  afterAll(async () => {
    for (const id of createdCustomerIds) {
      await request(app.getHttpServer())
        .delete(`/api/v1/customers/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
    }
    for (const id of createdLeadIds) {
      await request(app.getHttpServer())
        .delete(`/api/v1/leads/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
    }
    await app.close();
  }, 60000);

  it(`POST /api/v1/customers - ${PARALLEL} parallel creates all succeed with distinct customerCodes`, async () => {
    const stamp = Date.now();

    const responses = await Promise.all(
      Array.from({ length: PARALLEL }, (_, i) =>
        request(app.getHttpServer())
          .post('/api/v1/customers')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            type: 'INDIVIDUAL',
            companyName: `Concurrency Customer ${stamp}-${i}`,
          }),
      ),
    );

    const failures = responses
      .filter((r) => r.status !== 201)
      .map((r) => ({ status: r.status, body: r.body }));
    expect(failures).toEqual([]);

    for (const r of responses) {
      createdCustomerIds.push(r.body.data.id);
    }

    const codes = responses.map((r) => r.body.data.customerCode);
    for (const code of codes) {
      expect(code).toMatch(/^CUS-\d{8}-\d{5}$/);
    }
    expect(new Set(codes).size).toBe(PARALLEL);
  }, 60000);

  it(`POST /api/v1/leads - ${PARALLEL} parallel creates all succeed with distinct leadCodes`, async () => {
    const stamp = Date.now();

    const responses = await Promise.all(
      Array.from({ length: PARALLEL }, (_, i) =>
        request(app.getHttpServer())
          .post('/api/v1/leads')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ title: `Concurrency Lead ${stamp}-${i}` }),
      ),
    );

    const failures = responses
      .filter((r) => r.status !== 201)
      .map((r) => ({ status: r.status, body: r.body }));
    expect(failures).toEqual([]);

    for (const r of responses) {
      createdLeadIds.push(r.body.data.id);
    }

    const codes = responses.map((r) => r.body.data.leadCode);
    for (const code of codes) {
      expect(code).toMatch(/^LEAD-\d{8}-\d{5}$/);
    }
    expect(new Set(codes).size).toBe(PARALLEL);
  }, 60000);
});
