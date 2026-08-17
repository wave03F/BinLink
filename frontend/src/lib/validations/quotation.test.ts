import { calculateItemTotals, calculateQuotationTotals } from './quotation';

describe('Quotation Calculation', () => {
  describe('calculateItemTotals', () => {
    it('basic item: 2 × 100000, no discount, 7% VAT', () => {
      const result = calculateItemTotals({ quantity: 2, unitPrice: 100000, discount: 0, taxRate: 7 });
      expect(result.subtotal).toBe(200000);
      expect(result.discountAmount).toBe(0);
      expect(result.taxAmount).toBe(14000);
      expect(result.total).toBe(214000);
    });

    it('item with 10% discount', () => {
      const result = calculateItemTotals({ quantity: 1, unitPrice: 50000, discount: 10, taxRate: 7 });
      expect(result.subtotal).toBe(50000);
      expect(result.discountAmount).toBe(5000);
      expect(result.taxAmount).toBe(3150);
      expect(result.total).toBe(48150);
    });

    it('zero tax rate', () => {
      const result = calculateItemTotals({ quantity: 1, unitPrice: 100000, discount: 5, taxRate: 0 });
      expect(result.subtotal).toBe(100000);
      expect(result.discountAmount).toBe(5000);
      expect(result.taxAmount).toBe(0);
      expect(result.total).toBe(95000);
    });

    it('100% discount results in 0 total', () => {
      const result = calculateItemTotals({ quantity: 1, unitPrice: 50000, discount: 100, taxRate: 7 });
      expect(result.total).toBe(0);
    });

    it('handles floating point correctly (3 × 33.33)', () => {
      const result = calculateItemTotals({ quantity: 3, unitPrice: 33.33, discount: 0, taxRate: 7 });
      expect(result.subtotal).toBe(99.99);
      expect(result.taxAmount).toBe(7);
      expect(result.total).toBe(106.99);
    });

    it('decimal quantity (1.5 × 20000)', () => {
      const result = calculateItemTotals({ quantity: 1.5, unitPrice: 20000, discount: 0, taxRate: 7 });
      expect(result.subtotal).toBe(30000);
      expect(result.total).toBe(32100);
    });
  });

  describe('calculateQuotationTotals', () => {
    it('sums multiple items correctly', () => {
      const items = [
        { quantity: 2, unitPrice: 100000, discount: 0, taxRate: 7 },
        { quantity: 1, unitPrice: 50000, discount: 10, taxRate: 7 },
      ];
      const result = calculateQuotationTotals(items);
      expect(result.subtotal).toBe(250000);
      expect(result.discount).toBe(5000);
      expect(result.tax).toBe(17150);
      expect(result.total).toBe(262150);
    });

    it('empty items returns zeros', () => {
      const result = calculateQuotationTotals([]);
      expect(result.subtotal).toBe(0);
      expect(result.discount).toBe(0);
      expect(result.tax).toBe(0);
      expect(result.total).toBe(0);
    });

    it('single item matches calculateItemTotals', () => {
      const item = { quantity: 5, unitPrice: 1000, discount: 20, taxRate: 7 };
      const itemResult = calculateItemTotals(item);
      const totalResult = calculateQuotationTotals([item]);
      expect(totalResult.total).toBe(itemResult.total);
    });
  });
});
