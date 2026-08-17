import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { SeedService } from './seed.service';

async function runSeed() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seedService = app.get(SeedService);

  console.log('Starting database seeding...');

  await seedService.run();

  console.log('Database seeding completed!');
  await app.close();
}

runSeed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});
