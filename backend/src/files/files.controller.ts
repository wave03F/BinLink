import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FilesService } from './files.service';
import { FileRelatedType } from './entities/file-record.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

@ApiTags('Files')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        relatedType: { type: 'string', enum: Object.values(FileRelatedType) },
        relatedId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'File uploaded' })
  @ApiResponse({ status: 400, description: 'No file provided or file too large' })
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('relatedType') relatedType?: FileRelatedType,
    @Query('relatedId') relatedId?: string,
    @CurrentUser('id') userId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    return this.filesService.upload(file, userId!, relatedType, relatedId);
  }

  @Get('entity/:relatedType/:relatedId')
  @ApiOperation({ summary: 'Get files for an entity' })
  @ApiParam({ name: 'relatedType', enum: FileRelatedType })
  @ApiParam({ name: 'relatedId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Files retrieved' })
  async findByRelated(
    @Param('relatedType') relatedType: FileRelatedType,
    @Param('relatedId', ParseUUIDPipe) relatedId: string,
  ) {
    return this.filesService.findByRelated(relatedType, relatedId);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Get signed download URL for a file' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Download URL retrieved' })
  async getDownloadUrl(@Param('id', ParseUUIDPipe) id: string) {
    return this.filesService.getDownloadUrl(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a file' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'File deleted' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.filesService.remove(id);
    return { message: 'File deleted successfully' };
  }
}
