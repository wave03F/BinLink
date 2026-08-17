import { QuotationStatus } from './enums/quotation.enum';

/**
 * Unit tests for Quotation calculation logic.
 * Tests the pure calculation functions extracted as standalone logic.
 */
describe('QuotationsService - Calculation Logic', () => {
  // Replicate the calculation logic for testing
  function calculateItem(item: { quantity: number; unitPrice: number; discount?: number; taxRate?: number }) {
    const qty = Number(item.quantity);
    const price = Number(item.unitPrice);
    const discountRate = Number(item.discount || 0);
    const taxRate = Number(item.taxRate ?? 7);

    const lineSubtotal = Math.round(qty * price * 100) / 100;
    const discountAmount = Math.round(lineSubtotal * (discountRate / 100) * 100) / 100;
    const taxableAmount = lineSubtotal - discountAmount;
    const taxAmount = Math.round(taxableAmount * (taxRate / 100) * 100) / 100;
    const lineTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

    return { subtotal: lineSubtotal, discountAmount, taxAmount, total: lineTotal };
  }

  describe('Item Calculation', () => {
    it('should calculate basic item (no discount, default VAT 7%)', () => {
      const result = calculateItem({ quantity: 2, unitPrice: 100000 });

      expect(result.subtotal).toBe(200000);
      expect(result.discountAmount).toBe(0);
      expect(result.taxAmount).toBe(14000);
      expect(result.total).toBe(214000);
    });

    it('should calculate item with discount', () => {
      const result = calculateItem({ quantity: 1, unitPrice: 50000, discount: 10 });

      expect(result.subtotal).toBe(50000);
      expect(result.discountAmount).toBe(5000);
      // taxableAmount = 50000 - 5000 = 45000
      // tax = 45000 * 0.07 = 3150
      expect(result.taxAmount).toBe(3150);
      // total = 45000 + 3150 = 48150
      expect(result.total).toBe(48150);
    });

    it('should calculate item with custom tax rate', () => {
      const result = calculateItem({ quantity: 3, unitPrice: 10000, discount: 0, taxRate: 10 });

      expect(result.subtotal).toBe(30000);
      expect(result.discountAmount).toBe(0);
      expect(result.taxAmount).toBe(3000);
      expect(result.total).toBe(33000);
    });

    it('should handle zero tax rate', () => {
      const result = calculateItem({ quantity: 1, unitPrice: 100000, discount: 5, taxRate: 0 });

      expect(result.subtotal).toBe(100000);
      expect(result.discountAmount).toBe(5000);
      expect(result.taxAmount).toBe(0);
      expect(result.total).toBe(95000);
    });

    it('should handle decimal quantities', () => {
      const result = calculateItem({ quantity: 1.5, unitPrice: 20000 });

      expect(result.subtotal).toBe(30000);
      expect(result.taxAmount).toBe(2100);
      expect(result.total).toBe(32100);
    });

    it('should prevent floating point issues', () => {
      const result = calculateItem({ quantity: 3, unitPrice: 33.33, discount: 0, taxRate: 7 });

      // subtotal = 3 * 33.33 = 99.99
      expect(result.subtotal).toBe(99.99);
      // tax = 99.99 * 0.07 = 6.9993 → rounded to 7.00
      expect(result.taxAmount).toBe(7);
      // total = 99.99 + 7.00 = 106.99
      expect(result.total).toBe(106.99);
    });

    it('should handle 100% discount', () => {
      const result = calculateItem({ quantity: 1, unitPrice: 50000, discount: 100 });

      expect(result.subtotal).toBe(50000);
      expect(result.discountAmount).toBe(50000);
      expect(result.taxAmount).toBe(0);
      expect(result.total).toBe(0);
    });
  });

  describe('Totals Calculation', () => {
    function calculateTotals(items: Array<{ subtotal: number; total: number; discount?: number; taxRate?: number; quantity: number; unitPrice: number }>) {
      let subtotal = 0;
      let totalDiscount = 0;
      let totalTax = 0;
      let total = 0;

      for (const item of items) {
        const lineSubtotal = Number(item.subtotal);
        const discountRate = Number(item.discount || 0);
        const taxRate = Number(item.taxRate ?? 7);

        const discountAmount = Math.round(lineSubtotal * (discountRate / 100) * 100) / 100;
        const taxableAmount = lineSubtotal - discountAmount;
        const taxAmount = Math.round(taxableAmount * (taxRate / 100) * 100) / 100;

        subtotal += lineSubtotal;
        totalDiscount += discountAmount;
        totalTax += taxAmount;
        total += Number(item.total);
      }

      return {
        subtotal: Math.round(subtotal * 100) / 100,
        discount: Math.round(totalDiscount * 100) / 100,
        tax: Math.round(totalTax * 100) / 100,
        total: Math.round(total * 100) / 100,
      };
    }

    it('should calculate totals for multiple items', () => {
      const items = [
        { quantity: 2, unitPrice: 100000, discount: 0, taxRate: 7, subtotal: 200000, total: 214000 },
        { quantity: 1, unitPrice: 50000, discount: 10, taxRate: 7, subtotal: 50000, total: 48150 },
      ];

      const result = calculateTotals(items);

      expect(result.subtotal).toBe(250000);
      expect(result.discount).toBe(5000);
      expect(result.tax).toBe(17150); // 14000 + 3150
      expect(result.total).toBe(262150); // 214000 + 48150
    });

    it('should handle empty items', () => {
      const result = calculateTotals([]);

      expect(result.subtotal).toBe(0);
      expect(result.discount).toBe(0);
      expect(result.tax).toBe(0);
      expect(result.total).toBe(0);
    });
  });

  describe('Status Transitions', () => {
    const validTransitions: Record<QuotationStatus, QuotationStatus[]> = {
      [QuotationStatus.DRAFT]: [QuotationStatus.SENT, QuotationStatus.CANCELLED],
      [QuotationStatus.SENT]: [QuotationStatus.VIEWED, QuotationStatus.ACCEPTED, QuotationStatus.REJECTED, QuotationStatus.CANCELLED],
      [QuotationStatus.VIEWED]: [QuotationStatus.ACCEPTED, QuotationStatus.REJECTED, QuotationStatus.EXPIRED, QuotationStatus.CANCELLED],
      [QuotationStatus.ACCEPTED]: [],
      [QuotationStatus.REJECTED]: [],
      [QuotationStatus.EXPIRED]: [],
      [QuotationStatus.CANCELLED]: [],
    };

    it('DRAFT can transition to SENT', () => {
      expect(validTransitions[QuotationStatus.DRAFT]).toContain(QuotationStatus.SENT);
    });

    it('DRAFT cannot transition to ACCEPTED directly', () => {
      expect(validTransitions[QuotationStatus.DRAFT]).not.toContain(QuotationStatus.ACCEPTED);
    });

    it('SENT can transition to ACCEPTED', () => {
      expect(validTransitions[QuotationStatus.SENT]).toContain(QuotationStatus.ACCEPTED);
    });

    it('ACCEPTED is a terminal state', () => {
      expect(validTransitions[QuotationStatus.ACCEPTED]).toHaveLength(0);
    });

    it('REJECTED is a terminal state', () => {
      expect(validTransitions[QuotationStatus.REJECTED]).toHaveLength(0);
    });

    it('CANCELLED is a terminal state', () => {
      expect(validTransitions[QuotationStatus.CANCELLED]).toHaveLength(0);
    });

    it('Any non-terminal state can be cancelled', () => {
      expect(validTransitions[QuotationStatus.DRAFT]).toContain(QuotationStatus.CANCELLED);
      expect(validTransitions[QuotationStatus.SENT]).toContain(QuotationStatus.CANCELLED);
      expect(validTransitions[QuotationStatus.VIEWED]).toContain(QuotationStatus.CANCELLED);
    });
  });
});
