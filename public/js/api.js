// API Service
class ApiService {
    constructor() {
        this.baseURL = CONFIG.API_BASE_URL;
    }

    // Get authorization headers
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (STATE.token) {
            headers['Authorization'] = `Bearer ${STATE.token}`;
        }
        
        return headers;
    }

    // Generic request method
    async request(endpoint, options = {}) {
        try {
            const url = `${this.baseURL}${endpoint}`;
            const config = {
                headers: this.getHeaders(),
                ...options
            };

            const response = await fetch(url, config);
            
            if (!response.ok) {
                // Centralized auth failure handling
                if (response.status === 401 || response.status === 403) {
                    // Throw a specific message so handleError can trigger a single logout without extra toasts
                    throw new Error('Token inválido');
                }
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            const contentType = response.headers.get('content-type') || '';

            // Handle CSV downloads
            if (contentType.includes('text/csv')) {
                return response.blob();
            }

            // Handle responses with no content
            if (response.status === 204) {
                return null;
            }

            // JSON responses (tolerate empty body)
            if (contentType.includes('application/json')) {
                const text = await response.text();
                if (!text || text.trim().length === 0) {
                    return null;
                }
                return JSON.parse(text);
            }

            // Fallback: return text or null if empty
            const rawText = await response.text().catch(() => '');
            return rawText || null;
        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    }

    // Authentication
    async generateToken() {
        return this.request(CONFIG.ENDPOINTS.SESSION, {
            method: 'POST'
        });
    }

    async checkHealth() {
        return this.request(CONFIG.ENDPOINTS.HEALTH);
    }

    // Dashboard
    async getDashboardStats() {
        return this.request(CONFIG.ENDPOINTS.DASHBOARD);
    }

    // Products
    async getProducts(type = '', stock = 'all') {
        const params = new URLSearchParams();
        if (type) params.append('type', type);
        if (stock !== 'all') params.append('stock', stock);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.PRODUCTS}${query ? `?${query}` : ''}`);
    }

    async createProduct(data) {
        return this.request(CONFIG.ENDPOINTS.PRODUCTS, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateProduct(id, data) {
        return this.request(`${CONFIG.ENDPOINTS.PRODUCTS}/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async deleteProduct(id) {
        return this.request(`${CONFIG.ENDPOINTS.PRODUCTS}/${id}`, {
            method: 'DELETE'
        });
    }

    async exportProducts(type = '', stock = 'all') {
        const params = new URLSearchParams();
        if (type) params.append('type', type);
        if (stock !== 'all') params.append('stock', stock);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.PRODUCTS}/export${query ? `?${query}` : ''}`);
    }

    // Entries
    async getEntries(productId = '', period = '') {
        const params = new URLSearchParams();
        if (productId) params.append('productId', productId);
        if (period) params.append('period', period);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.ENTRIES}${query ? `?${query}` : ''}`);
    }

    async createEntry(data) {
        return this.request(CONFIG.ENDPOINTS.ENTRIES, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateEntry(id, data) {
        return this.request(`${CONFIG.ENDPOINTS.ENTRIES}/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async deleteEntry(id) {
        return this.request(`${CONFIG.ENDPOINTS.ENTRIES}/${id}`, {
            method: 'DELETE'
        });
    }

    async exportEntries(productId = '', period = '') {
        const params = new URLSearchParams();
        if (productId) params.append('productId', productId);
        if (period) params.append('period', period);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.ENTRIES}/export${query ? `?${query}` : ''}`);
    }

    // Requests
    async getRequests(departmentId = '', userId = '', productId = '', period = '') {
        const params = new URLSearchParams();
        if (departmentId) params.append('departmentId', departmentId);
        if (userId) params.append('userId', userId);
        if (productId) params.append('productId', productId);
        if (period) params.append('period', period);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.REQUESTS}${query ? `?${query}` : ''}`);
    }

    async createRequest(data) {
        return this.request(CONFIG.ENDPOINTS.REQUESTS, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateRequest(id, data) {
        return this.request(`${CONFIG.ENDPOINTS.REQUESTS}/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async deleteRequest(id) {
        return this.request(`${CONFIG.ENDPOINTS.REQUESTS}/${id}`, {
            method: 'DELETE'
        });
    }

    async exportRequests(departmentId = '', userId = '', productId = '', period = '') {
        const params = new URLSearchParams();
        if (departmentId) params.append('departmentId', departmentId);
        if (userId) params.append('userId', userId);
        if (productId) params.append('productId', productId);
        if (period) params.append('period', period);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.REQUESTS}/export${query ? `?${query}` : ''}`);
    }

    // Users
    async getUsers(departmentId = '') {
        const params = new URLSearchParams();
        if (departmentId) params.append('departmentId', departmentId);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.USERS}${query ? `?${query}` : ''}`);
    }

    async createUser(data) {
        return this.request(CONFIG.ENDPOINTS.USERS, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateUser(id, data) {
        return this.request(`${CONFIG.ENDPOINTS.USERS}/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async deleteUser(id) {
        return this.request(`${CONFIG.ENDPOINTS.USERS}/${id}`, {
            method: 'DELETE'
        });
    }

    async exportUsers(departmentId = '') {
        const params = new URLSearchParams();
        if (departmentId) params.append('departmentId', departmentId);
        
        const query = params.toString();
        return this.request(`${CONFIG.ENDPOINTS.USERS}/export${query ? `?${query}` : ''}`);
    }

    // Departments
    async getDepartments() {
        return this.request(CONFIG.ENDPOINTS.DEPARTMENTS);
    }

    async createDepartment(data) {
        return this.request(CONFIG.ENDPOINTS.DEPARTMENTS, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateDepartment(id, data) {
        return this.request(`${CONFIG.ENDPOINTS.DEPARTMENTS}/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async deleteDepartment(id) {
        return this.request(`${CONFIG.ENDPOINTS.DEPARTMENTS}/${id}`, {
            method: 'DELETE'
        });
    }

    async exportDepartments() {
        return this.request(`${CONFIG.ENDPOINTS.DEPARTMENTS}/export`);
    }

    // Audit
    async getAuditLogs(limit = 50) {
        return this.request(`${CONFIG.ENDPOINTS.AUDIT}?limit=${limit}`);
    }

    // Suppliers
    async getSupplierByCnpj(cnpj) {
        const clean = (cnpj || '').replace(/\D/g, '');
        return this.request(`${CONFIG.ENDPOINTS.SUPPLIERS}/cnpj/${encodeURIComponent(clean)}`);
    }
}

// Create global API instance
const api = new ApiService();