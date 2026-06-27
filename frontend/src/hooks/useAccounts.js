import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { accountApi } from "../api/account.api.js";

export function useAccounts(params = {}) {
  return useQuery({
    queryKey: ["accounts", params],
    queryFn: async () => (await accountApi.list(params)).data.data,
  });
}

export function useAccount(id) {
  return useQuery({
    queryKey: ["account", id],
    queryFn: async () => (await accountApi.get(id)).data.data,
    enabled: !!id,
  });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => accountApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  });
}

export function useAccountPayments(id) {
  return useQuery({
    queryKey: ["account-payments", id],
    queryFn: async () => (await accountApi.getPayments(id)).data.data,
    enabled: !!id,
  });
}
