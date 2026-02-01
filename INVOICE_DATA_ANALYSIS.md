# Invoice Data Structure Analysis

## Based on Sample PDFs in `samplePDFs/` folder

### Files Analyzed:

- 26_Flyover Resorts_10-05-2023.pdf
- 15_Chai Minati_10-05-2023.pdf
- 27_Jiwan Plaza_10-05-2023.pdf
- 28_Kesri Dhaba_10-05-2023.pdf
- 29_Nagpal Restaurant_10-05-2023.pdf
- 30_Patiala Heart Institute_10-05-2023.pdf

### Filename Pattern:

`{InvoiceNumber}_{CustomerName}_{Date}.pdf`

Example: `26_Flyover Resorts_10-05-2023.pdf`

- Invoice Number: 26
- Customer: Flyover Resorts
- Date: 10-05-2023

---

## Data Fields Extracted from PDF Content

### From partial text extraction:

**Distance/Delivery Info:**

- Distance Km: 26

**Line Items Structure:**
Each item appears to have:

1. Item Code (e.g., 3402)
2. Quantity with Unit (e.g., "20 ltr", "30 ltr", "20 pcs")
3. Rate/Price (e.g., 90.00, 80.00, 110.00)
4. Tax Percentage (9.00%)
5. Tax Amount (e.g., 162.00, 216.00, 198.00)
6. Total Amount (e.g., 1,800.00, 2,400.00, 2,200.00)

**Sample Items from Invoice #26:**

1. Item 3402 - 20 ltr @ ₹90.00 (9% tax) = ₹1,800.00
2. Item 3402 - 30 ltr @ ₹80.00 (9% tax) = ₹2,400.00
3. Item 3402 - 20 pcs @ ₹110.00 (9% tax) = ₹2,200.00

**Totals:**

- Subtotal: ₹6,400.00
- Tax Amount: ₹576.00
- Different tax rates: 0.00%, 5.00%, 9.00%

---

## Questions to Clarify Invoice Structure

Please help me understand your invoice format better:

### 1. **Company/Header Information**

- What is your company name?
- Company address?
- Phone number?
- GST number?
- Any logo or branding?

### 2. **Customer Information**

- Customer name (from filename)
- Customer address?
- Customer phone?
- Customer GST number?

### 3. **Invoice Details**

- Invoice number (from filename)
- Invoice date (from filename)
- Due date?
- Payment terms?

### 4. **Line Items**

- What is "3402"? (Product code?)
- What products do you sell? (The PDFs show ltr/pcs units)
- Are these fuel/liquid products?
- Do you have a fixed product catalog?

### 5. **Delivery/Distance**

- What is "Distance Km: 26"?
- Is this delivery distance?
- Does it affect pricing?

### 6. **Tax Structure**

- You have multiple tax rates (0%, 5%, 9%)
- Are these GST rates?
- How do you determine which rate applies?

### 7. **Additional Fields**

- Any other information on the invoice?
- Payment method?
- Bank details?
- Terms and conditions?

---

## Current vs Required Data Structure

### Current Implementation (Hardcoded Sample):

```typescript
{
  invoiceNumber: 'INV-2025-001',
  invoiceDate: '26 December, 2025',
  companyName: 'ABC Retail Store',
  customerName: 'Rajesh Kumar',
  items: [
    { name: 'Dishwash Liquid', quantity: 2, price: 150, taxRate: 0.18 }
  ]
}
```

### What We Need to Match Your Format:

```typescript
{
  invoiceNumber: '26',
  invoiceDate: '10-05-2023',
  distanceKm: 26,
  companyName: '???',
  companyAddress: '???',
  customerName: 'Flyover Resorts',
  customerAddress: '???',
  items: [
    {
      itemCode: '3402',
      quantity: 20,
      unit: 'ltr',
      rate: 90.00,
      taxRate: 0.09, // 9%
      taxAmount: 162.00,
      totalAmount: 1800.00
    }
  ],
  subtotal: 6400.00,
  totalTax: 576.00,
  grandTotal: ???
}
```

---

## Next Steps

1. **Please describe your invoice format** or share a screenshot
2. **Confirm the data fields** listed above
3. **Provide company details** to include in the template
4. **Explain the product catalog** - what items do you sell?
5. **Clarify the distance field** - is this important?

Once I understand your exact invoice format, I can:

- Update the PDF template to match your current invoices
- Adjust the data structure
- Modify the invoice preview page
- Ensure the generated PDFs look identical to your existing ones
