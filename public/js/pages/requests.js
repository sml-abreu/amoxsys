// Requests Page
class RequestsPage {
    constructor() {
        this.init();
    }

    init() {
        // Event listeners
        document.getElementById('add-request-btn').addEventListener('click', () => this.showAddRequestModal());
        document.getElementById('export-requests-btn').addEventListener('click', () => this.exportRequests());
        document.getElementById('request-department-filter').addEventListener('change', () => this.applyFilters());
        document.getElementById('request-user-filter').addEventListener('change', () => this.applyFilters());
        document.getElementById('request-product-filter').addEventListener('change', () => this.applyFilters());
        document.getElementById('request-period-filter').addEventListener('change', () => this.applyFilters());
    }

    async load() {
        try {
            await this.loadFiltersData();
            await this.loadRequests();
        } catch (error) {
            handleError(error, 'Requests');
        }
    }

    async loadFiltersData() {
        try {
            // Load departments for filter
            const departments = await api.getDepartments();
            const departmentFilter = document.getElementById('request-department-filter');
            
            while (departmentFilter.children.length > 1) {
                departmentFilter.removeChild(departmentFilter.lastChild);
            }
            
            departments.forEach(dept => {
                const label = `${dept.name}${dept.active === false ? ' (inativo)' : ''}`;
                const option = createElement('option', '', label);
                option.value = dept.id;
                departmentFilter.appendChild(option);
            });

            // Load users for filter
            const users = await api.getUsers();
            const userFilter = document.getElementById('request-user-filter');
            
            while (userFilter.children.length > 1) {
                userFilter.removeChild(userFilter.lastChild);
            }
            
            users.forEach(user => {
                const label = `${user.name}${user.active === false ? ' (inativo)' : ''}`;
                const option = createElement('option', '', label);
                option.value = user.id;
                userFilter.appendChild(option);
            });

            // Load products for filter
            const products = await api.getProducts();
            const productFilter = document.getElementById('request-product-filter');
            
            while (productFilter.children.length > 1) {
                productFilter.removeChild(productFilter.lastChild);
            }
            
            products.forEach(product => {
                const label = `${product.description}${product.active === false ? ' (inativo)' : ''}`;
                const option = createElement('option', '', label);
                option.value = product.id;
                productFilter.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to load filter data:', error);
        }
    }

    async loadRequests() {
        const tableBody = document.getElementById('requests-table-body');
        showTableLoading(tableBody);
        
        try {
            const { departmentId, userId, productId, period } = STATE.filters.requests;
            const requests = await api.getRequests(departmentId, userId, productId, period);
            STATE.data.requests = requests;
            
            this.renderRequestsTable(requests);
        } catch (error) {
            throw error;
        }
    }

    renderRequestsTable(requests) {
        const tableBody = document.getElementById('requests-table-body');
        clearElement(tableBody);
        
        if (requests.length === 0) {
            renderEmptyState(tableBody, 'fa-minus-circle', 'Nenhuma requisição encontrada', 'Crie requisições para controlar o consumo');
            return;
        }
        
        requests.forEach(request => {
            const department = STATE.data.departments.find(d => d.id === request.departmentId);
            const user = STATE.data.users.find(u => u.id === request.userId);
            const product = STATE.data.products.find(p => p.id === request.productId);

            const departmentLabel = (() => {
                const name = request.departmentName ?? (department ? department.name : null);
                if (!name) return 'Setor não encontrado';
                const isActive = typeof request.departmentActive === 'boolean' ? request.departmentActive : true;
                return isActive ? name : `${name} (inativo)`;
            })();

            const userLabel = (() => {
                const name = request.userName ?? (user ? user.name : null);
                if (!name) return 'Usuário não encontrado';
                const isActive = typeof request.userActive === 'boolean' ? request.userActive : true;
                return isActive ? name : `${name} (inativo)`;
            })();

            const productLabel = (() => {
                const name = request.productDescription ?? (product ? product.description : null);
                if (!name) return 'Produto não encontrado';
                const isActive = typeof request.productActive === 'boolean' ? request.productActive : true;
                return isActive ? name : `${name} (inativo)`;
            })();

            const row = createTableRow(request, [
                () => departmentLabel,
                () => userLabel,
                () => productLabel,
                data => formatNumber(data.quantity),
                data => formatDate(data.requestDate),
                data => formatDateTime(data.createdAt)
            ], [
                {
                    type: 'edit',
                    icon: 'fa-edit',
                    title: 'Editar requisição',
                    handler: (data) => this.showEditRequestModal(data)
                },
                {
                    type: 'delete',
                    icon: 'fa-trash',
                    title: 'Excluir requisição',
                    handler: (data) => this.deleteRequest(data)
                }
            ]);
            
            tableBody.appendChild(row);
        });
    }

    applyFilters() {
        const departmentId = document.getElementById('request-department-filter').value;
        const userId = document.getElementById('request-user-filter').value;
        const productId = document.getElementById('request-product-filter').value;
        const period = document.getElementById('request-period-filter').value;
        
        STATE.filters.requests = { departmentId, userId, productId, period };
        this.loadRequests();
    }

    showAddRequestModal() {
        const todayLocal = (() => {
            const d = new Date();
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        })();
        const content = `
            <form class="modal-form" id="request-form">
                <div class="form-group">
                    <label class="form-label" for="departmentId">Setor *</label>
                    <select class="form-select" name="departmentId" id="departmentId" required>
                        <option value="">Selecione um setor</option>
                        ${STATE.data.departments.map(dept => 
                            `<option value="${dept.id}">${dept.name}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="userId">Usuário *</label>
                    <select class="form-select" name="userId" id="userId" required>
                        <option value="">Selecione um usuário</option>
                        ${STATE.data.users.map(user => 
                            `<option value="${user.id}">${user.name} (${user.registration})</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="productId">Produto *</label>
                    <select class="form-select" name="productId" id="productId" required>
                        <option value="">Selecione um produto</option>
                        ${STATE.data.products.map(product => 
                            `<option value="${product.id}">${product.description} - Estoque: ${product.quantity}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="quantity">Quantidade *</label>
                        <input type="number" class="form-input" name="quantity" id="quantity" min="1" max="999999" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="requestDate">Data da Requisição *</label>
                        <input type="date" class="form-input" name="requestDate" id="requestDate" value="${todayLocal}" required>
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Criar Requisição
                    </button>
                </div>
            </form>
        `;
        
        showModal('Nova Requisição', content);
        
        document.getElementById('request-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRequestSubmit();
        });
    }

    showEditRequestModal(request) {
        const productDesc = request.productDescription || (STATE.data.products.find(p => p.id === request.productId)?.description || 'Produto');
        const content = `
            <form class="modal-form" id="request-form">
                <div class="form-group">
                    <label class="form-label" for="departmentId">Setor *</label>
                    <select class="form-select" name="departmentId" id="departmentId" required>
                        <option value="">Selecione um setor</option>
                        ${STATE.data.departments.map(dept => 
                            `<option value="${dept.id}" ${dept.id === request.departmentId ? 'selected' : ''}>${dept.name}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="userId">Usuário *</label>
                    <select class="form-select" name="userId" id="userId" required>
                        <option value="">Selecione um usuário</option>
                        ${STATE.data.users.map(user => 
                            `<option value="${user.id}" ${user.id === request.userId ? 'selected' : ''}>${user.name} (${user.registration})</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="productId">Produto *</label>
                    <select class="form-select" id="productId_display" disabled>
                        <option value="${request.productId}" selected>${productDesc}</option>
                    </select>
                    <input type="hidden" name="productId" value="${request.productId}" />
                    <small class="form-hint">Para alterar o produto, exclua a requisição e crie uma nova.</small>
                </div>
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="quantity">Quantidade *</label>
                        <input type="number" class="form-input" name="quantity" id="quantity" min="1" max="999999" value="${request.quantity}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="requestDate">Data da Requisição *</label>
                        <input type="date" class="form-input" name="requestDate" id="requestDate" value="${request.requestDate.split('T')[0]}" required>
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Atualizar Requisição
                    </button>
                </div>
            </form>
        `;
        
        showModal('Editar Requisição', content);
        
        document.getElementById('request-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRequestSubmit(request.id);
        });
    }

    async handleRequestSubmit(requestId = null) {
        const form = document.getElementById('request-form');
        const formData = new FormData(form);
        
        const data = {
            departmentId: formData.get('departmentId'),
            userId: formData.get('userId'),
            productId: formData.get('productId'),
            quantity: parseInt(formData.get('quantity')),
            requestDate: formData.get('requestDate')
        };
        
        // Validate form
        const errors = validateForm(data, {
            departmentId: { required: true },
            userId: { required: true },
            productId: { required: true },
            quantity: { required: true, type: 'number' },
            requestDate: { required: true }
        });
        
        if (Object.keys(errors).length > 0) {
            displayFormErrors(errors);
            return;
        }
        
        try {
            if (requestId) {
                await api.updateRequest(requestId, data);
                showToast('success', 'Sucesso', 'Requisição atualizada com sucesso!');
            } else {
                await api.createRequest(data);
                showToast('success', 'Sucesso', 'Requisição criada com sucesso!');
            }
            
            hideModal();
            await this.loadRequests();
            
            // Refresh products data for updated quantities
            if (STATE.currentPage === 'products') {
                await productsPage.loadProducts();
            }
        } catch (error) {
            handleError(error, 'Request Submit');
        }
    }

    deleteRequest(request) {
        showConfirmDialog(
            'Excluir Requisição',
            `Tem certeza que deseja excluir esta requisição? O estoque será devolvido automaticamente.`,
            async () => {
                try {
                    await api.deleteRequest(request.id);
                    showToast('success', 'Sucesso', 'Requisição excluída com sucesso!');
                    await this.loadRequests();
                    
                    // Refresh products data for updated quantities
                    if (STATE.currentPage === 'products') {
                        await productsPage.loadProducts();
                    }
                } catch (error) {
                    handleError(error, 'Delete Request');
                }
            }
        );
    }

    async exportRequests() {
        try {
            const { departmentId, userId, productId, period } = STATE.filters.requests;
            const blob = await api.exportRequests(departmentId, userId, productId, period);
            downloadBlob(blob, 'requisicoes.csv');
            showToast('success', 'Sucesso', 'Requisições exportadas com sucesso!');
        } catch (error) {
            handleError(error, 'Export Requests');
        }
    }
}

// Create global instance
const requestsPage = new RequestsPage();