// Task Manager - LocalStorage Data Persistence

class TaskManager {
    constructor() {
        this.projects = JSON.parse(localStorage.getItem('projects')) || [];
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.renderProjects();
        this.renderTasks();
        this.updateProjectSelects();
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Project form
        document.getElementById('project-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProject();
        });

        // Task form
        document.getElementById('task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        // Modal
        document.querySelector('.close-modal').addEventListener('click', () => this.closeModal());
        document.getElementById('modal').addEventListener('click', (e) => {
            if (e.target.id === 'modal') this.closeModal();
        });

        // Edit form
        document.getElementById('edit-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEdit();
        });
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        document.getElementById(tabName).classList.add('active');
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    saveToLocalStorage() {
        localStorage.setItem('projects', JSON.stringify(this.projects));
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    addProject() {
        const nameInput = document.getElementById('project-name');
        const descInput = document.getElementById('project-description');

        const project = {
            id: this.generateId(),
            name: nameInput.value.trim(),
            description: descInput.value.trim(),
            createdAt: new Date().toISOString()
        };

        this.projects.push(project);
        this.saveToLocalStorage();
        
        nameInput.value = '';
        descInput.value = '';
        
        this.renderProjects();
        this.updateProjectSelects();
    }

    deleteProject(id) {
        if (!confirm('Вы уверены, что хотите удалить этот проект? Связанные задачи останутся.')) return;
        
        this.projects = this.projects.filter(p => p.id !== id);
        this.tasks = this.tasks.map(t => {
            if (t.projectId === id) {
                return { ...t, projectId: '' };
            }
            return t;
        });
        
        this.saveToLocalStorage();
        this.renderProjects();
        this.renderTasks();
        this.updateProjectSelects();
    }

    renderProjects() {
        const container = document.getElementById('projects-list');
        
        if (this.projects.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>Нет проектов. Создайте первый проект!</p></div>';
            return;
        }

        container.innerHTML = this.projects.map(project => `
            <div class="card">
                <h3>${this.escapeHtml(project.name)}</h3>
                <p>${this.escapeHtml(project.description) || 'Без описания'}</p>
                <div class="card-meta">
                    <span class="text-secondary">${this.formatDate(project.createdAt)}</span>
                    <div class="card-actions">
                        <button class="btn-small" onclick="taskManager.editProject('${project.id}')">✏️</button>
                        <button class="btn-small btn-delete" onclick="taskManager.deleteProject('${project.id}')">🗑️</button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    addTask() {
        const titleInput = document.getElementById('task-title');
        const descInput = document.getElementById('task-description');
        const prioritySelect = document.getElementById('task-priority');
        const projectSelect = document.getElementById('task-project');

        const task = {
            id: this.generateId(),
            title: titleInput.value.trim(),
            description: descInput.value.trim(),
            priority: prioritySelect.value,
            projectId: projectSelect.value,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveToLocalStorage();
        
        titleInput.value = '';
        descInput.value = '';
        descInput.value = '';
        prioritySelect.value = 'medium';
        projectSelect.value = '';
        
        this.renderTasks();
    }

    deleteTask(id) {
        if (!confirm('Вы уверены, что хотите удалить эту задачу?')) return;
        
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveToLocalStorage();
        this.renderTasks();
    }

    toggleTaskComplete(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveToLocalStorage();
            this.renderTasks();
        }
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            document.getElementById('edit-id').value = task.id;
            document.getElementById('edit-type').value = 'task';
            document.getElementById('edit-title').value = task.title;
            document.getElementById('edit-description').value = task.description;
            document.getElementById('edit-priority').style.display = 'block';
            document.getElementById('edit-priority').value = task.priority;
            document.getElementById('edit-project').style.display = 'block';
            document.getElementById('edit-project').value = task.projectId;
            
            document.getElementById('modal-title').textContent = 'Редактировать задачу';
            document.getElementById('modal').classList.add('active');
        }
    }

    editProject(id) {
        const project = this.projects.find(p => p.id === id);
        if (project) {
            document.getElementById('edit-id').value = project.id;
            document.getElementById('edit-type').value = 'project';
            document.getElementById('edit-title').value = project.name;
            document.getElementById('edit-description').value = project.description;
            document.getElementById('edit-priority').style.display = 'none';
            document.getElementById('edit-project').style.display = 'none';
            
            document.getElementById('modal-title').textContent = 'Редактировать проект';
            document.getElementById('modal').classList.add('active');
        }
    }

    saveEdit() {
        const id = document.getElementById('edit-id').value;
        const type = document.getElementById('edit-type').value;
        const title = document.getElementById('edit-title').value.trim();
        const description = document.getElementById('edit-description').value.trim();

        if (type === 'task') {
            const task = this.tasks.find(t => t.id === id);
            if (task) {
                task.title = title;
                task.description = description;
                task.priority = document.getElementById('edit-priority').value;
                task.projectId = document.getElementById('edit-project').value;
            }
        } else if (type === 'project') {
            const project = this.projects.find(p => p.id === id);
            if (project) {
                project.name = title;
                project.description = description;
            }
        }

        this.saveToLocalStorage();
        this.closeModal();
        this.renderProjects();
        this.renderTasks();
    }

    closeModal() {
        document.getElementById('modal').classList.remove('active');
    }

    updateProjectSelects() {
        const selects = [
            document.getElementById('task-project'),
            document.getElementById('edit-project')
        ];

        selects.forEach(select => {
            if (!select) return;
            const currentValue = select.value;
            select.innerHTML = '<option value="">Без проекта</option>' + 
                this.projects.map(p => `<option value="${p.id}">${this.escapeHtml(p.name)}</option>`).join('');
            select.value = currentValue;
        });
    }

    renderTasks() {
        const container = document.getElementById('tasks-list');
        
        let filteredTasks = this.tasks;
        
        if (this.currentFilter === 'pending') {
            filteredTasks = this.tasks.filter(t => !t.completed);
        } else if (this.currentFilter === 'completed') {
            filteredTasks = this.tasks.filter(t => t.completed);
        }

        if (filteredTasks.length === 0) {
            const messages = {
                'all': 'Нет задач. Создайте первую задачу!',
                'pending': 'Нет активных задач',
                'completed': 'Нет завершенных задач'
            };
            container.innerHTML = `<div class="empty-state"><p>${messages[this.currentFilter]}</p></div>`;
            return;
        }

        container.innerHTML = filteredTasks.map(task => {
            const project = this.projects.find(p => p.id === task.projectId);
            const priorityClass = `priority-${task.priority}`;
            const completedClass = task.completed ? 'completed' : '';
            
            return `
                <div class="card ${priorityClass} ${completedClass}">
                    <h3>${this.escapeHtml(task.title)} ${task.completed ? '✅' : ''}</h3>
                    <p>${this.escapeHtml(task.description) || 'Без описания'}</p>
                    ${project ? `<p style="color: var(--neon-blue);">📁 ${this.escapeHtml(project.name)}</p>` : ''}
                    <div class="card-meta">
                        <span class="text-secondary">${this.formatDate(task.createdAt)}</span>
                        <div class="card-actions">
                            <button class="btn-small btn-complete" onclick="taskManager.toggleTaskComplete('${task.id}')">
                                ${task.completed ? '↩️' : '✓'}
                            </button>
                            <button class="btn-small" onclick="taskManager.editTask('${task.id}')">✏️</button>
                            <button class="btn-small btn-delete" onclick="taskManager.deleteTask('${task.id}')">🗑️</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(isoString) {
        const date = new Date(isoString);
        return date.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }
}

// Initialize the app
const taskManager = new TaskManager();
