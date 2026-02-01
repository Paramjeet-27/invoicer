export { };

declare global {
    interface Window {
        electronAPI?: {
            sendInvoice: (data: any) => void;
            onVoiceData: (callback: (event: any, data: any) => void) => void;
            getProducts: () => Promise<any[]>;
            addProduct: (product: any) => Promise<any>;
            deleteProduct: (id: number) => Promise<any>;
            generateInvoicePDF: (invoiceData: InvoiceData) => Promise<PDFGenerationResult>;
        };
    }

    interface InvoiceItem {
        name: string;
        quantity: number;
        price: number;
        taxRate?: number;
    }

    interface InvoiceData {
        invoiceNumber: string;
        invoiceDate: string;
        dueDate?: string;
        companyName?: string;
        companyAddress?: string;
        companyCity?: string;
        companyPhone?: string;
        customerName: string;
        customerAddress?: string;
        customerCity?: string;
        items: InvoiceItem[];
    }

    interface PDFGenerationResult {
        success: boolean;
        filePath?: string;
        canceled?: boolean;
        error?: string;
    }
}
