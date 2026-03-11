
(function() {
    'use strict';

    // DOM Elements
    const taskForm = document.getElementById('task-form');
    const taskTitleInput = document.getElementById('task-title');
    const taskDueDateInput = document.getElementById('task-due-date');
    const taskPrioritySelect = document.getElementById('task-priority');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const tasksRemaining = document.getElementById('tasks-remaining');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const clearCompletedBtn = document.getElementById('clear-completed');
    const actionsBar = document.getElementById('actions-bar');

    // State
    let tasks = [];
    let currentFilter = 'all';

    // Initialize
    document.addEventListener('DOMContentLoaded', () => {
        loadTasks();
        renderTasks();
        updateStats();
    });

    // Load tasks from localStorage
    function loadTasks() {
        try {
            const stored = localStorage.getItem('taskManagerTasks');
            if (stored) {
                tasks = JSON.parse(stored);
            }
        } catch (e) {
            console.warn('Could not load tasks from localStorage:', e);
            tasks = [];
        }
    }

    // Save tasks to localStorage
    function saveTasks() {
        try {
            localStorage.setItem('taskManagerTasks', JSON.stringify(tasks));
        } catch (e) {
            console.warn('Could not save tasks to localStorage:', e);
        }
    }

    // Generate unique ID
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Add new task
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const title = taskTitleInput.value.trim();
        if (!title) return;

        const newTask = {
            id: generateId(),
            title: title,
            dueDate: taskDueDateInput.value,
            priority: taskPrioritySelect.value,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask);
        saveTasks();
        renderTasks();
        updateStats();
        
        // Reset form
        taskTitleInput.value = '';
        taskDueDateInput.value = '';
        taskPrioritySelect.value = 'medium';
        taskTitleInput.focus();
    });

    // Toggle task completion
    function toggleTask(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            renderTasks();
            updateStats();
        }
    }

    // Delete task with animation
    function deleteTask(id) {
        const taskElement = document.querySelector(`[data-task-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.add('deleting');
            setTimeout(() => {
                tasks = tasks.filter(t => t.id !== id);
                saveTasks();
                renderTasks();
                updateStats();
            }, 300);
        }
    }

    // Start editing task
    function startEdit(id) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        const taskElement = document.querySelector(`[data-task-id="${id}"]`);
        if (!taskElement) return;

        taskElement.classList.add('editing');
        
        const contentDiv = taskElement.querySelector('.task-content');
        const originalContent = contentDiv.innerHTML;
        
        contentDiv.innerHTML = `
            <input type="text" class="edit-input" value="${escapeHtml(task.title)}" id="edit-input-${id}">
            <div class="edit-actions">
                <button class="edit-btn save" onclick="window.taskManager.saveEdit('${id}')">Save</button>
                <button class="edit-btn cancel" onclick="window.taskManager.cancelEdit('${id}', '${escapeHtml(originalContent)}')">Cancel</button>
            </div>
        `;
        
        const editInput = document.getElementById(`edit-input-${id}`);
        editInput.focus();
        editInput.select();
        
        // Save on Enter key
        editInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                saveEdit(id);
            }
        });
        
        // Cancel on Escape key
        editInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                cancelEdit(id, originalContent);
            }
        });
    }

    // Save edited task
    function saveEdit(id) {
        const editInput = document.getElementById(`edit-input-${id}`);
        if (!editInput) return;
        
        const newTitle = editInput.value.trim();
        if (!newTitle) return;
        
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.title = newTitle;
            saveTasks();
            renderTasks();
        }
    }

    // Cancel editing
    function cancelEdit(id, originalContent) {
        const taskElement = document.querySelector(`[data-task-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.remove('editing');
            const contentDiv = taskElement.querySelector('.task-content');
            contentDiv.innerHTML = originalContent;
        }
    }

    // Filter tasks
    function getFilteredTasks() {
        switch (currentFilter) {
            case 'active':
                return tasks.filter(t => !t.completed);
            case 'completed':
                return tasks.filter(t => t.completed);
            default:
                return tasks;
        }
    }

    // Render tasks
    function renderTasks() {
        const filteredTasks = getFilteredTasks();
        
        if (filteredTasks.length === 0) {
            taskList.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        
        taskList.innerHTML = filteredTasks.map(task => `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="window.taskManager.toggleTask('${task.id}')"></div>
                <div class="task-content">
                    <span class="task-title">${escapeHtml(task.title)}</span>
                    <div class="task-meta">
                        ${task.dueDate ? `<span class="task-due-date ${isOverdue(task.dueDate) && !task.completed ? 'overdue' : ''}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                            ${formatDate(task.dueDate)}
                        </span>` : ''}
                        <span class="priority-badge ${task.priority}">${task.priority}</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="action-btn edit" onclick="window.taskManager.startEdit('${task.id}')" title="Edit">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-btn delete" onclick="window.taskManager.deleteTask('${task.id}')" title="Delete">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </div>
            </li>
        `).join('');
    }

    // Update task statistics
    function updateStats() {
        const activeCount = tasks.filter(t => !t.completed).length;
        const completedCount = tasks.filter(t => t.completed).length;
        
        tasksRemaining.textContent = `${activeCount} task${activeCount !== 1 ? 's' : ''} remaining`;
        
        // Show/hide clear completed button
        if (completedCount > 0) {
            actionsBar.style.display = 'flex';
        } else {
            actionsBar.style.display = 'none';
        }
    }

    // Filter tabs
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            renderTasks();
        });
    });

    // Clear completed tasks
    clearCompletedBtn.addEventListener('click', () => {
        const completedTasks = tasks.filter(t => t.completed);
        if (completedTasks.length === 0) return;
        
        // Animate all completed tasks
        completedTasks.forEach(task => {
            const taskElement = document.querySelector(`[data-task-id="${task.id}"]`);
            if (taskElement) {
                taskElement.classList.add('deleting');
            }
        });
        
        // Remove after animation
        setTimeout(() => {
            tasks = tasks.filter(t => !t.completed);
            saveTasks();
            renderTasks();
            updateStats();
        }, 300);
    });

    // Helper: Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Helper: Format date
    function formatDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        // Reset time for comparison
        const dateNoTime = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const todayNoTime = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const tomorrowNoTime = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
        
        if (dateNoTime.getTime() === todayNoTime.getTime()) {
            return 'Today';
        } else if (dateNoTime.getTime() === tomorrowNoTime.getTime()) {
            return 'Tomorrow';
        } else {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
    }

    // Helper: Check if date is overdue
    function isOverdue(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);
        return date < today;
    }

    // Expose functions to window for inline event handlers
    window.taskManager = {
        toggleTask,
        deleteTask,
        startEdit,
        saveEdit,
        cancelEdit
    };

})();
