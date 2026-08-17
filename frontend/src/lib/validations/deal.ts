import { z } from 'zod';

export const dealFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional().or(z.literal('')),
  customerId: z.string().uuid().optional().or(z.literal('')),
  contactId: z.string().uuid().optional().or(z.literal('')),
  value: z.coerce.number().min(0, 'Value must be >= 0').optional(),
  ownerId: z.string().uuid().optional().or(z.literal('')),
  expectedCloseDate: z.string().optional().or(z.literal('')),
});

export type DealFormValues = z.infer<typeof dealFormSchema>;
