/**
 * SALES TRAINING TRACKER - ПУЛЬТ УПРАВЛЕНИЯ ОБУЧЕНИЕМ МОП
 * Pure Frontend Application with LocalStorage Persistence
 * Dark Cyberpunk Theme
 */

class SalesTrainingTracker {
    constructor() {
        // Hardcoded Strategic Goals (Localized)
        this.goals = [
            { id: 1, text: 'Дать участникам базовые знания продаж в системе.', completed: false },
            { id: 2, text: 'Структурировать существующие познания менеджеров.', completed: false },
            { id: 3, text: 'Проработать и устранить психологические блоки/установки, мешающие активно проявляться в продажах.', completed: false },
            { id: 4, text: 'Определить сильные и слабые стороны МОП для дальнейшего улучшения компетенций.', completed: false }
        ];

        // Hardcoded Training Sessions (Localized)
        this.sessions = [
            { id: 1, number: 'ЗАНЯТИЕ 1', title: 'Воронка продаж. Этапы продаж.' },
            { id: 2, number: 'ЗАНЯТИЕ 2', title: 'Установление контакта, выявление потребности, презентация.' },
            { id: 3, number: 'ЗАНЯТИЕ 3', title: 'Работа с возражениями. Завершение сделки.' },
            { id: 4, number: 'ЗАНЯТИЕ 4', title: 'Ролевые игры по отработке навыка продаж (Часть 1).' },
            { id: 5, number: 'ЗАНЯТИЕ 5', title: 'Ролевые игры по отработке навыка продаж (Часть 2).' },
            { id: 6, number: 'ЗАНЯТИЕ 6', title: 'Итоговая игра по оценке навыка продаж.' }
        ];

        // State
        this.managers = [];
        this.auditData = {};
        this.currentSessionId = null;

        // DOM Elements
        this.elements = {
            goalsList: document.getElementById('goals-list'),
            managersList: document.getElementById('managers-list'),
            managerInput: document.getElementById('manager-input'),
            addManagerBtn: document.getElementById('add-manager-btn'),
            sessionsGrid: document.getElementById('sessions-grid'),
            progressText: document.getElementById('progress-text'),
            progressBar: document.getElementById('main-progress-bar'),
            sessionsCount: document.getElementById('sessions-count'),
            exportReportBtn: document.getElementById('export-report-btn'),
            modalOverlay: document.getElementById('audit-modal'),
            modalTitle: document.getElementById('modal-title'),
            modalBody: document.getElementById('modal-body'),
            closeModalBtn: document.querySelector('.close-modal'),
            saveAuditBtn: document.getElementById('save-audit-btn'),
            toast: document.getElementById('toast')
        };

        // Initialize
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.renderGoals();
        this.renderManagers();
        this.renderSessions();
        this.updateAnalytics();
        this.bindEvents();
    }

    // ==================== LOCAL STORAGE ====================
    loadFromStorage() {
        const storedGoals = localStorage.getItem('stt_goals');
        const storedManagers = localStorage.getItem('stt_managers');
        const storedAuditData = localStorage.getItem('stt_auditData');

        if (storedGoals) {
            this.goals = JSON.parse(storedGoals);
        }
        if (storedManagers) {
            this.managers = JSON.parse(storedManagers);
        }
        if (storedAuditData) {
            this.auditData = JSON.parse(storedAuditData);
        }
    }

    saveToStorage() {
        localStorage.setItem('stt_goals', JSON.stringify(this.goals));
        localStorage.setItem('stt_managers', JSON.stringify(this.managers));
        localStorage.setItem('stt_auditData', JSON.stringify(this.auditData));
    }

    // ==================== GOALS ====================
    renderGoals() {
        this.elements.goalsList.innerHTML = this.goals.map(goal => `
            <div class="goal-item ${goal.completed ? 'completed' : ''}" data-goal-id="${goal.id}">
                <input type="checkbox" class="goal-checkbox" ${goal.completed ? 'checked' : ''}>
                <span class="goal-text">${goal.text}</span>
            </div>
        `).join('');

        // Bind goal checkbox events
        this.elements.goalsList.querySelectorAll('.goal-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const goalItem = e.target.closest('.goal-item');
                const goalId = parseInt(goalItem.dataset.goalId);
                const goal = this.goals.find(g => g.id === goalId);
                if (goal) {
                    goal.completed = e.target.checked;
                    this.saveToStorage();
                    this.renderGoals();
                }
            });
        });
    }

    // ==================== MANAGERS ====================
    renderManagers() {
        if (this.managers.length === 0) {
            this.elements.managersList.innerHTML = '<li style="color: var(--text-secondary); padding: 0.75rem; text-align: center;">Нет добавленных менеджеров</li>';
            return;
        }

        this.elements.managersList.innerHTML = this.managers.map(manager => {
            const avgScore = this.calculateManagerAverage(manager.id);
            const scoreDisplay = avgScore !== null 
                ? `<span class="manager-score">Средний балл: ${avgScore.toFixed(1)}</span>`
                : '';

            return `
                <li class="manager-item" data-manager-id="${manager.id}">
                    <div class="manager-info">
                        <span class="manager-name">${manager.name}</span>
                        ${scoreDisplay}
                    </div>
                    <button class="remove-manager-btn" data-manager-id="${manager.id}">✕</button>
                </li>
            `;
        }).join('');

        // Bind remove events
        this.elements.managersList.querySelectorAll('.remove-manager-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const managerId = parseInt(btn.dataset.managerId);
                this.removeManager(managerId);
            });
        });
    }

    addManager(name) {
        if (!name.trim()) return;

        const newManager = {
            id: Date.now(),
            name: name.trim()
        };

        this.managers.push(newManager);
        this.saveToStorage();
        this.renderManagers();
        this.updateAnalytics();
        this.showToast('Менеджер добавлен');
    }

    removeManager(managerId) {
        if (!confirm(`Удалить менеджера и все его данные аудита?`)) return;

        this.managers = this.managers.filter(m => m.id !== managerId);

        // Remove all audit data for this manager
        Object.keys(this.auditData).forEach(key => {
            if (key.includes(`_${managerId}`)) {
                delete this.auditData[key];
            }
        });

        this.saveToStorage();
        this.renderManagers();
        this.renderSessions();
        this.updateAnalytics();
        this.showToast('Менеджер удалён');
    }

    // ==================== SESSIONS ====================
    renderSessions() {
        this.elements.sessionsGrid.innerHTML = this.sessions.map(session => {
            const isAudited = this.isSessionAudited(session.id);
            return `
                <div class="session-card ${isAudited ? 'audited' : ''}" data-session-id="${session.id}">
                    <div class="session-number">${session.number}</div>
                    <div class="session-title">${session.title}</div>
                    <div class="session-status">
                        <span class="status-indicator"></span>
                        ${isAudited ? 'АУДИРОВАННО' : 'ОЖИДАЕТ АУДИТА'}
                    </div>
                </div>
            `;
        }).join('');

        // Bind session click events
        this.elements.sessionsGrid.querySelectorAll('.session-card').forEach(card => {
            card.addEventListener('click', () => {
                const sessionId = parseInt(card.dataset.sessionId);
                this.openAuditModal(sessionId);
            });
        });
    }

    isSessionAudited(sessionId) {
        return this.managers.some(manager => {
            const key = `${sessionId}_${manager.id}`;
            return this.auditData[key] && this.auditData[key].verified;
        });
    }

    // ==================== AUDIT MODAL ====================
    openAuditModal(sessionId) {
        this.currentSessionId = sessionId;
        const session = this.sessions.find(s => s.id === sessionId);
        
        this.elements.modalTitle.textContent = `${session.number}: ${session.title}`;
        
        if (this.managers.length === 0) {
            this.elements.modalBody.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <p>Сначала добавьте менеджеров в панель слева</p>
                </div>
            `;
        } else {
            this.elements.modalBody.innerHTML = this.managers.map(manager => {
                const key = `${sessionId}_${manager.id}`;
                const data = this.auditData[key] || {
                    strongPoints: '',
                    weakPoints: '',
                    rating: 5,
                    verified: false
                };

                const ratingClass = data.rating >= 7 ? '' : (data.rating <= 4 ? 'low' : 'medium');

                return `
                    <div class="assessment-row" data-manager-id="${manager.id}">
                        <div class="assessment-header">
                            <span class="assessment-manager-name">${manager.name}</span>
                            <span class="rating-display ${ratingClass}" data-rating="${data.rating}">
                                Оценка: ${data.rating}/10
                            </span>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">📊 Шкала оценки навыка (1-10)</label>
                            <div class="rating-slider-container">
                                <input type="range" class="rating-slider" 
                                    min="1" max="10" value="${data.rating}" 
                                    data-manager-id="${manager.id}">
                            </div>
                        </div>

                        <div class="form-group">
                            <label class="form-label">✓ СИЛЬНЫЕ СТОРОНЫ / КОМПЕТЕНЦИИ</label>
                            <input type="text" class="form-input strong-points" 
                                placeholder="Введите сильные стороны..." 
                                value="${data.strongPoints}" 
                                data-manager-id="${manager.id}">
                        </div>

                        <div class="form-group">
                            <label class="form-label">⚠ ЗОНЫ РОСТА / СЛАБЫЕ МЕСТА</label>
                            <input type="text" class="form-input weak-points" 
                                placeholder="Введите зоны роста..." 
                                value="${data.weakPoints}" 
                                data-manager-id="${manager.id}">
                        </div>

                        <div class="toggle-container">
                            <input type="checkbox" class="toggle-checkbox" 
                                ${data.verified ? 'checked' : ''} 
                                data-manager-id="${manager.id}">
                            <span class="toggle-label">Навык отработан и подтверждён</span>
                        </div>
                    </div>
                `;
            }).join('');

            // Bind slider events
            this.elements.modalBody.querySelectorAll('.rating-slider').forEach(slider => {
                slider.addEventListener('input', (e) => {
                    const rating = parseInt(e.target.value);
                    const display = e.target.closest('.assessment-row').querySelector('.rating-display');
                    display.textContent = `Оценка: ${rating}/10`;
                    display.dataset.rating = rating;
                    
                    display.className = 'rating-display';
                    if (rating >= 7) {
                        // green (default)
                    } else if (rating <= 4) {
                        display.classList.add('low');
                    } else {
                        display.classList.add('medium');
                    }
                });
            });
        }

        this.elements.modalOverlay.classList.add('active');
    }

    closeAuditModal() {
        this.elements.modalOverlay.classList.remove('active');
        this.currentSessionId = null;
    }

    saveAuditData() {
        if (!this.currentSessionId) return;

        const assessmentRows = this.elements.modalBody.querySelectorAll('.assessment-row');
        
        assessmentRows.forEach(row => {
            const managerId = parseInt(row.dataset.managerId);
            const key = `${this.currentSessionId}_${managerId}`;

            const strongPoints = row.querySelector('.strong-points').value.trim();
            const weakPoints = row.querySelector('.weak-points').value.trim();
            const rating = parseInt(row.querySelector('.rating-slider').value);
            const verified = row.querySelector('.toggle-checkbox').checked;

            this.auditData[key] = {
                strongPoints,
                weakPoints,
                rating,
                verified,
                timestamp: Date.now()
            };
        });

        this.saveToStorage();
        this.renderSessions();
        this.updateAnalytics();
        this.renderManagers();
        this.closeAuditModal();
        this.showToast('Данные аудита сохранены');
    }

    // ==================== ANALYTICS ====================
    calculateManagerAverage(managerId) {
        let total = 0;
        let count = 0;

        this.sessions.forEach(session => {
            const key = `${session.id}_${managerId}`;
            if (this.auditData[key] && this.auditData[key].rating) {
                total += this.auditData[key].rating;
                count++;
            }
        });

        return count > 0 ? total / count : null;
    }

    updateAnalytics() {
        // Calculate overall progress
        let auditedSessions = 0;
        this.sessions.forEach(session => {
            if (this.isSessionAudited(session.id)) {
                auditedSessions++;
            }
        });

        const percentage = Math.round((auditedSessions / this.sessions.length) * 100);

        this.elements.progressText.textContent = `${percentage}%`;
        this.elements.progressBar.style.width = `${percentage}%`;
        this.elements.sessionsCount.textContent = `${auditedSessions} / ${this.sessions.length}`;
    }

    // ==================== EXPORT REPORT ====================
    exportReport() {
        const date = new Date().toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        let report = `==================================================\n`;
        report += `ОТЧЕТ ПО РЕЗУЛЬТАТАМ ТРЕНИНГА ПРОДАЖ\n`;
        report += `Дата выгрузки: ${date}\n`;
        report += `==================================================\n\n`;

        // Strategic Goals Status
        report += `СТАТУС СТРАТЕГИЧЕСКИХ ЦЕЛЕЙ:\n`;
        this.goals.forEach(goal => {
            const status = goal.completed ? '[✓] ВЫПОЛНЕНО' : '[ ] В ПРОЦЕССЕ';
            report += `${status} - ${goal.text}\n`;
        });
        report += `--------------------------------------------------\n\n`;

        // Manager Performance
        report += `УСПЕВАЕМОСТЬ МЕНЕДЖЕРОВ (МОП):\n`;
        if (this.managers.length === 0) {
            report += `- Нет добавленных менеджеров\n`;
        } else {
            this.managers.forEach(manager => {
                const avgScore = this.calculateManagerAverage(manager.id);
                const scoreText = avgScore !== null ? `${avgScore.toFixed(1)} / 10` : 'Нет оценок';
                report += `- ${manager.name} (Средний балл: ${scoreText})\n`;
            });
        }
        report += `--------------------------------------------------\n\n`;

        // Session Details
        report += `ДЕТАЛИЗАЦИЯ ПО ЗАНЯТИЯМ:\n\n`;
        this.sessions.forEach(session => {
            report += `== ${session.number}: ${session.title} ==\n`;
            
            if (this.managers.length === 0) {
                report += `• Нет данных по менеджерам\n`;
            } else {
                this.managers.forEach(manager => {
                    const key = `${session.id}_${manager.id}`;
                    const data = this.auditData[key];
                    
                    report += `• ${manager.name}:\n`;
                    
                    if (data) {
                        const passStatus = data.rating >= 7 ? 'Зачет' : (data.rating <= 4 ? 'Не зачет' : 'Удовлетворительно');
                        report += `  - Оценка: ${data.rating}/10 (${passStatus})\n`;
                        report += `  - Сильные стороны: ${data.strongPoints || 'Не указано'}\n`;
                        report += `  - Зоны роста: ${data.weakPoints || 'Не указано'}\n`;
                        report += `  - Статус: ${data.verified ? '✓ Подтверждено' : '○ Не подтверждено'}\n`;
                    } else {
                        report += `  - Оценка: Нет данных\n`;
                        report += `  - Сильные стороны: Нет данных\n`;
                        report += `  - Зоны роста: Нет данных\n`;
                    }
                    report += `\n`;
                });
            }
            report += `\n`;
        });

        report += `==================================================\n`;
        report += `КОНЕЦ ОТЧЕТА\n`;
        report += `==================================================\n`;

        // Download the report
        const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `OTCHET_OBUCHENIE_MOP_${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        this.showToast('Отчёт загружен');
    }

    // ==================== UTILITIES ====================
    showToast(message) {
        this.elements.toast.textContent = message;
        this.elements.toast.classList.add('show');
        
        setTimeout(() => {
            this.elements.toast.classList.remove('show');
        }, 3000);
    }

    bindEvents() {
        // Add manager button
        this.elements.addManagerBtn.addEventListener('click', () => {
            const name = this.elements.managerInput.value;
            this.addManager(name);
            this.elements.managerInput.value = '';
        });

        // Enter key to add manager
        this.elements.managerInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const name = this.elements.managerInput.value;
                this.addManager(name);
                this.elements.managerInput.value = '';
            }
        });

        // Close modal
        this.elements.closeModalBtn.addEventListener('click', () => {
            this.closeAuditModal();
        });

        // Click outside modal
        this.elements.modalOverlay.addEventListener('click', (e) => {
            if (e.target === this.elements.modalOverlay) {
                this.closeAuditModal();
            }
        });

        // Escape key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.elements.modalOverlay.classList.contains('active')) {
                this.closeAuditModal();
            }
        });

        // Save audit data
        this.elements.saveAuditBtn.addEventListener('click', () => {
            this.saveAuditData();
        });

        // Export report
        this.elements.exportReportBtn.addEventListener('click', () => {
            this.exportReport();
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SalesTrainingTracker();
});
