import { z } from 'zod';

export const quotationItemSchema = z.object({
  productId: z.string().optional().or(z.literal('')),
  description: z.string().min(1, 'Description is required').max(500),
  quantity: z.coerce.number().min(0.01, 'Quantity must be > 0'),
  unitPrice: z.coerce.number().min(0, 'Price must be >= 0'),
  discount: z.coerce.number().min(0).max(100).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(7),
});

export const quotationFormSchema = z.object({
  customerId: z.string().uuid('Customer is required'),
  contactId: z.string().optional().or(z.literal('')),
  dealId: z.string().optional().or(z.literal('')),
  issueDate: z.string().min(1, 'Issue date is required'),
  validUntil: z.string().min(1, 'Valid until date is required'),
  notes: z.string().optional().or(z.literal('')),
  terms: z.string().optional().or(z.literal('')),
  items: z.array(quotationItemSchema).min(1, 'At least one item is required'),
});

export type QuotationItemValues = z.infer<typeof quotationItemSchema>;
export type QuotationFormValues = z.infer<typeof quotationFormSchema>;

/**
 * Calculate line item totals (matches backend logic exactly).
 */
export function calculateItemTotals(item: { quantity: number; unitPrice: number; discount: number; taxRate: number }) {
  const subtotal = Math.round(item.quantity * item.unitPrice * 100) / 100;
  const discountAmount = Math.round(subtotal * (item.discount / 100) * 100) / 100;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = Math.round(taxableAmount * (item.taxRate / 100) * 100) / 100;
  const total = Math.round((taxableAmount + taxAmount) * 100) / 100;
  return { subtotal, discountAmount, taxAmount, total };
}

/**
 * Calculate quotation grand totals from items.
 */
export function calculateQuotationTotals(items: Array<{ quantity: number; unitPrice: number; discount: number; taxRate: number }>) {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;
  let grandTotal = 0;

  for (const item of items) {
    const calc = calculateItemTotals(item);
    subtotal += calc.subtotal;
    totalDiscount += calc.discountAmount;
    totalTax += calc.taxAmount;
    grandTotal += calc.total;
  }

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(totalDiscount * 100) / 100,
    tax: Math.round(totalTax * 100) / 100,
    total: Math.round(grandTotal * 100) / 100,
  };
}
