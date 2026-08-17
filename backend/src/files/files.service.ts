import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { FileRecord, FileRelatedType } from './entities/file-record.entity';
import { StorageService } from './storage.service';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    @InjectRepository(FileRecord)
    private readonly fileRepository: Repository<FileRecord>,
    private readonly storageService: StorageService,
  ) {}

  async upload(
    file: Express.Multer.File,
    userId: string,
    relatedType?: FileRelatedType,
    relatedId?: string,
  ): Promise<FileRecord> {
    // Generate unique storage key
    const ext = file.originalname.split('.').pop() || '';
    const storageKey = `${relatedType?.toLowerCase() || 'general'}/${uuidv4()}.${ext}`;

    // Upload to S3/MinIO
    const fileUrl = await this.storageService.upload(storageKey, file.buffer, file.mimetype);

    // Save metadata to DB
    const record = this.fileRepository.create({
      fileName: file.originalname,
      fileUrl,
      mimeType: file.mimetype,
      size: file.size,
      storageKey,
      relatedType: relatedType || null,
      relatedId: relatedId || null,
      uploadedBy: userId,
    });

    const saved = await this.fileRepository.save(record);
    this.logger.log(`File uploaded: ${saved.fileName} (${saved.storageKey})`);
    return saved;
  }

  async findByRelated(relatedType: FileRelatedType, relatedId: string): Promise<FileRecord[]> {
    return this.fileRepository.find({
      where: { relatedType, relatedId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<FileRecord> {
    const file = await this.fileRepository.findOne({ where: { id } });
    if (!file) {
      throw new NotFoundException('File not found');
    }
    return file;
  }

  async getDownloadUrl(id: string): Promise<{ url: string; fileName: string }> {
    const file = await this.findOne(id);
    const url = await this.storageService.getSignedDownloadUrl(file.storageKey);
    return { url, fileName: file.fileName };
  }

  async remove(id: string): Promise<void> {
    const file = await this.findOne(id);

    // Delete from S3
    try {
      await this.storageService.delete(file.storageKey);
    } catch (error) {
      this.logger.warn(`Failed to delete from S3: ${file.storageKey}`);
    }

    // Delete metadata
    await this.fileRepository.remove(file);
    this.logger.log(`File deleted: ${file.fileName}`);
  }
}
