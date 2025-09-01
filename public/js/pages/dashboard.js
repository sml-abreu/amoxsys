// Dashboard Page
class DashboardPage {
    constructor() {
        this.init();
    }

    init() {
        // No specific initialization needed for dashboard
    }

    async load() {
        try {
            await Promise.all([
                this.loadDashboardStats(),
                this.loadCharts()
            ]);
        } catch (error) {
            handleError(error, 'Dashboard');
        }
    }

    async loadDashboardStats() {
        try {
            const stats = await api.getDashboardStats();
            STATE.data.dashboardStats = stats;
            
            this.updateStatsCards(stats);
            this.updateRecentActivities(stats.recentActivities);
        } catch (error) {
            throw error;
        }
    }

    // Charts
    async loadCharts() {
        try {
            const [requests, products] = await Promise.all([
                api.getRequests(),
                api.getProducts()
            ]);

            this.renderRequestsByMonthChart(requests || []);
            this.renderProductsByTypeChart(products || []);
        } catch (error) {
            // Não falhe o dashboard por erro de gráficos; apenas logue
            console.warn('Falha ao carregar gráficos do dashboard:', error);
        }
    }

    renderRequestsByMonthChart(requests) {
        const canvas = document.getElementById('requests-by-month-chart');
        if (!canvas) return;

        // Preparar rótulos (últimos 12 meses)
        const months = this.getLastNMonths(12);
        const labels = months.map(m => this.formatMonthLabel(m));

        // Contagem por mês (YYYY-MM como chave)
        const countsMap = months.reduce((acc, m) => {
            acc[`${m.year}-${String(m.month + 1).padStart(2, '0')}`] = 0;
            return acc;
        }, {});

        (requests || []).forEach(r => {
            const d = new Date(r.requestDate);
            if (isNaN(d)) return;
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (key in countsMap) countsMap[key]++;
        });

        const data = Object.values(countsMap);

        // Cores
        const primary = this.getCssVar('--primary-500') || '#3b82f6';
        const primaryBg = this.getCssVar('--primary-100') || 'rgba(59,130,246,0.15)';

        // Destroy previous instance if exists
        if (this.requestsByMonthChart) {
            this.requestsByMonthChart.destroy();
        }

        this.requestsByMonthChart = new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Requisições',
                    data,
                    borderColor: primary,
                    backgroundColor: primaryBg,
                    tension: 0.3,
                    fill: true,
                    pointRadius: 3,
                    pointBackgroundColor: primary
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { display: false }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: { precision: 0 }
                    }
                }
            }
        });
    }

    renderProductsByTypeChart(products) {
        const canvas = document.getElementById('products-by-type-chart');
        if (!canvas) return;

        const activeProducts = (products || []).filter(p => p.active === true || p.active === 'true');
        const counts = {};
        activeProducts.forEach(p => {
            const type = (p.type || 'outros').toString();
            counts[type] = (counts[type] || 0) + 1;
        });

        const labels = Object.keys(counts).sort();
        const data = labels.map(l => counts[l]);

        // Paleta de cores a partir das CSS vars
        const paletteVars = [
            '--primary-400','--primary-500','--primary-600','--primary-700',
            '--success-500','--warning-500','--error-500',
            '--secondary-500','--secondary-400'
        ];
        const colors = labels.map((_, i) => this.getCssVar(paletteVars[i % paletteVars.length]) || '#94a3b8');

        if (this.productsByTypeChart) {
            this.productsByTypeChart.destroy();
        }

        this.productsByTypeChart = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: labels.map(this.titleize),
                datasets: [{
                    label: 'Produtos',
                    data,
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                },
                cutout: '55%'
            }
        });
    }

    updateStatsCards(stats) {
        // Update stat cards
        document.getElementById('total-products').textContent = formatNumber(stats.products.total);
        document.getElementById('total-entries').textContent = formatNumber(stats.entries.lastMonth);
        document.getElementById('total-requests').textContent = formatNumber(stats.requests.lastWeek);
        document.getElementById('low-stock').textContent = formatNumber(stats.products.lowStock + stats.products.zeroStock);
        
        // Update stock status
        const stockCard = document.querySelector('.stat-card:last-child');
        const stockIcon = stockCard.querySelector('.stat-icon');
        
        if (stats.products.status === 'alert') {
            stockIcon.style.backgroundColor = 'var(--error-500)';
        } else {
            stockIcon.style.backgroundColor = 'var(--success-500)';
        }
    }

    updateRecentActivities(activities) {
        const container = document.getElementById('recent-activities');
        clearElement(container);
        
        if (!activities || activities.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>Nenhuma atividade recente</h3>
                    <p>As atividades aparecerão aqui conforme você usar o sistema</p>
                </div>
            `;
            return;
        }
        
        activities.forEach(activity => {
            const item = createElement('div', 'activity-item');
            item.innerHTML = `
                <div class="activity-icon">
                    <i class="fas ${this.getActivityIcon(activity.action)}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-description">${activity.description}</div>
                    <div class="activity-time">${formatTimeAgo(activity.timestamp)}</div>
                </div>
            `;
            container.appendChild(item);
        });
    }

    getActivityIcon(action) {
        const icons = {
            CREATE_PRODUCT: 'fa-plus',
            UPDATE_PRODUCT: 'fa-edit',
            DELETE_PRODUCT: 'fa-trash',
            UPDATE_PRODUCT_QUANTITY: 'fa-exchange-alt',
            CREATE_ENTRY: 'fa-plus-circle',
            UPDATE_ENTRY: 'fa-edit',
            DELETE_ENTRY: 'fa-minus-circle',
            CREATE_REQUEST: 'fa-minus-circle',
            UPDATE_REQUEST: 'fa-edit',
            DELETE_REQUEST: 'fa-undo',
            CREATE_DEPARTMENT: 'fa-building',
            UPDATE_DEPARTMENT: 'fa-edit',
            DELETE_DEPARTMENT: 'fa-trash',
            CREATE_USER: 'fa-user-plus',
            UPDATE_USER: 'fa-user-edit',
            DELETE_USER: 'fa-user-minus'
        };
        return icons[action] || 'fa-info';
    }

    // Utils
    getCssVar(name) {
        return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    }

    getLastNMonths(n) {
        const arr = [];
        const now = new Date();
        // normalizar para o primeiro dia do mês atual sem horário
        const current = new Date(now.getFullYear(), now.getMonth(), 1);
        for (let i = n - 1; i >= 0; i--) {
            const d = new Date(current.getFullYear(), current.getMonth() - i, 1);
            arr.push({ year: d.getFullYear(), month: d.getMonth() });
        }
        return arr;
    }

    formatMonthLabel(m) {
        // m.month é 0-11
        const d = new Date(m.year, m.month, 1);
        const month = d.toLocaleString('pt-BR', { month: 'short' });
        return `${month}/${String(d.getFullYear()).slice(-2)}`;
    }

    titleize(s) {
        if (!s) return s;
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
}

// Create global instance
const dashboardPage = new DashboardPage();