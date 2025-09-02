// Configuration
const CONFIG = {
    API_BASE_URL: '/api',
    ENDPOINTS: {
        SESSION: '/session/token',
        HEALTH: '/health',
        DASHBOARD: '/dashboard/statistics',
        PRODUCTS: '/products',
        ENTRIES: '/entries',
        REQUESTS: '/requests',
        USERS: '/users',
        DEPARTMENTS: '/departments',
        AUDIT: '/audit/logs',
        SUPPLIERS: '/suppliers'
    },
    STORAGE_KEYS: {
        TOKEN: 'amox_token'
    },
    TOAST_DURATION: 5000,
    PRODUCT_TYPES: {
        maintenance: 'Manutenção',
        cleaning: 'Limpeza',
        packaging: 'Embalagem',
        office: 'Escritório',
        ppe: 'EPI',
        electrical: 'Elétrico',
        plumbing: 'Hidráulico',
        safety: 'Segurança',
        store: 'Loja',
        chemicals: 'Químicos'
    }
};

// Global state
const STATE = {
    token: null,
    currentPage: 'dashboard',
    data: {
        products: [],
        entries: [],
        requests: [],
        users: [],
        departments: [],
        auditLogs: [],
        dashboardStats: null
    },
    filters: {
        products: { type: '', stock: 'all' },
        entries: { productId: '', period: '' },
        requests: { departmentId: '', userId: '', productId: '', period: '' },
        users: { departmentId: '' },
        audit: { limit: 50 }
    }
};