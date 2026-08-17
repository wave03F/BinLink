import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactService, type CreateContactPayload } from '@/services/contact.service';

export function useContactsByCustomer(customerId: string) {
  return useQuery({
    queryKey: ['contacts', 'customer', customerId],
    queryFn: () => contactService.getByCustomer(customerId),
    enabled: !!customerId,
  });
}

export function useContact(id: string) {
  return useQuery({
    queryKey: ['contacts', id],
    queryFn: () => contactService.getById(id),
    enabled: !!id,
  });
}

export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateContactPayload) => contactService.create(payload),
    onSuccess: (_, { customerId }) => {
      queryClient.invalidateQueries({ queryKey: ['contacts', 'customer', customerId] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useUpdateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreateContactPayload> }) =>
      contactService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => contactService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}
