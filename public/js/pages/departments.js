// Departments Page
class DepartmentsPage {
    constructor() {
        this.init();
    }

    init() {
        // Event listeners
        document.getElementById('add-department-btn').addEventListener('click', () => this.showAddDepartmentModal());
        document.getElementById('export-departments-btn').addEventListener('click', () => this.exportDepartments());
    }

    async load() {
        try {
            await this.loadDepartments();
        } catch (error) {
            handleError(error, 'Departments');
        }
    }

    async loadDepartments() {
        const tableBody = document.getElementById('departments-table-body');
        showTableLoading(tableBody);
        
        try {
            const departments = await api.getDepartments();
            STATE.data.departments = departments;
            
            this.renderDepartmentsTable(departments);
        } catch (error) {
            throw error;
        }
    }

    renderDepartmentsTable(departments) {
        const tableBody = document.getElementById('departments-table-body');
        clearElement(tableBody);
        
        if (departments.length === 0) {
            renderEmptyState(tableBody, 'fa-building', 'Nenhum setor encontrado', 'Adicione setores para organizar os usuários');
            return;
        }
        
        departments.forEach(department => {
            const row = createTableRow(department, [
                'name',
                data => data.description || '-',
                data => formatDate(data.createdAt)
            ], [
                {
                    type: 'edit',
                    icon: 'fa-edit',
                    title: 'Editar setor',
                    handler: (data) => this.showEditDepartmentModal(data)
                },
                {
                    type: 'delete',
                    icon: 'fa-trash',
                    title: 'Excluir setor',
                    handler: (data) => this.deleteDepartment(data)
                }
            ]);
            
            tableBody.appendChild(row);
        });
    }

    showAddDepartmentModal() {
        const content = `
            <form class="modal-form" id="department-form">
                <div class="form-group">
                    <label class="form-label" for="name">Nome *</label>
                    <input type="text" class="form-input" name="name" id="name" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="description">Descrição</label>
                    <textarea class="form-textarea" name="description" id="description" rows="3" placeholder="Descrição opcional do setor"></textarea>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Salvar Setor
                    </button>
                </div>
            </form>
        `;
        
        showModal('Novo Setor', content);
        
        document.getElementById('department-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleDepartmentSubmit();
        });
    }

    showEditDepartmentModal(department) {
        const content = `
            <form class="modal-form" id="department-form">
                <div class="form-group">
                    <label class="form-label" for="name">Nome *</label>
                    <input type="text" class="form-input" name="name" id="name" value="${department.name}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="description">Descrição</label>
                    <textarea class="form-textarea" name="description" id="description" rows="3" placeholder="Descrição opcional do setor">${department.description || ''}</textarea>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Atualizar Setor
                    </button>
                </div>
            </form>
        `;
        
        showModal('Editar Setor', content);
        
        document.getElementById('department-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleDepartmentSubmit(department.id);
        });
    }

    async handleDepartmentSubmit(departmentId = null) {
        const form = document.getElementById('department-form');
        const formData = new FormData(form);
        
        const data = {
            name: formData.get('name'),
            description: formData.get('description') || ''
        };
        
        // Validate form
        const errors = validateForm(data, {
            name: { required: true, minLength: 2, maxLength: 100 },
            description: { maxLength: 500 }
        });
        
        if (Object.keys(errors).length > 0) {
            displayFormErrors(errors);
            return;
        }
        
        try {
            if (departmentId) {
                await api.updateDepartment(departmentId, data);
                showToast('success', 'Sucesso', 'Setor atualizado com sucesso!');
            } else {
                await api.createDepartment(data);
                showToast('success', 'Sucesso', 'Setor criado com sucesso!');
            }
            
            hideModal();
            await this.loadDepartments();
        } catch (error) {
            handleError(error, 'Department Submit');
        }
    }

    deleteDepartment(department) {
        showConfirmDialog(
            'Excluir Setor',
            `Tem certeza que deseja excluir o setor "${department.name}"? Esta ação não pode ser desfeita.`,
            async () => {
                try {
                    await api.deleteDepartment(department.id);
                    showToast('success', 'Sucesso', 'Setor excluído com sucesso!');
                    await this.loadDepartments();
                } catch (error) {
                    handleError(error, 'Delete Department');
                }
            }
        );
    }

    async exportDepartments() {
        try {
            const blob = await api.exportDepartments();
            downloadBlob(blob, 'setores.csv');
            showToast('success', 'Sucesso', 'Setores exportados com sucesso!');
        } catch (error) {
            handleError(error, 'Export Departments');
        }
    }
}

// Create global instance
const departmentsPage = new DepartmentsPage();