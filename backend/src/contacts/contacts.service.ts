import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contact } from './entities/contact.entity';
import { CreateContactDto, UpdateContactDto } from './dto';

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);

  constructor(
    @InjectRepository(Contact)
    private readonly contactRepository: Repository<Contact>,
  ) {}

  async create(createContactDto: CreateContactDto): Promise<Contact> {
    const { isPrimary, ...data } = createContactDto;

    // If setting as primary, unset other primary contacts for this customer
    if (isPrimary) {
      await this.unsetPrimaryForCustomer(data.customerId);
    }

    const contact = this.contactRepository.create({
      ...data,
      isPrimary: isPrimary || false,
    });

    const savedContact = await this.contactRepository.save(contact);
    this.logger.log(
      `Contact created: ${savedContact.firstName} ${savedContact.lastName} for customer ${savedContact.customerId}`,
    );

    return savedContact;
  }

  async findAllByCustomer(customerId: string): Promise<Contact[]> {
    return this.contactRepository.find({
      where: { customerId },
      order: { isPrimary: 'DESC', firstName: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({
      where: { id },
      relations: ['customer'],
    });

    if (!contact) {
      throw new NotFoundException({
        code: 'CONTACT_NOT_FOUND',
        message: 'Contact not found',
      });
    }

    return contact;
  }

  async update(id: string, updateContactDto: UpdateContactDto): Promise<Contact> {
    const contact = await this.findOne(id);
    const { isPrimary, ...data } = updateContactDto;

    // If setting as primary, unset other primary contacts for this customer
    if (isPrimary === true) {
      await this.unsetPrimaryForCustomer(contact.customerId);
    }

    Object.assign(contact, data);
    if (isPrimary !== undefined) {
      contact.isPrimary = isPrimary;
    }

    const updatedContact = await this.contactRepository.save(contact);
    this.logger.log(`Contact updated: ${updatedContact.id}`);

    return updatedContact;
  }

  async remove(id: string): Promise<void> {
    const contact = await this.findOne(id);
    await this.contactRepository.remove(contact);
    this.logger.log(`Contact deleted: ${id}`);
  }

  /**
   * Unset isPrimary for all contacts of a given customer.
   */
  private async unsetPrimaryForCustomer(customerId: string): Promise<void> {
    await this.contactRepository.update(
      { customerId, isPrimary: true },
      { isPrimary: false },
    );
  }
}
