import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Task, FilterType, Theme } from './types';
import { TaskInput } from './components/TaskInput';
import { TaskList } from './components/TaskList';
import { FilterBar } from './components/FilterBar';
import { ThemeToggle } from './components/ThemeToggle';
import { CheckCircle2, LogOut } from 'lucide-react';
import { supabase } from './supabaseClient';
import { Auth } from './components/Auth';
import { User } from '@supabase/supabase-js';

export default function App() {
  // State
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('focusflow_theme');
    return (saved as Theme) || 'light';
  });

  // Auth Listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Fetch Initial Tasks
  useEffect(() => {
    const fetchTasks = async () => {
      if (!user) {
        setTasks([]);
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('tasks')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        
        const mappedTasks: Task[] = (data || []).map(row => ({
          id: row.id,
          text: row.text,
          completed: row.completed,
          createdAt: new Date(row.created_at).getTime(),
          dueDate: row.due_date,
          notified: false
        }));
        setTasks(mappedTasks);
      } catch (e) {
        console.error('Error fetching tasks from Supabase:', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTasks();
  }, [user]);

  useEffect(() => {
    localStorage.setItem('focusflow_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Handlers
  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  const sendNotification = (title: string, body: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    }
  };

  // Check for due tasks
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setTasks(prevTasks => {
        let changed = false;
        const newTasks = prevTasks.map(task => {
          if (task.dueDate && !task.completed && !task.notified) {
            const dueDate = new Date(task.dueDate);
            // Trigger exactly when time is reached
            if (dueDate <= now) {
              sendNotification('Task Due!', `Your task "${task.text}" is due now.`);
              changed = true;
              return { ...task, notified: true };
            }
          }
          return task;
        });
        return changed ? newTasks : prevTasks;
      });
    }, 1000); // Check every 1 second for exact timing

    return () => clearInterval(interval);
  }, []);

  const addTask = async (text: string, dueDate?: string) => {
    if (!user) return;
    const id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).substring(2, 15);

    const parsedDueDate = dueDate ? new Date(dueDate).toISOString() : undefined;

    const newTask: Task = {
      id,
      text,
      completed: false,
      createdAt: Date.now(),
      dueDate: parsedDueDate,
    };
    
    // Optimistic update
    setTasks(prev => [newTask, ...prev]);

    const { data, error } = await supabase
      .from('tasks')
      .insert([{ text, completed: false, due_date: parsedDueDate || null, user_id: user.id }])
      .select()
      .single();

    if (error) {
      console.error('Error saving task:', error);
      setTasks(prev => prev.filter(t => t.id !== id));
    } else if (data) {
      setTasks(prev => prev.map(t => t.id === id ? {
        id: data.id,
        text: data.text,
        completed: data.completed,
        createdAt: new Date(data.created_at).getTime(),
        dueDate: data.due_date,
        notified: false
      } : t));
    }
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newCompleted = !task.completed;

    setTasks(prevTasks => prevTasks.map(t => {
      if (t.id === id) {
        if (newCompleted) {
          sendNotification('Task Completed!', `Great job! You've completed "${t.text}".`);
        }
        return { ...t, completed: newCompleted };
      }
      return t;
    }));

    const { error } = await supabase
      .from('tasks')
      .update({ completed: newCompleted })
      .eq('id', id);

    if (error) {
      console.error('Error toggling task:', error);
      setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: task.completed } : t));
    }
  };

  const deleteTask = async (id: string) => {
    const taskToDelete = tasks.find(t => t.id === id);
    if (!taskToDelete) return;

    setTasks(prev => prev.filter(t => t.id !== id));

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting task:', error);
      setTasks(prev => [...prev, taskToDelete]);
    }
  };

  const editTask = async (id: string, newText: string) => {
    const taskToEdit = tasks.find(t => t.id === id);
    if (!taskToEdit) return;

    setTasks(prev => prev.map(t => t.id === id ? { ...t, text: newText } : t));

    const { error } = await supabase
      .from('tasks')
      .update({ text: newText })
      .eq('id', id);

    if (error) {
      console.error('Error editing task:', error);
      setTasks(prev => prev.map(t => t.id === id ? { ...t, text: taskToEdit.text } : t));
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Derived State
  const filteredTasks = useMemo(() => {
    switch (filter) {
      case 'pending': return tasks.filter(t => !t.completed);
      case 'completed': return tasks.filter(t => t.completed);
      default: return tasks;
    }
  }, [tasks, filter]);

  const stats = useMemo(() => ({
    total: tasks.length,
    completed: tasks.filter(t => t.completed).length
  }), [tasks]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 transition-colors duration-300 font-sans selection:bg-indigo-100 dark:selection:bg-indigo-500/30">
      <div className="max-w-2xl mx-auto px-6 py-12 sm:py-20 flex flex-col min-h-[calc(100vh-6rem)]">
        {/* Header */}
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
              FocusFlow
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {user && (
              <button
                onClick={() => supabase.auth.signOut()}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800/50 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </header>

        {/* Main Content */}
        {!user ? (
          <Auth />
        ) : (
          <main className="space-y-8 flex-1">
            <section>
            <TaskInput onAddTask={addTask} />
          </section>

          <section className="bg-white dark:bg-zinc-900/50 rounded-3xl p-2 sm:p-6 shadow-xl shadow-zinc-200/50 dark:shadow-none border border-zinc-100 dark:border-zinc-800">
            <FilterBar
              currentFilter={filter}
              onFilterChange={setFilter}
              totalTasks={stats.total}
              completedTasks={stats.completed}
            />

            <div className="mt-6">
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <TaskList
                  tasks={filteredTasks}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onEdit={editTask}
                />
              )}
            </div>
          </section>
          </main>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center mb-0 mt-auto pt-8">
          <p className="text-sm text-zinc-400 dark:text-zinc-600">
            Focus on what matters. One task at a time.
          </p>
        </footer>
      </div>
    </div>
  );
}
