import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsService, type ProfileUpdate, type PasswordChange } from '@/services/settings.service';

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => settingsService.getProfile(),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => settingsService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: PasswordChange) => settingsService.changePassword(payload),
  });
}

export function useSettingsPipelines() {
  return useQuery({
    queryKey: ['settings', 'pipelines'],
    queryFn: () => settingsService.getPipelines(),
  });
}
