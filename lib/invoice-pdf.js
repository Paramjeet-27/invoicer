const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generate a professional invoice PDF
 * @param {Object} invoiceData - Invoice data structure
 * @param {string} outputPath - Full path where PDF should be saved
 * @returns {Promise<void>}
 */
function generateInvoicePDF(invoiceData, outputPath) {
    return new Promise((resolve, reject) => {
        try {
            // Create a document
            const doc = new PDFDocument({ 
                size: 'A4', 
                margin: 50,
                info: {
                    Title: `Invoice ${invoiceData.invoiceNumber}`,
                    Author: 'Voice Invoice System'
                }
            });

            // Pipe to file
            const stream = fs.createWriteStream(outputPath);
            doc.pipe(stream);

            // --- HEADER SECTION ---
            doc.fontSize(24)
               .fillColor('#2563eb')
               .text('INVOICE', 50, 50, { align: 'right' });

            doc.fontSize(10)
               .fillColor('#6b7280')
               .text(invoiceData.companyName || 'Your Company Name', 50, 50)
               .text(invoiceData.companyAddress || '123 Business Street', 50, 65)
               .text(invoiceData.companyCity || 'City, State 12345', 50, 78)
               .text(invoiceData.companyPhone || 'Phone: (555) 123-4567', 50, 91);

            // Horizontal line
            doc.strokeColor('#e5e7eb')
               .lineWidth(1)
               .moveTo(50, 120)
               .lineTo(545, 120)
               .stroke();

            // --- INVOICE INFO SECTION ---
            const infoY = 140;
            
            // Left side - Customer info
            doc.fontSize(10)
               .fillColor('#374151')
               .font('Helvetica-Bold')
               .text('BILL TO:', 50, infoY);
            
            doc.font('Helvetica')
               .fillColor('#6b7280')
               .text(invoiceData.customerName || 'Customer Name', 50, infoY + 15)
               .text(invoiceData.customerAddress || 'Customer Address', 50, infoY + 28)
               .text(invoiceData.customerCity || 'City, State', 50, infoY + 41);

            // Right side - Invoice details
            const rightX = 380;
            doc.font('Helvetica-Bold')
               .fillColor('#374151')
               .text('Invoice Number:', rightX, infoY, { width: 100, align: 'left' })
               .text('Invoice Date:', rightX, infoY + 15, { width: 100, align: 'left' })
               .text('Due Date:', rightX, infoY + 30, { width: 100, align: 'left' });

            doc.font('Helvetica')
               .fillColor('#6b7280')
               .text(invoiceData.invoiceNumber, rightX + 100, infoY, { align: 'right' })
               .text(invoiceData.invoiceDate, rightX + 100, infoY + 15, { align: 'right' })
               .text(invoiceData.dueDate || invoiceData.invoiceDate, rightX + 100, infoY + 30, { align: 'right' });

            // --- ITEMS TABLE ---
            const tableTop = 240;
            
            // Table header
            doc.rect(50, tableTop, 495, 25)
               .fillAndStroke('#f3f4f6', '#e5e7eb');

            doc.font('Helvetica-Bold')
               .fillColor('#374151')
               .fontSize(10)
               .text('Item', 60, tableTop + 8, { width: 200 })
               .text('Qty', 270, tableTop + 8, { width: 50, align: 'center' })
               .text('Price', 330, tableTop + 8, { width: 80, align: 'right' })
               .text('Tax', 420, tableTop + 8, { width: 50, align: 'right' })
               .text('Total', 480, tableTop + 8, { width: 65, align: 'right' });

            // Table rows
            let currentY = tableTop + 35;
            doc.font('Helvetica').fontSize(9).fillColor('#6b7280');

            invoiceData.items.forEach((item, index) => {
                const itemTotal = item.quantity * item.price;
                const itemTax = itemTotal * (item.taxRate || 0);
                const itemTotalWithTax = itemTotal + itemTax;

                // Alternate row background
                if (index % 2 === 0) {
                    doc.rect(50, currentY - 5, 495, 20)
                       .fillAndStroke('#fafafa', '#fafafa');
                }

                doc.fillColor('#374151')
                   .text(item.name, 60, currentY, { width: 200 })
                   .text(item.quantity.toString(), 270, currentY, { width: 50, align: 'center' })
                   .text(`₹${item.price.toFixed(2)}`, 330, currentY, { width: 80, align: 'right' })
                   .text(`₹${itemTax.toFixed(2)}`, 420, currentY, { width: 50, align: 'right' })
                   .text(`₹${itemTotalWithTax.toFixed(2)}`, 480, currentY, { width: 65, align: 'right' });

                currentY += 25;
            });

            // Line after items
            doc.strokeColor('#e5e7eb')
               .lineWidth(1)
               .moveTo(50, currentY + 5)
               .lineTo(545, currentY + 5)
               .stroke();

            // --- TOTALS SECTION ---
            const totalsX = 380;
            currentY += 25;

            // Calculate totals
            const subtotal = invoiceData.items.reduce((sum, item) => 
                sum + (item.quantity * item.price), 0);
            const totalTax = invoiceData.items.reduce((sum, item) => 
                sum + (item.quantity * item.price * (item.taxRate || 0)), 0);
            const grandTotal = subtotal + totalTax;

            doc.font('Helvetica')
               .fillColor('#6b7280')
               .text('Subtotal:', totalsX, currentY, { width: 100, align: 'left' })
               .text(`₹${subtotal.toFixed(2)}`, totalsX + 100, currentY, { align: 'right' });

            currentY += 18;
            doc.text('Tax:', totalsX, currentY, { width: 100, align: 'left' })
               .text(`₹${totalTax.toFixed(2)}`, totalsX + 100, currentY, { align: 'right' });

            currentY += 18;
            // Grand total with background
            doc.rect(totalsX - 10, currentY - 5, 175, 25)
               .fillAndStroke('#dbeafe', '#93c5fd');

            doc.font('Helvetica-Bold')
               .fontSize(12)
               .fillColor('#1e40af')
               .text('TOTAL:', totalsX, currentY + 3, { width: 100, align: 'left' })
               .text(`₹${grandTotal.toFixed(2)}`, totalsX + 100, currentY + 3, { align: 'right' });

            // --- FOOTER ---
            const footerY = 700;
            doc.fontSize(8)
               .fillColor('#9ca3af')
               .font('Helvetica')
               .text('Payment Terms: Due upon receipt', 50, footerY, { align: 'center' })
               .text('Thank you for your business!', 50, footerY + 12, { align: 'center' });

            doc.fontSize(7)
               .text('Generated by Voice Invoice System', 50, footerY + 30, { align: 'center' });

            // Finalize PDF
            doc.end();

            stream.on('finish', () => {
                resolve();
            });

            stream.on('error', (err) => {
                reject(err);
            });

        } catch (error) {
            reject(error);
        }
    });
}

module.exports = { generateInvoicePDF };
