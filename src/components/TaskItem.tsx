import React, { useState, useRef, useEffect } from 'react';
import { Trash2, Edit2, CheckCircle2, Circle, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { Task } from '../types';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, newText: string) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete, onEdit }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      editInputRef.current?.focus();
    }
  }, [isEditing]);

  const handleSave = () => {
    if (editText.trim() && editText !== task.text) {
      onEdit(task.id, editText.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') {
      setEditText(task.text);
      setIsEditing(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group flex items-center gap-4 p-4 bg-white dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700/50 rounded-2xl shadow-sm hover:shadow-md transition-all duration-200"
    >
      <button
        onClick={() => onToggle(task.id)}
        className={`flex-shrink-0 transition-colors duration-200 ${
          task.completed ? 'text-emerald-500' : 'text-zinc-300 dark:text-zinc-600 hover:text-indigo-500'
        }`}
      >
        {task.completed ? (
          <CheckCircle2 className="w-6 h-6 fill-emerald-500/10" />
        ) : (
          <Circle className="w-6 h-6" />
        )}
      </button>

      <div className="flex-grow min-w-0">
        {isEditing ? (
          <input
            ref={editInputRef}
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent border-b border-indigo-500 focus:outline-none py-0.5 text-zinc-800 dark:text-zinc-100"
          />
        ) : (
          <div className="flex flex-col">
            <span
              className={`block truncate text-zinc-800 dark:text-zinc-100 transition-all duration-200 ${
                task.completed ? 'line-through text-zinc-400 dark:text-zinc-500' : ''
              }`}
            >
              {task.text}
            </span>
            {task.dueDate && (
              <div className={`flex items-center gap-1 mt-0.5 text-[10px] font-medium tracking-wide uppercase ${
                task.completed ? 'text-zinc-400 dark:text-zinc-600' : 'text-indigo-500 dark:text-indigo-400'
              }`}>
                <Clock className="w-3 h-3" />
                <span>Due {formatDate(task.dueDate)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        {!task.completed && (
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="p-2 text-zinc-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => onDelete(task.id)}
          className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
