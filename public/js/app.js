// Main Application
class App {
    constructor() {
        // Single-run logout guard
        STATE.isLoggingOut = false;
        this.init();
    }

    async init() {
        // Check for existing token
        const savedToken = loadFromStorage(CONFIG.STORAGE_KEYS.TOKEN);
        if (savedToken) {
            STATE.token = savedToken;
            await this.validateToken();
        } else {
            this.showLogin();
        }

        // Setup event listeners
        this.setupEventListeners();
        
        // Handle initial route
        this.handleRoute();
        
        // Hide loading screen
        hideLoading();
    }

    setupEventListeners() {
        // Login
        document.getElementById('login-btn').addEventListener('click', () => this.login());
        
        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());
        
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                this.navigateTo(page);
            });
        });
        
        // Sidebar toggle for mobile
        document.querySelector('.sidebar-toggle').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('open');
        });
        
        // Sidebar close (mobile)
        const sidebarCloseBtn = document.querySelector('.sidebar-close');
        if (sidebarCloseBtn) {
            sidebarCloseBtn.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.remove('open');
            });
        }
        
        // Modal close
        document.querySelector('.modal-close').addEventListener('click', hideModal);
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                hideModal();
            }
        });
        
        // Handle browser back/forward
        window.addEventListener('hashchange', () => this.handleRoute());
        
        // Handle escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                hideModal();
            }
        });
    }

    async validateToken() {
        try {
            await api.checkHealth();
            this.showApp();
        } catch (error) {
            console.log('Token validation failed, showing login');
            this.showLogin();
        }
    }

    async login() {
        const loginBtn = document.getElementById('login-btn');
        const originalText = loginBtn.innerHTML;
        
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Conectando...';
        loginBtn.disabled = true;
        
        try {
            const response = await api.generateToken();
            STATE.token = response.token;
            saveToStorage(CONFIG.STORAGE_KEYS.TOKEN, STATE.token);
            // Reset logout guard after successful login
            STATE.isLoggingOut = false;
            
            showToast('success', 'Sucesso', 'Login realizado com sucesso!');
            this.showApp();
        } catch (error) {
            handleError(error, 'Login');
        } finally {
            loginBtn.innerHTML = originalText;
            loginBtn.disabled = false;
        }
    }

    logout() {
        // Prevent multiple toasts/logouts when token is invalid
        if (STATE.isLoggingOut) return;
        STATE.isLoggingOut = true;
        STATE.token = null;
        removeFromStorage(CONFIG.STORAGE_KEYS.TOKEN);
        this.showLogin();
        showToast('info', 'Logout', 'Você foi desconectado do sistema');
    }

    showLogin() {
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('app').classList.add('hidden');
    }

    showApp() {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        
        // Load initial data
        this.loadInitialData();
    }

    async loadInitialData() {
        try {
            // Load all basic data needed across pages
            const [products, departments, users] = await Promise.all([
                api.getProducts(),
                api.getDepartments(),
                api.getUsers()
            ]);
            
            STATE.data.products = products;
            STATE.data.departments = departments;
            STATE.data.users = users;
            
            // Load current page
            await this.loadCurrentPage();
        } catch (error) {
            handleError(error, 'Initial Data Load');
        }
    }

    handleRoute() {
        const page = getURLHash();
        this.navigateTo(page);
    }

    navigateTo(page) {
        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activeNavItem = document.querySelector(`[data-page="${page}"]`);
        if (activeNavItem) {
            activeNavItem.classList.add('active');
        }
        
        // Update page title
        const titleMap = {
            dashboard: 'Dashboard',
            products: 'Produtos',
            entries: 'Entradas',
            requests: 'Requisições',
            users: 'Usuários',
            departments: 'Setores',
            audit: 'Auditoria',
        };
        const titleEl = document.getElementById('page-title');
        if (titleEl) {
            titleEl.textContent = titleMap[page] || 'Dashboard';
        }
        
        // Show/hide pages
        document.querySelectorAll('.page').forEach(pageEl => {
            pageEl.classList.remove('active');
        });
        
        const targetPage = document.getElementById(`${page}-page`);
        if (targetPage) {
            targetPage.classList.add('active');
            STATE.currentPage = page;
            updateURLHash(page);
            this.loadCurrentPage();
        } else {
            // Default to dashboard
            this.navigateTo('dashboard');
        }
        
        // Close mobile sidebar
        document.querySelector('.sidebar').classList.remove('open');
    }

    async loadCurrentPage() {
        try {
            switch (STATE.currentPage) {
                case 'dashboard':
                    await dashboardPage.load();
                    break;
                case 'products':
                    await productsPage.load();
                    break;
                case 'entries':
                    await entriesPage.load();
                    break;
                case 'requests':
                    await requestsPage.load();
                    break;
                case 'users':
                    await usersPage.load();
                    break;
                case 'departments':
                    await departmentsPage.load();
                    break;
                case 'audit':
                    await auditPage.load();
                    break;
            }
        } catch (error) {
            handleError(error, `Load ${STATE.currentPage} page`);
        }
    }
}

// Global logout function
function logout() {
    if (window.app) {
        window.app.logout();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    handleError(event.reason, 'Unhandled Promise');
});

// Handle global errors
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    handleError(event.error, 'Global Error');
});