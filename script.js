// Sales Training Tracker - Competency Dashboard

class SalesTrainingTracker {
    constructor() {
        // Hardcoded training data
        this.strategicGoals = [
            "Give participants basic knowledge of sales within the system.",
            "Structure the existing knowledge of managers.",
            "Work through and eliminate psychological blocks/mindsets preventing active sales performance.",
            "Identify the strong and weak points of sales managers (MOPs) for further competency improvement."
        ];

        this.trainingSessions = [
            { id: 1, title: "Sales funnel. Stages of sales." },
            { id: 2, title: "Establishing contact, identifying needs, presentation." },
            { id: 3, title: "Handling objections. Closing the deal." },
            { id: 4, title: "Role-playing games to practice sales skills (Part 1)." },
            { id: 5, title: "Role-playing games to practice sales skills (Part 2)." },
            { id: 6, title: "Final evaluation game to assess sales skills." }
        ];

        // State
        this.managers = JSON.parse(localStorage.getItem('stt_managers')) || [];
        this.completedGoals = JSON.parse(localStorage.getItem('stt_completedGoals')) || [];
        this.auditData = JSON.parse(localStorage.getItem('stt_auditData')) || {};
        this.currentSessionId = null;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderGoals();
        this.renderManagers();
        this.renderTimeline();
        this.updateAnalytics();
    }

    setupEventListeners() {
        document.getElementById('addManagerBtn').addEventListener('click', () => this.addManager());
        
        document.getElementById('managerInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addManager();
        });

        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('sessionModal').addEventListener('click', (e) => {
            if (e.target.id === 'sessionModal') this.closeModal();
        });

        document.getElementById('saveAuditBtn').addEventListener('click', () => this.saveAuditData());

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.getElementById('sessionModal').classList.contains('active')) {
                this.closeModal();
            }
        });
    }

    saveToLocalStorage() {
        localStorage.setItem('stt_managers', JSON.stringify(this.managers));
        localStorage.setItem('stt_completedGoals', JSON.stringify(this.completedGoals));
        localStorage.setItem('stt_auditData', JSON.stringify(this.auditData));
    }

    renderGoals() {
        const goalsList = document.getElementById('goalsList');
        
        goalsList.innerHTML = this.strategicGoals.map((goal, index) => {
            const isCompleted = this.completedGoals.includes(index);
            return `
                <li class="goal-item ${isCompleted ? 'completed' : ''}" data-index="${index}">
                    <input type="checkbox" class="goal-checkbox" ${isCompleted ? 'checked' : ''}>
                    <span class="goal-text">${this.escapeHtml(goal)}</span>
                </li>
            `;
        }).join('');

        goalsList.querySelectorAll('.goal-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.classList.contains('goal-checkbox')) return;
                const checkbox = item.querySelector('.goal-checkbox');
                checkbox.checked = !checkbox.checked;
                this.toggleGoal(parseInt(item.dataset.index));
            });
        });

        goalsList.querySelectorAll('.goal-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                e.stopPropagation();
                const index = parseInt(e.target.closest('.goal-item').dataset.index);
                this.toggleGoal(index);
            });
        });
    }

    toggleGoal(index) {
        if (this.completedGoals.includes(index)) {
            this.completedGoals = this.completedGoals.filter(i => i !== index);
        } else {
            this.completedGoals.push(index);
        }
        this.saveToLocalStorage();
        this.renderGoals();
    }

    addManager() {
        const input = document.getElementById('managerInput');
        const name = input.value.trim();
        
        if (!name) {
            this.showToast('Please enter a manager name', 'error');
            return;
        }

        if (this.managers.some(m => m.name.toLowerCase() === name.toLowerCase())) {
            this.showToast('Manager already exists', 'error');
            return;
        }

        const manager = {
            id: this.generateId(),
            name: name,
            addedAt: new Date().toISOString()
        };

        this.managers.push(manager);
        this.saveToLocalStorage();
        
        input.value = '';
        this.renderManagers();
        this.renderTimeline();
        this.showToast(`Manager "${name}" added successfully`, 'success');
    }

    removeManager(id) {
        const manager = this.managers.find(m => m.id === id);
        if (!manager) return;

        if (!confirm(`Remove manager "${manager.name}"? This will not delete their audit data.`)) return;

        this.managers = this.managers.filter(m => m.id !== id);
        this.saveToLocalStorage();
        this.renderManagers();
        this.renderTimeline();
        this.showToast(`Manager "${manager.name}" removed`, 'info');
    }

    renderManagers() {
        const managersList = document.getElementById('managersList');
        
        if (this.managers.length === 0) {
            managersList.innerHTML = '<li class="empty-state"><p>No managers added yet.</p></li>';
            return;
        }

        managersList.innerHTML = this.managers.map(manager => `
            <li class="manager-item" data-id="${manager.id}">
                <span class="manager-name">${this.escapeHtml(manager.name)}</span>
                <button class="remove-manager" title="Remove manager">&times;</button>
            </li>
        `).join('');

        managersList.querySelectorAll('.remove-manager').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = e.target.closest('.manager-item').dataset.id;
                this.removeManager(itemId);
            });
        });
    }

    renderTimeline() {
        const timelineGrid = document.getElementById('timelineGrid');
        
        timelineGrid.innerHTML = this.trainingSessions.map(session => {
            const isAudited = this.isSessionAudited(session.id);
            const managerCount = this.managers.length;
            
            return `
                <div class="session-card ${isAudited ? 'audited' : ''}" data-session-id="${session.id}">
                    <div class="session-number">SESSION ${session.id}</div>
                    <h3 class="session-title">${this.escapeHtml(session.title)}</h3>
                    <div class="session-status">
                        <span class="status-dot"></span>
                        <span>${isAudited ? 'Audited' : 'Pending'} • ${managerCount} Manager${managerCount !== 1 ? 's' : ''}</span>
                    </div>
                </div>
            `;
        }).join('');

        timelineGrid.querySelectorAll('.session-card').forEach(card => {
            card.addEventListener('click', () => {
                const sessionId = parseInt(card.dataset.sessionId);
                this.openSessionModal(sessionId);
            });
        });
    }

    isSessionAudited(sessionId) {
        if (this.managers.length === 0) return false;
        return this.managers.every(manager => {
            const key = `session_${sessionId}_manager_${manager.id}`;
            return this.auditData[key] !== undefined;
        });
    }

    openSessionModal(sessionId) {
        this.currentSessionId = sessionId;
        const session = this.trainingSessions.find(s => s.id === sessionId);
        
        document.getElementById('modalTitle').textContent = `Session ${sessionId}: ${session.title}`;
        
        const container = document.getElementById('assessmentContainer');
        
        if (this.managers.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No managers added yet. Add managers to begin assessment.</p>
                </div>
            `;
        } else {
            container.innerHTML = this.managers.map(manager => {
                const key = `session_${sessionId}_manager_${manager.id}`;
                const data = this.auditData[key] || { strongPoints: '', weakPoints: '', verified: false };
                
                return `
                    <div class="assessment-row" data-manager-id="${manager.id}">
                        <div class="assessment-header">
                            <span class="assessment-manager">${this.escapeHtml(manager.name)}</span>
                            <label class="verified-toggle">
                                <input type="checkbox" class="verified-checkbox" ${data.verified ? 'checked' : ''}>
                                <span class="verified-label">Skill Practiced & Verified</span>
                            </label>
                        </div>
                        <div class="assessment-fields">
                            <div class="field-group">
                                <label>Strong Points / Competencies</label>
                                <textarea 
                                    class="strong-points" 
                                    placeholder="Enter strong points demonstrated..."
                                    data-field="strongPoints"
                                >${this.escapeHtml(data.strongPoints)}</textarea>
                            </div>
                            <div class="field-group">
                                <label>Weak Points / Growth Zones</label>
                                <textarea 
                                    class="weak-points" 
                                    placeholder="Enter areas for improvement..."
                                    data-field="weakPoints"
                                >${this.escapeHtml(data.weakPoints)}</textarea>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        document.getElementById('sessionModal').classList.add('active');
    }

    closeModal() {
        document.getElementById('sessionModal').classList.remove('active');
        this.currentSessionId = null;
    }

    saveAuditData() {
        if (!this.currentSessionId) return;

        const rows = document.querySelectorAll('.assessment-row');
        let savedCount = 0;

        rows.forEach(row => {
            const managerId = row.dataset.managerId;
            const key = `session_${this.currentSessionId}_manager_${managerId}`;
            
            const strongPoints = row.querySelector('[data-field="strongPoints"]').value.trim();
            const weakPoints = row.querySelector('[data-field="weakPoints"]').value.trim();
            const verified = row.querySelector('.verified-checkbox').checked;

            this.auditData[key] = {
                strongPoints,
                weakPoints,
                verified,
                updatedAt: new Date().toISOString()
            };
            savedCount++;
        });

        this.saveToLocalStorage();
        this.renderTimeline();
        this.updateAnalytics();
        this.closeModal();
        this.showToast(`${savedCount} assessment${savedCount !== 1 ? 's' : ''} saved successfully`, 'success');
    }

    updateAnalytics() {
        const auditedSessions = this.trainingSessions.filter(s => this.isSessionAudited(s.id)).length;
        const totalSessions = this.trainingSessions.length;
        const percentage = Math.round((auditedSessions / totalSessions) * 100);

        document.getElementById('readinessBar').style.width = `${percentage}%`;
        document.getElementById('sessionsAudited').textContent = `${auditedSessions}/${totalSessions} Sessions Audited`;
        document.getElementById('readinessPercent').textContent = `${percentage}%`;
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'info') {
        const existingToast = document.querySelector('.toast-notification');
        if (existingToast) existingToast.remove();

        const toast = document.createElement('div');
        toast.className = `toast-notification ${type}`;
        toast.innerHTML = `<span>${this.escapeHtml(message)}</span>`;
        
        toast.style.cssText = `
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            padding: 1rem 1.5rem;
            background: ${type === 'success' ? 'var(--neon-green)' : type === 'error' ? 'var(--neon-red)' : 'var(--neon-cyan)'};
            color: var(--bg-primary);
            font-family: 'Orbitron', sans-serif;
            font-size: 0.85rem;
            font-weight: bold;
            border-radius: 4px;
            box-shadow: 0 5px 20px rgba(0, 0, 0, 0.5);
            z-index: 2000;
            animation: toastSlideIn 0.3s ease;
        `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'toastSlideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes toastSlideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes toastSlideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

const tracker = new SalesTrainingTracker();
