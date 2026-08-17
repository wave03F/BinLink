import { z } from 'zod';

export const customerFormSchema = z.object({
  type: z.enum(['INDIVIDUAL', 'COMPANY'], { required_error: 'Type is required' }),
  companyName: z.string().min(1, 'Company/Name is required').max(255),
  taxId: z.string().max(20).optional().or(z.literal('')),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  website: z.string().max(500).optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  province: z.string().max(100).optional().or(z.literal('')),
  district: z.string().max(100).optional().or(z.literal('')),
  subDistrict: z.string().max(100).optional().or(z.literal('')),
  postalCode: z.string().max(10).optional().or(z.literal('')),
  country: z.string().max(100).optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PROSPECT', 'CUSTOMER']).optional(),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
