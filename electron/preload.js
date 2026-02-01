const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    sendInvoice: (data) => ipcRenderer.send('send-invoice', data),
    onVoiceData: (callback) => ipcRenderer.on('voice-data', callback),
    // Auth & Setup
    checkAuthStatus: () => ipcRenderer.invoke('check-auth-status'),
    login: (credentials) => ipcRenderer.invoke('login', credentials),
    logout: () => ipcRenderer.invoke('logout'),
    createInitialAdmin: (data) => ipcRenderer.invoke('create-initial-admin', data),
    // DB Methods
    getProducts: () => ipcRenderer.invoke('get-products'),
    addProduct: (product) => ipcRenderer.invoke('add-product', product),
    deleteProduct: (id) => ipcRenderer.invoke('delete-product', id),
    // Clients
    getClients: () => ipcRenderer.invoke('get-clients'),
    addClient: (client) => ipcRenderer.invoke('add-client', client),
    deleteClient: (id) => ipcRenderer.invoke('delete-client', id),
    // Invoices
    getInvoices: () => ipcRenderer.invoke('get-invoices'),
    getNextInvoiceNumber: () => ipcRenderer.invoke('get-next-invoice-number'),
    // Profile
    getProfile: () => ipcRenderer.invoke('get-profile'),
    saveProfile: (profile) => ipcRenderer.invoke('save-profile', profile),
    // PDF Generation
    generateInvoicePDF: (invoiceData) => ipcRenderer.invoke('generate-invoice-pdf', invoiceData),
});
