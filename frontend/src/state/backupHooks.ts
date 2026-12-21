/**
 * T017: Backup & restore TanStack Query hooks.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient, saveBlob } from '../lib/apiClient.js';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface BackupSummary {
  users: number;
  dashboards: number;
  widgets: number;
  groups: number;
  scheduledJobs: number;
  calendarSources: number;
  todoLists: number;
  integrations: number;
  photoSources: number;
}

export interface RestorePreview {
  summary: BackupSummary;
  appVersion: string;
  exportedAt: string;
  warnings: string[];
}

// ── Download backup ───────────────────────────────────────────────────────────

export function useDownloadBackup() {
  return useMutation({
    mutationFn: async () => {
      const blob = await apiClient.download('/api/admin/backup');
      const dateStr = new Date().toISOString().slice(0, 10);
      saveBlob(blob, `homedash-backup-${dateStr}.json`);
    },
    onSuccess: () => toast.success('Backup downloaded'),
    onError: (err: Error) => toast.error(`Backup failed: ${err.message}`),
  });
}

// ── Download full database backup ─────────────────────────────────────────────

export function useDownloadFullBackup() {
  return useMutation({
    mutationFn: async () => {
      const blob = await apiClient.download('/api/admin/backup/database');
      const dateStr = new Date().toISOString().slice(0, 10);
      saveBlob(blob, `homedash-full-${dateStr}.db`);
    },
    onSuccess: () => toast.success('Full backup downloaded'),
    onError: (err: Error) => toast.error(`Full backup failed: ${err.message}`),
  });
}

// ── Preview restore ───────────────────────────────────────────────────────────

export function usePreviewRestore() {
  return useMutation({
    mutationFn: async (backupData: unknown): Promise<RestorePreview> => {
      return apiClient.post<RestorePreview>('/api/admin/backup/preview', backupData);
    },
  });
}

// ── Execute restore ───────────────────────────────────────────────────────────

export function useExecuteRestore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (backup: unknown): Promise<{ success: boolean; summary: BackupSummary }> => {
      return apiClient.post('/api/admin/backup/restore', { backup, confirmationWord: 'RESTORE' });
    },
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ['collections'] });
      await queryClient.invalidateQueries({ queryKey: ['collections'] });
    },
  });
}
