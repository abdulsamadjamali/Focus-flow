export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  dueDate?: string;
  notified?: boolean;
}

export type FilterType = 'all' | 'pending' | 'completed';

export type Theme = 'light' | 'dark';
