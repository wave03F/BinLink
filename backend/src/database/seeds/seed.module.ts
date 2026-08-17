import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { User } from '../../users/entities/user.entity';
import { Role } from '../../roles/entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { LoginHistory } from '../../auth/entities/login-history.entity';
import { LeadSource } from '../../lead-sources/entities/lead-source.entity';
import { LeadScoringRule } from '../../leads/entities/lead-scoring-rule.entity';
import { Pipeline } from '../../deal-stages/entities/pipeline.entity';
import { PipelineStage } from '../../deal-stages/entities/pipeline-stage.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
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
        entities: [User, Role, Permission, LoginHistory, LeadSource, LeadScoringRule, Pipeline, PipelineStage],
        synchronize: true,
      }),
    }),
    TypeOrmModule.forFeature([User, Role, Permission, LoginHistory, LeadSource, LeadScoringRule, Pipeline, PipelineStage]),
  ],
  providers: [SeedService],
})
export class SeedModule {}
