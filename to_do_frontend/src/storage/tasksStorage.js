const STORAGE_KEY = 'kavia_todo_tasks_v1';

/**
 * PUBLIC_INTERFACE
 * Reads cached tasks list from localStorage.
 * @returns {Array<object>}
 */
// PUBLIC_INTERFACE
export function loadCachedTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * PUBLIC_INTERFACE
 * Writes tasks list to localStorage.
 * @param {Array<object>} tasks
 */
// PUBLIC_INTERFACE
export function saveCachedTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Best-effort cache only; ignore quota/blocked errors.
  }
}
