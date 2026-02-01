'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function InvoicePage() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        checkAuth();
    }, []);

    async function checkAuth() {
        if (window.electronAPI) {
            const res = await window.electronAPI.checkAuthStatus();
            if (res.status === 'logged_in') {
                setUser(res.user);
            } else {
                setUser(null);
            }
            setLoading(false);
        }
    }

    // Hardcoded sample invoice data
    const sampleInvoice = {
        invoiceNumber: 'INV-2025-001',
        invoiceDate: new Date().toLocaleDateString('en-IN', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        }),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        }),
        companyName: 'ABC Retail Store',
        companyAddress: '123 Market Street',
        companyCity: 'Mumbai, Maharashtra 400001',
        companyPhone: '+91 22 1234 5678',
        customerName: 'Rajesh Kumar',
        customerAddress: '456 Residential Colony',
        customerCity: 'Mumbai, Maharashtra 400002',
        items: [
            {
                name: 'Dishwash Liquid - 500ml',
                quantity: 2,
                price: 150.00,
                taxRate: 0.18 // 18% GST
            },
            {
                name: 'Laundry Detergent - 1kg',
                quantity: 1,
                price: 250.00,
                taxRate: 0.18
            },
            {
                name: 'Floor Cleaner - 1L',
                quantity: 3,
                price: 120.00,
                taxRate: 0.18
            },
            {
                name: 'Hand Soap - 200ml',
                quantity: 5,
                price: 45.00,
                taxRate: 0.18
            }
        ]
    };

    // Calculate totals
    const subtotal = sampleInvoice.items.reduce((sum, item) => 
        sum + (item.quantity * item.price), 0);
    const totalTax = sampleInvoice.items.reduce((sum, item) => 
        sum + (item.quantity * item.price * (item.taxRate || 0)), 0);
    const grandTotal = subtotal + totalTax;

    const handleGeneratePDF = async () => {
        if (!window.electronAPI) {
            setMessage('❌ Electron API not available');
            return;
        }

        setIsGenerating(true);
        setMessage('');

        try {
            const result = await window.electronAPI.generateInvoicePDF(sampleInvoice);

            if (result.success) {
                setMessage(`✅ Invoice saved successfully to: ${result.filePath}`);
            } else if (result.canceled) {
                setMessage('ℹ️ PDF generation canceled');
            } else {
                setMessage(`❌ Error: ${result.error || 'Unknown error'}`);
            }
        } catch (error) {
            setMessage(`❌ Error: ${error}`);
        } finally {
            setIsGenerating(false);
        }
    };

    if (loading) return <div className="p-10 text-white bg-gray-900 min-h-screen">Verifying Access...</div>;

    if (!user) {
        return (
            <div className="p-10 text-white bg-gray-900 min-h-screen flex flex-col items-center justify-center">
                <h1 className="text-2xl font-bold text-red-400 mb-4">Login Required</h1>
                <p className="mb-6">Please log in to view and generate invoices.</p>
                <Link href="/" className="bg-blue-600 px-6 py-2 rounded">Back to Login</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-8 border-b border-gray-700 pb-4">
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
                        Invoice Preview
                    </h1>
                    <Link href="/" className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition">
                        ← Back to Home
                    </Link>
                </div>

                {/* Invoice Preview Card */}
                <div className="bg-white text-gray-900 rounded-xl shadow-2xl p-8 mb-6">
                    {/* Company & Invoice Header */}
                    <div className="flex justify-between mb-8 pb-6 border-b-2 border-gray-200">
                        <div>
                            <h2 className="text-2xl font-bold text-blue-600 mb-2">{sampleInvoice.companyName}</h2>
                            <p className="text-sm text-gray-600">{sampleInvoice.companyAddress}</p>
                            <p className="text-sm text-gray-600">{sampleInvoice.companyCity}</p>
                            <p className="text-sm text-gray-600">{sampleInvoice.companyPhone}</p>
                        </div>
                        <div className="text-right">
                            <h3 className="text-3xl font-bold text-blue-600 mb-2">INVOICE</h3>
                            <p className="text-sm text-gray-600">#{sampleInvoice.invoiceNumber}</p>
                        </div>
                    </div>

                    {/* Bill To & Invoice Details */}
                    <div className="grid grid-cols-2 gap-8 mb-8">
                        <div>
                            <h4 className="font-bold text-gray-700 mb-2">BILL TO:</h4>
                            <p className="font-semibold">{sampleInvoice.customerName}</p>
                            <p className="text-sm text-gray-600">{sampleInvoice.customerAddress}</p>
                            <p className="text-sm text-gray-600">{sampleInvoice.customerCity}</p>
                        </div>
                        <div className="text-right">
                            <div className="mb-2">
                                <span className="font-bold text-gray-700">Invoice Date: </span>
                                <span className="text-gray-600">{sampleInvoice.invoiceDate}</span>
                            </div>
                            <div>
                                <span className="font-bold text-gray-700">Due Date: </span>
                                <span className="text-gray-600">{sampleInvoice.dueDate}</span>
                            </div>
                        </div>
                    </div>

                    {/* Items Table */}
                    <table className="w-full mb-6">
                        <thead>
                            <tr className="bg-gray-100 border-b-2 border-gray-300">
                                <th className="text-left p-3 font-bold text-gray-700">Item</th>
                                <th className="text-center p-3 font-bold text-gray-700">Qty</th>
                                <th className="text-right p-3 font-bold text-gray-700">Price</th>
                                <th className="text-right p-3 font-bold text-gray-700">Tax</th>
                                <th className="text-right p-3 font-bold text-gray-700">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sampleInvoice.items.map((item, index) => {
                                const itemTotal = item.quantity * item.price;
                                const itemTax = itemTotal * (item.taxRate || 0);
                                const itemTotalWithTax = itemTotal + itemTax;

                                return (
                                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                                        <td className="p-3">{item.name}</td>
                                        <td className="p-3 text-center">{item.quantity}</td>
                                        <td className="p-3 text-right font-mono">₹{item.price.toFixed(2)}</td>
                                        <td className="p-3 text-right font-mono text-gray-600">₹{itemTax.toFixed(2)}</td>
                                        <td className="p-3 text-right font-mono font-semibold">₹{itemTotalWithTax.toFixed(2)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    {/* Totals */}
                    <div className="flex justify-end mb-6">
                        <div className="w-80">
                            <div className="flex justify-between py-2 border-b border-gray-200">
                                <span className="text-gray-600">Subtotal:</span>
                                <span className="font-mono">₹{subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-200">
                                <span className="text-gray-600">Tax (GST 18%):</span>
                                <span className="font-mono">₹{totalTax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-3 bg-blue-50 px-4 rounded-lg mt-2">
                                <span className="font-bold text-lg text-blue-900">TOTAL:</span>
                                <span className="font-bold text-lg text-blue-900 font-mono">₹{grandTotal.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="text-center pt-6 border-t border-gray-200">
                        <p className="text-sm text-gray-600">Payment Terms: Due upon receipt</p>
                        <p className="text-sm text-gray-500 mt-1">Thank you for your business!</p>
                    </div>
                </div>

                {/* Generate PDF Button */}
                <div className="flex flex-col items-center gap-4">
                    <button
                        onClick={handleGeneratePDF}
                        disabled={isGenerating}
                        className={`px-8 py-4 rounded-xl font-bold text-lg transition-all transform hover:scale-105 shadow-lg ${
                            isGenerating
                                ? 'bg-gray-600 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 shadow-blue-900/50'
                        }`}
                    >
                        {isGenerating ? '⏳ Generating PDF...' : '📄 Generate PDF Invoice'}
                    </button>

                    {message && (
                        <div className={`p-4 rounded-lg max-w-2xl text-center ${
                            message.startsWith('✅') ? 'bg-green-900/30 border border-green-500' :
                            message.startsWith('❌') ? 'bg-red-900/30 border border-red-500' :
                            'bg-blue-900/30 border border-blue-500'
                        }`}>
                            <p className="text-sm break-all">{message}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
