'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function AdminPage() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'inventory' | 'audit'>('inventory');
    const [products, setProducts] = useState<any[]>([]);
    const [auditLogs, setAuditLogs] = useState<any[]>([]);
    
    const [form, setForm] = useState({ 
        name: '', 
        price: '', 
        product_code: '', 
        hsn_code: '', 
        sgst: '9', 
        cgst: '9', 
        igst: '18', 
        unit: 'pcs', 
        category: 'Chemical' 
    });

    useEffect(() => {
        checkAuth();
    }, []);

    useEffect(() => {
        if (activeTab === 'inventory') loadProducts();
        if (activeTab === 'audit') loadAuditLogs();
    }, [activeTab]);

    async function checkAuth() {
        if (window.electronAPI) {
            const res = await window.electronAPI.checkAuthStatus();
            if (res.status === 'logged_in' && (res.user.role === 'admin' || res.user.role === 'super_admin')) {
                setUser(res.user);
                loadProducts();
            } else {
                setUser(null);
            }
            setLoading(false);
        }
    }

    async function loadProducts() {
        if (window.electronAPI) {
            const items = await window.electronAPI.getProducts();
            setProducts(items);
        }
    }

    async function loadAuditLogs() {
        if (window.electronAPI) {
            //@ts-ignore
            const logs = await window.electronAPI.getAuditLogs();
            setAuditLogs(logs);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!form.name || !user) return;

        if (window.electronAPI) {
            await window.electronAPI.addProduct({
                ...form,
                price: parseFloat(form.price) || 0,
                sgst: parseFloat(form.sgst) || 0,
                cgst: parseFloat(form.cgst) || 0,
                igst: parseFloat(form.igst) || 0,
                aliases: [form.name.toLowerCase(), (form.product_code || '').toLowerCase()]
            }, user.id);
            setForm({ 
                name: '', price: '', product_code: '', hsn_code: '', 
                sgst: '9', cgst: '9', igst: '18', unit: 'pcs', category: 'Chemical' 
            });
            loadProducts();
        }
    }

    async function handleDelete(id: number) {
        if (window.electronAPI && user) {
            await window.electronAPI.deleteProduct(id, user.id);
            loadProducts();
        }
    }

    if (loading) return <div className="p-10 text-white bg-gray-900 min-h-screen">Verifying Access...</div>;

    if (!user) {
        return (
            <div className="p-10 text-white bg-gray-900 min-h-screen flex flex-col items-center justify-center">
                <h1 className="text-2xl font-bold text-red-400 mb-4">Access Denied</h1>
                <p className="mb-6">You do not have permission to view the Admin Dashboard.</p>
                <Link href="/" className="bg-blue-600 px-6 py-2 rounded">Back to Home</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <div className="max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-4">
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                        Admin Dashboard
                    </h1>
                    <Link href="/" className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition text-xs">
                        ← Back to Home
                    </Link>
                </div>

                {/* Tabs */}
                <div className="flex gap-4 mb-6">
                    <button 
                        onClick={() => setActiveTab('inventory')}
                        className={`px-6 py-2 rounded-t-lg font-bold border-b-2 transition ${activeTab === 'inventory' ? 'border-blue-500 bg-gray-800' : 'border-transparent text-gray-500'}`}
                    >
                        Inventory Manager
                    </button>
                    <button 
                        onClick={() => setActiveTab('audit')}
                        className={`px-6 py-2 rounded-t-lg font-bold border-b-2 transition ${activeTab === 'audit' ? 'border-blue-500 bg-gray-800' : 'border-transparent text-gray-500'}`}
                    >
                        Audit History
                    </button>
                </div>

                {/* TAB CONTENT: INVENTORY */}
                {activeTab === 'inventory' && (
                    <>
                        <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 mb-8">
                            <h2 className="text-lg font-semibold mb-4 text-blue-300">Quick Add Item</h2>
                            <form onSubmit={handleSubmit} className="grid grid-cols-4 gap-4 items-end">
                                <div className="col-span-2">
                                    <label className="block text-xs uppercase text-gray-400 mb-1">Product Name</label>
                                    <input
                                        value={form.name}
                                        onChange={e => setForm({ ...form, name: e.target.value })}
                                        className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 outline-none"
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-xs uppercase text-gray-400 mb-1">Price (₹)</label>
                                    <input
                                        type="number"
                                        value={form.price}
                                        onChange={e => setForm({ ...form, price: e.target.value })}
                                        className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 outline-none"
                                    />
                                </div>
                                <div className="col-span-1">
                                    <button
                                        type="submit"
                                        className="w-full px-6 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium transition"
                                    >
                                        Add
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div className="bg-gray-800/30 rounded-xl border border-gray-700 overflow-hidden">
                            <table className="w-full text-left">
                                <thead className="bg-gray-800/80 text-gray-300 font-semibold border-b border-gray-700">
                                    <tr>
                                        <th className="p-4">Name</th>
                                        <th className="p-4 text-right">Selling Price</th>
                                        <th className="p-4 text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700/50">
                                    {products.length === 0 ? (
                                        <tr><td colSpan={3} className="p-8 text-center text-gray-500">No active products.</td></tr>
                                    ) : (
                                        products.map(p => (
                                            <tr key={p.id} className="hover:bg-white/5 transition">
                                                <td className="p-4 font-medium">{p.name}</td>
                                                <td className="p-4 text-right font-mono text-emerald-400">₹{p.price.toFixed(2)}</td>
                                                <td className="p-4 text-center">
                                                    <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:bg-red-400/10 px-3 py-1 rounded transition text-xs">
                                                        Deactivate
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {/* TAB CONTENT: AUDIT HISTORY */}
                {activeTab === 'audit' && (
                    <div className="bg-gray-800/30 rounded-xl border border-gray-700 overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-gray-800/80 text-gray-300 font-semibold border-b border-gray-700">
                                <tr>
                                    <th className="p-4">Timestamp</th>
                                    <th className="p-4">User</th>
                                    <th className="p-4">Action</th>
                                    <th className="p-4">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700/50">
                                {auditLogs.length === 0 ? (
                                    <tr><td colSpan={4} className="p-8 text-center text-gray-500">No audit logs found.</td></tr>
                                ) : (
                                    auditLogs.map(log => (
                                        <tr key={log.id} className="hover:bg-white/5 transition text-xs">
                                            <td className="p-4 text-gray-400">{new Date(log.created_at).toLocaleString()}</td>
                                            <td className="p-4 text-blue-400 font-bold">{log.username || 'System'}</td>
                                            <td className="p-4 uppercase font-mono">{log.action_type.replace(/_/g, ' ')}</td>
                                            <td className="p-4 text-gray-300 truncate max-w-xs">{log.target_table} ID: {log.target_id}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
