// UI Components

// Toast notifications
function showToast(type, title, message) {
    const container = document.getElementById('toast-container');
    
    const toast = createElement('div', `toast ${type}`);
    toast.innerHTML = `
        <div class="toast-icon">
            <i class="fas ${getToastIcon(type)}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
    `;
    
    container.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (container.contains(toast)) {
                container.removeChild(toast);
            }
        }, 300);
    }, CONFIG.TOAST_DURATION);
}

function getToastIcon(type) {
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    return icons[type] || icons.info;
}

// Modal management
function showModal(title, content) {
    const overlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalContent = document.getElementById('modal-content');
    
    modalTitle.textContent = title;
    modalContent.innerHTML = content;
    
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.add('show'), 10);
    
    // Focus management
    const firstInput = modalContent.querySelector('input, select, textarea, button');
    if (firstInput) {
        setTimeout(() => firstInput.focus(), 100);
    }
}

function hideModal() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('show');
    setTimeout(() => overlay.classList.add('hidden'), 300);
}

// Confirmation dialog
function showConfirmDialog(title, message, onConfirm) {
    const content = `
        <div class="modal-form">
            <p style="margin-bottom: var(--space-6); color: var(--text-secondary);">${message}</p>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="hideModal()">
                    <i class="fas fa-times"></i>
                    Cancelar
                </button>
                <button type="button" class="btn btn-danger" id="confirm-action">
                    <i class="fas fa-check"></i>
                    Confirmar
                </button>
            </div>
        </div>
    `;
    
    showModal(title, content);
    
    document.getElementById('confirm-action').onclick = () => {
        hideModal();
        onConfirm();
    };
}

// Form validation
function validateForm(formData, rules) {
    const errors = {};
    
    for (const field in rules) {
        const value = formData[field];
        const fieldRules = rules[field];
        
        if (fieldRules.required && !validateRequired(value)) {
            errors[field] = 'Este campo é obrigatório';
            continue;
        }
        
        if (value && fieldRules.minLength && !validateMinLength(value, fieldRules.minLength)) {
            errors[field] = `Deve ter pelo menos ${fieldRules.minLength} caracteres`;
            continue;
        }
        
        if (value && fieldRules.maxLength && !validateMaxLength(value, fieldRules.maxLength)) {
            errors[field] = `Deve ter no máximo ${fieldRules.maxLength} caracteres`;
            continue;
        }
        
        if (fieldRules.type === 'number' && value && !validatePositiveNumber(value)) {
            errors[field] = 'Deve ser um número positivo';
            continue;
        }
        
        if (fieldRules.type === 'email' && value && !validateEmail(value)) {
            errors[field] = 'Email inválido';
            continue;
        }
    }
    
    return errors;
}

function displayFormErrors(errors) {
    // Clear previous errors
    document.querySelectorAll('.form-error').forEach(el => el.remove());
    
    // Display new errors
    for (const field in errors) {
        const input = document.querySelector(`[name="${field}"]`);
        if (input) {
            const errorElement = createElement('div', 'form-error', errors[field]);
            input.parentNode.appendChild(errorElement);
            input.focus();
        }
    }
}

// Table utilities
function createTableRow(data, columns, actions = []) {
    const row = createElement('tr');
    
    // Add data columns
    columns.forEach(column => {
        const cell = createElement('td');
        
        if (typeof column === 'string') {
            cell.textContent = data[column] || '-';
        } else if (typeof column === 'function') {
            cell.innerHTML = column(data);
        } else if (column.render) {
            cell.innerHTML = column.render(data);
        } else {
            cell.textContent = data[column.key] || '-';
        }
        
        row.appendChild(cell);
    });
    
    // Add actions column
    if (actions.length > 0) {
        const actionsCell = createElement('td');
        const actionsContainer = createElement('div', 'action-buttons');
        
        actions.forEach(action => {
            const button = createElement('button', `action-btn ${action.type}`);
            button.innerHTML = `<i class="fas ${action.icon}"></i>`;
            button.title = action.title;
            button.onclick = () => action.handler(data);
            actionsContainer.appendChild(button);
        });
        
        actionsCell.appendChild(actionsContainer);
        row.appendChild(actionsCell);
    }
    
    return row;
}

function renderEmptyState(container, icon, title, message) {
    container.innerHTML = `
        <tr>
            <td colspan="100%" class="text-center">
                <div class="empty-state">
                    <i class="fas ${icon}"></i>
                    <h3>${title}</h3>
                    <p>${message}</p>
                </div>
            </td>
        </tr>
    `;
}

// Loading states for tables
function showTableLoading(tableBody) {
    tableBody.innerHTML = `
        <tr>
            <td colspan="100%" class="text-center">
                <div class="loading-spinner">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Carregando dados...</p>
                </div>
            </td>
        </tr>
    `;
}

// Quantity display helper
function getQuantityDisplay(quantity) {
    const num = Number(quantity);
    let className = 'adequate';
    let icon = 'fa-check-circle';
    
    if (num === 0) {
        className = 'zero';
        icon = 'fa-times-circle';
    } else if (num < 10) {
        className = 'low';
        icon = 'fa-exclamation-triangle';
    }
    
    return `
        <span class="quantity-display ${className}">
            <i class="fas ${icon}"></i>
            ${formatNumber(num)}
        </span>
    `;
}

// Product type display
function getProductTypeDisplay(type) {
    const label = CONFIG.PRODUCT_TYPES[type] || type;
    return `<span class="product-type ${type}">${label}</span>`;
}

// Status badge helper
function getStatusBadge(status) {
    const badges = {
        adequate: { class: 'success', text: 'Adequado' },
        alert: { class: 'warning', text: 'Atenção' },
        critical: { class: 'error', text: 'Crítico' }
    };
    
    const badge = badges[status] || badges.adequate;
    return `<span class="badge ${badge.class}">${badge.text}</span>`;
}

// Form helpers
function createFormField(type, name, label, value = '', options = {}) {
    const group = createElement('div', 'form-group');
    
    const labelElement = createElement('label', 'form-label', label);
    labelElement.setAttribute('for', name);
    group.appendChild(labelElement);
    
    let input;
    
    if (type === 'select') {
        input = createElement('select', 'form-select');
        input.name = name;
        input.id = name;
        
        if (options.placeholder) {
            const placeholderOption = createElement('option', '', options.placeholder);
            placeholderOption.value = '';
            input.appendChild(placeholderOption);
        }
        
        if (options.options) {
            options.options.forEach(option => {
                const optionElement = createElement('option', '', option.label);
                optionElement.value = option.value;
                if (option.value === value) {
                    optionElement.selected = true;
                }
                input.appendChild(optionElement);
            });
        }
    } else if (type === 'textarea') {
        input = createElement('textarea', 'form-textarea');
        input.name = name;
        input.id = name;
        input.value = value;
        if (options.placeholder) input.placeholder = options.placeholder;
        if (options.rows) input.rows = options.rows;
    } else {
        input = createElement('input', 'form-input');
        input.type = type;
        input.name = name;
        input.id = name;
        input.value = value;
        if (options.placeholder) input.placeholder = options.placeholder;
        if (options.min !== undefined) input.min = options.min;
        if (options.max !== undefined) input.max = options.max;
        if (options.step !== undefined) input.step = options.step;
    }
    
    if (options.required) {
        input.required = true;
    }
    
    group.appendChild(input);
    return group;
}

// Search and filter helpers
function filterData(data, filters) {
    return data.filter(item => {
        for (const key in filters) {
            const filterValue = filters[key];
            if (filterValue && item[key] !== filterValue) {
                return false;
            }
        }
        return true;
    });
}

function searchData(data, searchTerm, searchFields) {
    if (!searchTerm) return data;
    
    const term = searchTerm.toLowerCase();
    return data.filter(item => {
        return searchFields.some(field => {
            const value = item[field];
            return value && value.toString().toLowerCase().includes(term);
        });
    });
}

// Animation helpers
function fadeIn(element, duration = 300) {
    element.style.opacity = '0';
    element.style.display = 'block';
    
    let start = null;
    function animate(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        const opacity = Math.min(progress / duration, 1);
        
        element.style.opacity = opacity;
        
        if (progress < duration) {
            requestAnimationFrame(animate);
        }
    }
    
    requestAnimationFrame(animate);
}

function fadeOut(element, duration = 300) {
    let start = null;
    const initialOpacity = parseFloat(getComputedStyle(element).opacity);
    
    function animate(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        const opacity = Math.max(initialOpacity - (progress / duration), 0);
        
        element.style.opacity = opacity;
        
        if (progress < duration) {
            requestAnimationFrame(animate);
        } else {
            element.style.display = 'none';
        }
    }
    
    requestAnimationFrame(animate);
}