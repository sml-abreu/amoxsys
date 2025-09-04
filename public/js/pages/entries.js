// Entries Page
class EntriesPage {
    constructor() {
        this.init();
    }

    init() {
        // Event listeners
        document.getElementById('add-entry-btn').addEventListener('click', () => this.showAddEntryModal());
        document.getElementById('export-entries-btn').addEventListener('click', () => this.exportEntries());
        document.getElementById('entry-product-filter').addEventListener('change', () => this.applyFilters());
        document.getElementById('entry-period-filter').addEventListener('change', () => this.applyFilters());
    }

    async load() {
        try {
            await this.loadProductsForFilter();
            await this.loadEntries();
        } catch (error) {
            handleError(error, 'Entries');
        }
    }

    async loadProductsForFilter() {
        try {
            const products = await api.getProducts();
            const filter = document.getElementById('entry-product-filter');
            
            // Clear existing options except first
            while (filter.children.length > 1) {
                filter.removeChild(filter.lastChild);
            }
            
            products.forEach(product => {
                const option = createElement('option', '', product.description);
                option.value = product.id;
                filter.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to load products for filter:', error);
        }
    }

    async loadEntries() {
        const tableBody = document.getElementById('entries-table-body');
        showTableLoading(tableBody);
        
        try {
            const { productId, period } = STATE.filters.entries;
            const entries = await api.getEntries(productId, period);
            STATE.data.entries = entries;
            
            this.renderEntriesTable(entries);
        } catch (error) {
            throw error;
        }
    }

    renderEntriesTable(entries) {
        const tableBody = document.getElementById('entries-table-body');
        clearElement(tableBody);
        
        if (entries.length === 0) {
            renderEmptyState(tableBody, 'fa-plus-circle', 'Nenhuma entrada encontrada', 'Registre entradas para controlar o estoque');
            return;
        }
        
        entries.forEach(entry => {
            const product = STATE.data.products.find(p => p.id === entry.productId);
            
            const productLabel = (() => {
                const name = entry.productDescription ?? (product ? product.description : null);
                if (!name) return 'Produto não encontrado';
                const isActive = typeof entry.productActive === 'boolean'
                    ? entry.productActive
                    : (product && typeof product.active === 'boolean' ? product.active : true);
                return isActive ? name : `${name} (inativo)`;
            })();

            const row = createTableRow(entry, [
                () => productLabel,
                data => formatNumber(data.quantity),
                data => formatDate(data.entryDate),
                'supplier',
                data => formatDateTime(data.createdAt)
            ], [
                {
                    type: 'edit',
                    icon: 'fa-edit',
                    title: 'Editar entrada',
                    handler: (data) => this.showEditEntryModal(data)
                },
                {
                    type: 'delete',
                    icon: 'fa-trash',
                    title: 'Excluir entrada',
                    handler: (data) => this.deleteEntry(data)
                }
            ]);
            
            tableBody.appendChild(row);
        });
    }

    applyFilters() {
        const productId = document.getElementById('entry-product-filter').value;
        const period = document.getElementById('entry-period-filter').value;
        
        STATE.filters.entries = { productId, period };
        this.loadEntries();
    }

    showAddEntryModal() {
        const todayLocal = (() => {
            const d = new Date();
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        })();
        const content = `
            <form class="modal-form" id="entry-form">
                <div class="form-group">
                    <label class="form-label" for="productId">Produto *</label>
                    <select class="form-select" name="productId" id="productId" required>
                        <option value="">Selecione um produto</option>
                        ${STATE.data.products.map(product => 
                            `<option value="${product.id}">${product.description} - ${product.brand}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="quantity">Quantidade *</label>
                        <input type="number" class="form-input" name="quantity" id="quantity" min="1" max="999999" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="entryDate">Data de Entrada *</label>
                        <input type="date" class="form-input" name="entryDate" id="entryDate" value="${todayLocal}" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="supplierCnpj">CNPJ do Fornecedor</label>
                    <div class="form-grid two-columns">
                        <input type="text" class="form-input" name="supplierCnpj" id="supplierCnpj" placeholder="00.000.000/0000-00">
                        <button type="button" class="btn btn-secondary" id="lookup-supplier-btn">
                            <i class="fas fa-search"></i>
                            Buscar
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="supplier">Fornecedor *</label>
                    <input type="text" class="form-input" name="supplier" id="supplier" required>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Registrar Entrada
                    </button>
                </div>
            </form>
        `;
        
        showModal('Nova Entrada', content);
        
        document.getElementById('entry-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEntrySubmit();
        });
        this.bindSupplierLookup();
    }

    showEditEntryModal(entry) {
        const product = STATE.data.products.find(p => p.id === entry.productId);
        const productDesc = product ? `${product.description} - ${product.brand}` : 'Produto';
        
        const content = `
            <form class="modal-form" id="entry-form">
                <div class="form-group">
                    <label class="form-label" for="productId">Produto *</label>
                    <select class="form-select" id="productId_display" disabled>
                        <option value="${entry.productId}" selected>${productDesc}</option>
                    </select>
                    <input type="hidden" name="productId" value="${entry.productId}" />
                    <small class="form-hint">Para alterar o produto, exclua a entrada e crie uma nova.</small>
                </div>
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="quantity">Quantidade *</label>
                        <input type="number" class="form-input" name="quantity" id="quantity" min="1" max="999999" value="${entry.quantity}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="entryDate">Data de Entrada *</label>
                        <input type="date" class="form-input" name="entryDate" id="entryDate" value="${entry.entryDate.split('T')[0]}" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="supplierCnpj">CNPJ do Fornecedor</label>
                    <div class="form-grid two-columns">
                        <input type="text" class="form-input" name="supplierCnpj" id="supplierCnpj" placeholder="00.000.000/0000-00">
                        <button type="button" class="btn btn-secondary" id="lookup-supplier-btn">
                            <i class="fas fa-search"></i>
                            Buscar
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="supplier">Fornecedor *</label>
                    <input type="text" class="form-input" name="supplier" id="supplier" value="${entry.supplier}" required>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Atualizar Entrada
                    </button>
                </div>
            </form>
        `;
        
        showModal('Editar Entrada', content);
        
        document.getElementById('entry-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEntrySubmit(entry.id);
        });
        this.bindSupplierLookup();
    }

    async handleEntrySubmit(entryId = null) {
        const form = document.getElementById('entry-form');
        const formData = new FormData(form);
        
        const data = {
            productId: formData.get('productId'),
            quantity: parseInt(formData.get('quantity')),
            entryDate: formData.get('entryDate'),
            supplier: formData.get('supplier')
        };
        
        // Validate form
        const errors = validateForm(data, {
            productId: { required: true },
            quantity: { required: true, type: 'number' },
            entryDate: { required: true },
            supplier: { required: true, minLength: 2, maxLength: 100 }
        });
        
        if (Object.keys(errors).length > 0) {
            displayFormErrors(errors);
            return;
        }
        
        try {
            if (entryId) {
                await api.updateEntry(entryId, data);
                showToast('success', 'Sucesso', 'Entrada atualizada com sucesso!');
            } else {
                await api.createEntry(data);
                showToast('success', 'Sucesso', 'Entrada registrada com sucesso!');
            }
            
            hideModal();
            await this.loadEntries();
            
            // Refresh products data for updated quantities
            if (STATE.currentPage === 'products') {
                await productsPage.loadProducts();
            }
        } catch (error) {
            handleError(error, 'Entry Submit');
        }
    }

    deleteEntry(entry) {
        showConfirmDialog(
            'Excluir Entrada',
            `Tem certeza que deseja excluir esta entrada? O estoque será ajustado automaticamente.`,
            async () => {
                try {
                    await api.deleteEntry(entry.id);
                    showToast('success', 'Sucesso', 'Entrada excluída com sucesso!');
                    await this.loadEntries();
                    
                    // Refresh products data for updated quantities
                    if (STATE.currentPage === 'products') {
                        await productsPage.loadProducts();
                    }
                } catch (error) {
                    handleError(error, 'Delete Entry');
                }
            }
        );
    }

    async exportEntries() {
        try {
            const { productId, period } = STATE.filters.entries;
            const blob = await api.exportEntries(productId, period);
            downloadBlob(blob, 'entradas.csv');
            showToast('success', 'Sucesso', 'Entradas exportadas com sucesso!');
        } catch (error) {
            handleError(error, 'Export Entries');
        }
    }

    bindSupplierLookup() {
        const btn = document.getElementById('lookup-supplier-btn');
        const cnpjInput = document.getElementById('supplierCnpj');
        const supplierInput = document.getElementById('supplier');
        if (!btn || !cnpjInput || !supplierInput) return;

        const doLookup = async () => {
            const raw = cnpjInput.value || '';
            if (!raw.trim()) {
                showToast('warning', 'CNPJ', 'Informe um CNPJ para buscar.');
                return;
            }
            const original = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Buscando...';
            try {
                const data = await api.getSupplierByCnpj(raw);
                if (data && data.name) {
                    supplierInput.value = data.name;
                    showToast('success', 'Fornecedor', `Nome encontrado ${data.cached ? '(cache)' : 'sucesso'}`);
                } else {
                    showToast('warning', 'Fornecedor', 'Nenhum nome retornado para este CNPJ.');
                }
            } catch (error) {
                handleError(error, 'Buscar CNPJ');
            } finally {
                btn.innerHTML = original;
                btn.disabled = false;
            }
        };

        btn.addEventListener('click', doLookup);
        cnpjInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                doLookup();
            }
        });
    }
}

// Create global instance
const entriesPage = new EntriesPage();