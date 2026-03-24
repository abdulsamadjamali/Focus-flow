import React, { useState } from 'react';
import { Plus, Clock } from 'lucide-react';

interface TaskInputProps {
  onAddTask: (text: string, dueDate?: string) => void;
}

export const TaskInput: React.FC<TaskInputProps> = ({ onAddTask }) => {
  const [text, setText] = useState('');
  const [dueDate, setDueDate] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onAddTask(text.trim(), dueDate || undefined);
      setText('');
      setDueDate('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="relative group">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a new task..."
          className="w-full px-5 py-4 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200 pr-14 text-zinc-800 dark:text-zinc-100 placeholder-zinc-400"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="absolute right-2 top-2 bottom-2 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-xl transition-colors duration-200 flex items-center justify-center"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
      <div className="flex items-center gap-2 px-2">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-500 dark:text-zinc-400">
          <Clock className="w-3.5 h-3.5" />
          <span>Due:</span>
          <input
            type="datetime-local"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-transparent focus:outline-none cursor-pointer"
          />
        </div>
        {dueDate && (
          <button
            type="button"
            onClick={() => setDueDate('')}
            className="text-[10px] text-zinc-400 hover:text-rose-500 transition-colors uppercase font-bold tracking-wider"
          >
            Clear
          </button>
        )}
      </div>
    </form>
  );
};
