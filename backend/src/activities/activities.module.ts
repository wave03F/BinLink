import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesController } from './activities.controller';
import { TasksController } from './tasks.controller';
import { ActivitiesService } from './activities.service';
import { TasksService } from './tasks.service';
import { Activity } from './entities/activity.entity';
import { Task } from './entities/task.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Activity, Task])],
  controllers: [ActivitiesController, TasksController],
  providers: [ActivitiesService, TasksService],
  exports: [ActivitiesService, TasksService],
})
export class ActivitiesModule {}
