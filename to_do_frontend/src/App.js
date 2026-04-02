import React, { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { createTasksApi } from './api/tasksApi';
import { loadCachedTasks, saveCachedTasks } from './storage/tasksStorage';

function classNames(...parts) {
  return parts.filter(Boolean).join(' ');
}

function formatCountLabel(n) {
  if (n === 1) return '1 task';
  return `${n} tasks`;
}

// PUBLIC_INTERFACE
function App() {
  const api = useMemo(() => createTasksApi({}), []);
  const [filter, setFilter] = useState('all'); // all | active | completed
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState(() => loadCachedTasks());
  const [newTitle, setNewTitle] = useState('');
  const [status, setStatus] = useState({ kind: 'idle', message: '' }); // idle | loading | error
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const inputRef = useRef(null);

  async function refresh(next = { filter, query }) {
    setStatus({ kind: 'loading', message: 'Loading…' });
    try {
      const data = await api.list({ filter: next.filter, q: next.query });
      const items = (data && data.items) || [];
      setTasks(items);
      saveCachedTasks(items);
      setStatus({ kind: 'idle', message: '' });
    } catch (err) {
      setStatus({ kind: 'error', message: err.message || 'Failed to load tasks.' });
    }
  }

  useEffect(() => {
    // First render: fetch server state but show cached immediately.
    refresh({ filter: 'all', query: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // React to filter/query changes.
    refresh({ filter, query });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, query]);

  async function onAddTask(e) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    setNewTitle('');
    setStatus({ kind: 'loading', message: 'Adding…' });

    try {
      const created = await api.create({ title });
      // Optimistic update: keep newest at top (backend repo does same).
      setTasks(prev => {
        const next = [created, ...prev];
        saveCachedTasks(next);
        return next;
      });
      setStatus({ kind: 'idle', message: '' });
      inputRef.current?.focus();
    } catch (err) {
      setStatus({ kind: 'error', message: err.message || 'Failed to add task.' });
      setNewTitle(title);
    }
  }

  async function onToggle(task) {
    // Optimistically toggle then reconcile on response.
    setTasks(prev => {
      const next = prev.map(t => (t.id === task.id ? { ...t, completed: !t.completed } : t));
      saveCachedTasks(next);
      return next;
    });

    try {
      const updated = await api.toggle({ id: task.id });
      setTasks(prev => {
        const next = prev.map(t => (t.id === task.id ? updated : t));
        saveCachedTasks(next);
        return next;
      });
    } catch (err) {
      setStatus({ kind: 'error', message: err.message || 'Failed to update task.' });
      refresh();
    }
  }

  function startEdit(task) {
    setEditingId(task.id);
    setEditingTitle(task.title);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingTitle('');
  }

  async function commitEdit(task) {
    const title = editingTitle.trim();
    if (!title) {
      setStatus({ kind: 'error', message: 'Title cannot be empty.' });
      return;
    }

    setStatus({ kind: 'loading', message: 'Saving…' });

    try {
      const updated = await api.update({ id: task.id, patch: { title } });
      setTasks(prev => {
        const next = prev.map(t => (t.id === task.id ? updated : t));
        saveCachedTasks(next);
        return next;
      });
      setStatus({ kind: 'idle', message: '' });
      cancelEdit();
    } catch (err) {
      setStatus({ kind: 'error', message: err.message || 'Failed to save task.' });
    }
  }

  async function onDelete(task) {
    // Optimistic remove.
    setTasks(prev => {
      const next = prev.filter(t => t.id !== task.id);
      saveCachedTasks(next);
      return next;
    });

    try {
      await api.remove({ id: task.id });
    } catch (err) {
      setStatus({ kind: 'error', message: err.message || 'Failed to delete task.' });
      refresh();
    }
  }

  const activeCount = tasks.filter(t => !t.completed).length;

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <div className="brand">
            <div className="brandMark" aria-hidden="true" />
            <div>
              <h1 className="title">To-do</h1>
              <p className="subtitle">
                {formatCountLabel(tasks.length)} · {activeCount} active
              </p>
            </div>
          </div>
        </header>

        <section className="card">
          <form className="addRow" onSubmit={onAddTask}>
            <input
              ref={inputRef}
              className="input"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="Add a task…"
              aria-label="Add a task"
              maxLength={200}
            />
            <button className="btnPrimary" type="submit" disabled={!newTitle.trim()}>
              Add
            </button>
          </form>

          <div className="controlsRow" role="region" aria-label="Task controls">
            <div className="filterGroup" role="tablist" aria-label="Filter tasks">
              {[
                { key: 'all', label: 'All' },
                { key: 'active', label: 'Active' },
                { key: 'completed', label: 'Completed' },
              ].map(opt => (
                <button
                  key={opt.key}
                  className={classNames('chip', filter === opt.key && 'chipActive')}
                  onClick={() => setFilter(opt.key)}
                  type="button"
                  role="tab"
                  aria-selected={filter === opt.key}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="searchWrap">
              <input
                className="input inputSmall"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search…"
                aria-label="Search tasks"
                maxLength={200}
              />
            </div>
          </div>

          {status.kind === 'error' && (
            <div className="banner bannerError" role="alert">
              {status.message}
            </div>
          )}

          <div className="list" role="list" aria-label="Task list">
            {tasks.length === 0 ? (
              <div className="empty">
                <div className="emptyTitle">No tasks yet</div>
                <div className="emptySub">Add one above to get started.</div>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className="task" role="listitem">
                  <button
                    className={classNames('checkbox', task.completed && 'checkboxChecked')}
                    onClick={() => onToggle(task)}
                    type="button"
                    aria-label={task.completed ? 'Mark as not completed' : 'Mark as completed'}
                  >
                    {task.completed ? '✓' : ''}
                  </button>

                  <div className="taskBody">
                    {editingId === task.id ? (
                      <div className="editRow">
                        <input
                          className="input"
                          value={editingTitle}
                          onChange={e => setEditingTitle(e.target.value)}
                          aria-label="Edit task title"
                          maxLength={200}
                          onKeyDown={e => {
                            if (e.key === 'Enter') commitEdit(task);
                            if (e.key === 'Escape') cancelEdit();
                          }}
                          autoFocus
                        />
                        <button
                          className="btnSuccess"
                          type="button"
                          onClick={() => commitEdit(task)}
                        >
                          Save
                        </button>
                        <button className="btnGhost" type="button" onClick={cancelEdit}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="taskTop">
                        <div className={classNames('taskTitle', task.completed && 'taskDone')}>
                          {task.title}
                        </div>
                        <div className="taskMeta">
                          {task.completed ? 'Completed' : 'Active'}
                        </div>
                      </div>
                    )}
                  </div>

                  {editingId !== task.id && (
                    <div className="taskActions">
                      <button
                        className="btnGhost"
                        type="button"
                        onClick={() => startEdit(task)}
                      >
                        Edit
                      </button>
                      <button
                        className="btnDanger"
                        type="button"
                        onClick={() => onDelete(task)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {status.kind === 'loading' && (
            <div className="hint" aria-live="polite">
              {status.message}
            </div>
          )}
        </section>

        <footer className="footer">
          <span className="footerText">
            Tip: Enter to save edits · Esc to cancel
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
