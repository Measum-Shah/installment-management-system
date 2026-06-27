import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customerApi } from "../api/customer.api.js";

export function useCustomers(params = {}) {
  return useQuery({
    queryKey: ["customers", params],
    queryFn: async () => (await customerApi.list(params)).data.data,
  });
}

export function useCustomer(id) {
  return useQuery({
    queryKey: ["customer", id],
    queryFn: async () => (await customerApi.get(id)).data.data,
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData) => customerApi.create(formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }),
  });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, formData }) => customerApi.update(id, formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }),
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => customerApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }),
  });
}
