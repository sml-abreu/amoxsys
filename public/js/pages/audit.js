// Audit Page
class AuditPage {
    constructor() {
        this.init();
    }

    init() {
        // Event listeners
        document.getElementById('audit-limit-filter').addEventListener('change', () => this.applyFilters());
    }

    async load() {
        try {
            await this.loadAuditLogs();
        } catch (error) {
            handleError(error, 'Audit');
        }
    }

    async loadAuditLogs() {
        const tableBody = document.getElementById('audit-table-body');
        showTableLoading(tableBody);
        
        try {
            const { limit } = STATE.filters.audit;
            const logs = await api.getAuditLogs(limit);
            STATE.data.auditLogs = logs;
            
            this.renderAuditTable(logs);
        } catch (error) {
            throw error;
        }
    }

    renderAuditTable(logs) {
        const tableBody = document.getElementById('audit-table-body');
        clearElement(tableBody);
        
        if (logs.length === 0) {
            renderEmptyState(tableBody, 'fa-history', 'Nenhum log de auditoria', 'Os logs aparecerão conforme as ações forem realizadas');
            return;
        }
        
        logs.forEach(log => {
            const row = createTableRow(log, [
                data => formatDateTime(data.timestamp),
                data => this.getActionBadge(data.action),
                'entity',
                data => this.getActionDescription(data.action)
            ]);
            
            // Add click handler to show details
            row.style.cursor = 'pointer';
            row.addEventListener('click', () => this.showLogDetails(log));
            
            tableBody.appendChild(row);
        });
    }

    getActionBadge(action) {
        const badges = {
            CREATE: 'success',
            UPDATE: 'warning',
            DELETE: 'error',
            REACTIVATE: 'info'
        };
        
        const type = action.split('_')[0];
        const badgeClass = badges[type] || 'secondary';
        
        return `<span class="badge ${badgeClass}">${action}</span>`;
    }

    getActionDescription(action) {
        const descriptions = {
            CREATE_PRODUCT: 'Produto criado',
            UPDATE_PRODUCT: 'Produto atualizado',
            UPDATE_PRODUCT_QUANTITY: 'Estoque atualizado',
            DELETE_PRODUCT: 'Produto excluído',
            CREATE_ENTRY: 'Entrada registrada',
            UPDATE_ENTRY: 'Entrada atualizada',
            DELETE_ENTRY: 'Entrada excluída',
            CREATE_REQUEST: 'Requisição criada',
            UPDATE_REQUEST: 'Requisição atualizada',
            DELETE_REQUEST: 'Requisição excluída',
            CREATE_DEPARTMENT: 'Setor criado',
            UPDATE_DEPARTMENT: 'Setor atualizado',
            DELETE_DEPARTMENT: 'Setor excluído',
            REACTIVATE_DEPARTMENT: 'Setor reativado',
            CREATE_USER: 'Usuário criado',
            UPDATE_USER: 'Usuário atualizado',
            DELETE_USER: 'Usuário excluído',
            REACTIVATE_USER: 'Usuário reativado'
        };
        
        return descriptions[action] || action;
    }

    showLogDetails(log) {
        let details = '';
        
        try {
            const parsedDetails = JSON.parse(log.details);
            details = this.formatLogDetails(parsedDetails);
        } catch (error) {
            details = log.details;
        }
        
        const content = `
            <div class="modal-form">
                <div class="info-card">
                    <h4 style="margin-bottom: var(--space-3);">Detalhes da Ação</h4>
                    <div style="display: grid; gap: var(--space-2); font-size: var(--text-sm);">
                        <div><strong>ID:</strong> ${log.id}</div>
                        <div><strong>Data/Hora:</strong> ${formatDateTime(log.timestamp)}</div>
                        <div><strong>Ação:</strong> ${this.getActionDescription(log.action)}</div>
                        <div><strong>Entidade:</strong> ${log.entity}</div>
                        <div><strong>ID da Entidade:</strong> ${log.entityId}</div>
                    </div>
                </div>
                <div class="info-card">
                    <h4 style="margin-bottom: var(--space-3);">Dados da Operação</h4>
                    <pre style="background: var(--bg-secondary); padding: var(--space-3); border-radius: var(--radius-md); font-size: var(--text-xs); overflow-x: auto;">${details}</pre>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Fechar
                    </button>
                </div>
            </div>
        `;
        
        showModal('Detalhes do Log', content);
    }

    formatLogDetails(details) {
        return JSON.stringify(details, null, 2);
    }

    applyFilters() {
        const limit = parseInt(document.getElementById('audit-limit-filter').value);
        STATE.filters.audit = { limit };
        this.loadAuditLogs();
    }
}

// Create global instance
const auditPage = new AuditPage();