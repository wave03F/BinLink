import { z } from 'zod';

export const leadFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional().or(z.literal('')),
  customerId: z.string().uuid().optional().or(z.literal('')),
  contactId: z.string().uuid().optional().or(z.literal('')),
  sourceId: z.string().uuid().optional().or(z.literal('')),
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'CONVERTED', 'LOST']).optional(),
  ownerId: z.string().uuid().optional().or(z.literal('')),
  estimatedValue: z.coerce.number().min(0, 'Value must be >= 0').optional(),
  expectedCloseDate: z.string().optional().or(z.literal('')),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;

export const convertLeadSchema = z.object({
  dealTitle: z.string().min(1, 'Deal title is required').max(255),
  dealValue: z.coerce.number().min(0).optional(),
});

export type ConvertLeadValues = z.infer<typeof convertLeadSchema>;
