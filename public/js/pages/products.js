// Products Page
class ProductsPage {
    constructor() {
        this.init();
    }

    init() {
        // Event listeners
        document.getElementById('add-product-btn').addEventListener('click', () => this.showAddProductModal());
        document.getElementById('export-products-btn').addEventListener('click', () => this.exportProducts());
        document.getElementById('product-type-filter').addEventListener('change', () => this.applyFilters());
        document.getElementById('product-stock-filter').addEventListener('change', () => this.applyFilters());
    }

    async load() {
        try {
            await this.loadProducts();
        } catch (error) {
            handleError(error, 'Products');
        }
    }

    async loadProducts() {
        const tableBody = document.getElementById('products-table-body');
        showTableLoading(tableBody);
        
        try {
            const { type, stock } = STATE.filters.products;
            const products = await api.getProducts(type, stock);
            STATE.data.products = products;
            
            this.renderProductsTable(products);
        } catch (error) {
            throw error;
        }
    }

    renderProductsTable(products) {
        const tableBody = document.getElementById('products-table-body');
        clearElement(tableBody);
        
        if (products.length === 0) {
            renderEmptyState(tableBody, 'fa-boxes', 'Nenhum produto encontrado', 'Adicione produtos para começar a gerenciar seu estoque');
            return;
        }
        
        products.forEach(product => {
            const row = createTableRow(product, [
                'description',
                'brand',
                data => getProductTypeDisplay(data.type),
                data => getQuantityDisplay(data.quantity),
                data => formatDate(data.createdAt)
            ], [
                {
                    type: 'edit',
                    icon: 'fa-edit',
                    title: 'Editar produto',
                    handler: (data) => this.showEditProductModal(data)
                },
                {
                    type: 'delete',
                    icon: 'fa-trash',
                    title: 'Excluir produto',
                    handler: (data) => this.deleteProduct(data)
                }
            ]);
            
            tableBody.appendChild(row);
        });
    }

    applyFilters() {
        const type = document.getElementById('product-type-filter').value;
        const stock = document.getElementById('product-stock-filter').value;
        
        STATE.filters.products = { type, stock };
        this.loadProducts();
    }

    showAddProductModal() {
        const content = `
            <form class="modal-form" id="product-form">
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="description">Descrição *</label>
                        <input type="text" class="form-input" name="description" id="description" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="brand">Marca *</label>
                        <input type="text" class="form-input" name="brand" id="brand" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="type">Tipo *</label>
                    <select class="form-select" name="type" id="type" required>
                        <option value="">Selecione um tipo</option>
                        <option value="maintenance">Manutenção</option>
                        <option value="cleaning">Limpeza</option>
                        <option value="packaging">Embalagem</option>
                        <option value="office">Escritório</option>
                        <option value="ppe">EPI</option>
                        <option value="electrical">Elétrico</option>
                        <option value="plumbing">Hidráulico</option>
                        <option value="safety">Segurança</option>
                        <option value="store">Loja</option>
                        <option value="chemicals">Químicos</option>
                    </select>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Salvar Produto
                    </button>
                </div>
            </form>
        `;
        
        showModal('Novo Produto', content);
        
        document.getElementById('product-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleProductSubmit();
        });
    }

    showEditProductModal(product) {
        const content = `
            <form class="modal-form" id="product-form">
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="description">Descrição *</label>
                        <input type="text" class="form-input" name="description" id="description" value="${product.description}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="brand">Marca *</label>
                        <input type="text" class="form-input" name="brand" id="brand" value="${product.brand}" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="type">Tipo *</label>
                    <select class="form-select" name="type" id="type" required>
                        <option value="">Selecione um tipo</option>
                        <option value="maintenance" ${product.type === 'maintenance' ? 'selected' : ''}>Manutenção</option>
                        <option value="cleaning" ${product.type === 'cleaning' ? 'selected' : ''}>Limpeza</option>
                        <option value="packaging" ${product.type === 'packaging' ? 'selected' : ''}>Embalagem</option>
                        <option value="office" ${product.type === 'office' ? 'selected' : ''}>Escritório</option>
                        <option value="ppe" ${product.type === 'ppe' ? 'selected' : ''}>EPI</option>
                        <option value="electrical" ${product.type === 'electrical' ? 'selected' : ''}>Elétrico</option>
                        <option value="plumbing" ${product.type === 'plumbing' ? 'selected' : ''}>Hidráulico</option>
                        <option value="safety" ${product.type === 'safety' ? 'selected' : ''}>Segurança</option>
                        <option value="store" ${product.type === 'store' ? 'selected' : ''}>Loja</option>
                        <option value="chemicals" ${product.type === 'chemicals' ? 'selected' : ''}>Químicos</option>
                    </select>
                </div>
                <div class="info-card">
                    <p><strong>Quantidade atual:</strong> ${formatNumber(product.quantity)}</p>
                    <p style="font-size: var(--text-sm); color: var(--text-muted); margin-top: var(--space-2);">
                        A quantidade só pode ser alterada através de entradas e requisições.
                    </p>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Atualizar Produto
                    </button>
                </div>
            </form>
        `;
        
        showModal('Editar Produto', content);
        
        document.getElementById('product-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleProductSubmit(product.id);
        });
    }

    async handleProductSubmit(productId = null) {
        const form = document.getElementById('product-form');
        const formData = new FormData(form);
        
        const data = {
            description: formData.get('description'),
            brand: formData.get('brand'),
            type: formData.get('type')
        };
        
        // Validate form
        const errors = validateForm(data, {
            description: { required: true, minLength: 2, maxLength: 200 },
            brand: { required: true, minLength: 2, maxLength: 100 },
            type: { required: true }
        });
        
        if (Object.keys(errors).length > 0) {
            displayFormErrors(errors);
            return;
        }
        
        try {
            if (productId) {
                await api.updateProduct(productId, data);
                showToast('success', 'Sucesso', 'Produto atualizado com sucesso!');
            } else {
                await api.createProduct(data);
                showToast('success', 'Sucesso', 'Produto criado com sucesso!');
            }
            
            hideModal();
            await this.loadProducts();
        } catch (error) {
            handleError(error, 'Product Submit');
        }
    }

    deleteProduct(product) {
        showConfirmDialog(
            'Excluir Produto',
            `Tem certeza que deseja excluir o produto "${product.description}"? Esta ação não pode ser desfeita.`,
            async () => {
                try {
                    await api.deleteProduct(product.id);
                    showToast('success', 'Sucesso', 'Produto excluído com sucesso!');
                    await this.loadProducts();
                } catch (error) {
                    handleError(error, 'Delete Product');
                }
            }
        );
    }

    async exportProducts() {
        try {
            const { type, stock } = STATE.filters.products;
            const blob = await api.exportProducts(type, stock);
            downloadBlob(blob, 'produtos.csv');
            showToast('success', 'Sucesso', 'Produtos exportados com sucesso!');
        } catch (error) {
            handleError(error, 'Export Products');
        }
    }
}

// Create global instance
const productsPage = new ProductsPage();