// Users Page
class UsersPage {
    constructor() {
        this.init();
    }

    init() {
        // Event listeners
        document.getElementById('add-user-btn').addEventListener('click', () => this.showAddUserModal());
        document.getElementById('export-users-btn').addEventListener('click', () => this.exportUsers());
        document.getElementById('user-department-filter').addEventListener('change', () => this.applyFilters());
    }

    async load() {
        try {
            await this.loadDepartmentsForFilter();
            await this.loadUsers();
        } catch (error) {
            handleError(error, 'Users');
        }
    }

    async loadDepartmentsForFilter() {
        try {
            const departments = await api.getDepartments();
            STATE.data.departments = departments;
            
            const filter = document.getElementById('user-department-filter');
            
            // Clear existing options except first
            while (filter.children.length > 1) {
                filter.removeChild(filter.lastChild);
            }
            
            departments.forEach(dept => {
                const label = `${dept.name}${dept.active === false ? ' (inativo)' : ''}`;
                const option = createElement('option', '', label);
                option.value = dept.id;
                filter.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to load departments for filter:', error);
        }
    }

    async loadUsers() {
        const tableBody = document.getElementById('users-table-body');
        showTableLoading(tableBody);
        
        try {
            const { departmentId } = STATE.filters.users;
            const users = await api.getUsers(departmentId);
            STATE.data.users = users;
            
            this.renderUsersTable(users);
        } catch (error) {
            throw error;
        }
    }

    renderUsersTable(users) {
        const tableBody = document.getElementById('users-table-body');
        clearElement(tableBody);
        
        if (users.length === 0) {
            renderEmptyState(tableBody, 'fa-users', 'Nenhum usuário encontrado', 'Adicione usuários para gerenciar o acesso');
            return;
        }
        
        users.forEach(user => {
            const department = STATE.data.departments.find(d => d.id === user.departmentId);

            const departmentLabel = (() => {
                const name = user.departmentName ?? (department ? department.name : null);
                if (!name) return 'Setor não encontrado';
                const isActive = typeof user.departmentActive === 'boolean'
                    ? user.departmentActive
                    : (department && typeof department.active === 'boolean' ? department.active : true);
                return isActive ? name : `${name} (inativo)`;
            })();

            const row = createTableRow(user, [
                'name',
                'registration',
                'position',
                () => departmentLabel,
                data => formatDate(data.createdAt)
            ], [
                {
                    type: 'edit',
                    icon: 'fa-edit',
                    title: 'Editar usuário',
                    handler: (data) => this.showEditUserModal(data)
                },
                {
                    type: 'delete',
                    icon: 'fa-trash',
                    title: 'Excluir usuário',
                    handler: (data) => this.deleteUser(data)
                }
            ]);
            
            tableBody.appendChild(row);
        });
    }

    applyFilters() {
        const departmentId = document.getElementById('user-department-filter').value;
        STATE.filters.users = { departmentId };
        this.loadUsers();
    }

    showAddUserModal() {
        const content = `
            <form class="modal-form" id="user-form">
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="name">Nome *</label>
                        <input type="text" class="form-input" name="name" id="name" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="registration">Matrícula *</label>
                        <input type="text" class="form-input" name="registration" id="registration" required>
                    </div>
                </div>
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="position">Cargo *</label>
                        <input type="text" class="form-input" name="position" id="position" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="departmentId">Setor *</label>
                        <select class="form-select" name="departmentId" id="departmentId" required>
                            <option value="">Selecione um setor</option>
                            ${STATE.data.departments.map(dept => 
                                `<option value="${dept.id}">${dept.name}</option>`
                            ).join('')}
                        </select>
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Salvar Usuário
                    </button>
                </div>
            </form>
        `;
        
        showModal('Novo Usuário', content);
        
        document.getElementById('user-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleUserSubmit();
        });
    }

    showEditUserModal(user) {
        const content = `
            <form class="modal-form" id="user-form">
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="name">Nome *</label>
                        <input type="text" class="form-input" name="name" id="name" value="${user.name}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="registration">Matrícula *</label>
                        <input type="text" class="form-input" name="registration" id="registration" value="${user.registration}" required>
                    </div>
                </div>
                <div class="form-grid two-columns">
                    <div class="form-group">
                        <label class="form-label" for="position">Cargo *</label>
                        <input type="text" class="form-input" name="position" id="position" value="${user.position}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="departmentId">Setor *</label>
                        <select class="form-select" name="departmentId" id="departmentId" required>
                            <option value="">Selecione um setor</option>
                            ${STATE.data.departments.map(dept => 
                                `<option value="${dept.id}" ${dept.id === user.departmentId ? 'selected' : ''}>${dept.name}</option>`
                            ).join('')}
                        </select>
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="hideModal()">
                        <i class="fas fa-times"></i>
                        Cancelar
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Atualizar Usuário
                    </button>
                </div>
            </form>
        `;
        
        showModal('Editar Usuário', content);
        
        document.getElementById('user-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleUserSubmit(user.id);
        });
    }

    async handleUserSubmit(userId = null) {
        const form = document.getElementById('user-form');
        const formData = new FormData(form);
        
        const data = {
            name: formData.get('name'),
            registration: formData.get('registration'),
            position: formData.get('position'),
            departmentId: formData.get('departmentId')
        };
        
        // Validate form
        const errors = validateForm(data, {
            name: { required: true, minLength: 2, maxLength: 100 },
            registration: { required: true, minLength: 3, maxLength: 20 },
            position: { required: true, minLength: 2, maxLength: 100 },
            departmentId: { required: true }
        });
        
        if (Object.keys(errors).length > 0) {
            displayFormErrors(errors);
            return;
        }
        
        try {
            if (userId) {
                await api.updateUser(userId, data);
                showToast('success', 'Sucesso', 'Usuário atualizado com sucesso!');
            } else {
                await api.createUser(data);
                showToast('success', 'Sucesso', 'Usuário criado com sucesso!');
            }
            
            hideModal();
            await this.loadUsers();
        } catch (error) {
            handleError(error, 'User Submit');
        }
    }

    deleteUser(user) {
        showConfirmDialog(
            'Excluir Usuário',
            `Tem certeza que deseja excluir o usuário "${user.name}"? Esta ação não pode ser desfeita.`,
            async () => {
                try {
                    await api.deleteUser(user.id);
                    showToast('success', 'Sucesso', 'Usuário excluído com sucesso!');
                    await this.loadUsers();
                } catch (error) {
                    handleError(error, 'Delete User');
                }
            }
        );
    }

    async exportUsers() {
        try {
            const { departmentId } = STATE.filters.users;
            const blob = await api.exportUsers(departmentId);
            downloadBlob(blob, 'usuarios.csv');
            showToast('success', 'Sucesso', 'Usuários exportados com sucesso!');
        } catch (error) {
            handleError(error, 'Export Users');
        }
    }
}

// Create global instance
const usersPage = new UsersPage();