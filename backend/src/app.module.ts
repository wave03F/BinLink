import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { DatabaseModule } from './database/database.module';
import { CommonModule } from './common/common.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { CustomersModule } from './customers/customers.module';
import { ContactsModule } from './contacts/contacts.module';
import { LeadsModule } from './leads/leads.module';
import { LeadSourcesModule } from './lead-sources/lead-sources.module';
import { LeadActivitiesModule } from './lead-activities/lead-activities.module';
import { DealStagesModule } from './deal-stages/deal-stages.module';
import { DealsModule } from './deals/deals.module';
import { ProductsModule } from './products/products.module';
import { QuotationsModule } from './quotations/quotations.module';
import { ActivitiesModule } from './activities/activities.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FilesModule } from './files/files.module';
import { HealthController } from './health.controller';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

/**
 * ConfigService returns raw strings for values sourced from `.env`, so numeric
 * options must be coerced explicitly. Falls back to `fallback` when the value is
 * absent or not a usable positive number.
 */
function readPositiveInt(configService: ConfigService, key: string, fallback: number): number {
  const parsed = Number(configService.get(key));
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : fallback;
}

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate Limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: readPositiveInt(configService, 'THROTTLE_TTL', 60000),
          limit: readPositiveInt(configService, 'THROTTLE_LIMIT', 100),
        },
      ],
    }),

    // Event Emitter
    EventEmitterModule.forRoot(),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DATABASE_HOST', 'localhost'),
        port: configService.get<number>('DATABASE_PORT', 5432),
        username: configService.get<string>('DATABASE_USER', 'postgres'),
        password: configService.get<string>('DATABASE_PASSWORD', 'postgres'),
        database: configService.get<string>('DATABASE_NAME', 'sales_crm'),
        autoLoadEntities: true,
        // TODO: Move to TypeORM migrations for production safety.
        // `synchronize: true` + no NamingStrategy means raw SQL must use quoted
        // camelCase column names. Adding a NamingStrategy later will rename every
        // column; plan a migration to handle that transition.
        synchronize: configService.get<string>('NODE_ENV') !== 'production',
        logging: configService.get<string>('NODE_ENV') === 'development',
        ssl:
          configService.get<string>('DATABASE_SSL') === 'true'
            ? { rejectUnauthorized: false }
            : false,
      }),
    }),

    // Core Modules
    DatabaseModule,
    CommonModule,

    // Feature Modules
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    CustomersModule,
    ContactsModule,
    LeadsModule,
    LeadSourcesModule,
    LeadActivitiesModule,
    DealStagesModule,
    DealsModule,
    ProductsModule,
    QuotationsModule,
    ActivitiesModule,
    DashboardModule,
    ReportsModule,
    NotificationsModule,
    FilesModule,
  ],
  controllers: [HealthController],
  providers: [
    // Global JWT Auth Guard - all routes require auth by default
    // Use @Public() decorator to make routes public
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Global Throttler Guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // Global response envelope: wraps handler return values as
    // `{ success: true, data }` (and lifts `{ items, meta }` into
    // `{ success: true, data: items, meta }`).
    //
    // Registered here rather than in `main.ts` on purpose: module-level
    // registration is the single source of truth, so `main.ts`, e2e tests and any
    // future entry point all get the same wiring. Do NOT also call
    // `app.useGlobalInterceptors(...)` / `app.useGlobalFilters(...)` — that would
    // run them twice.
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    // Global error envelope: `{ success: false, error: { code, message, ... } }`.
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
  ],
})
export class AppModule {}
