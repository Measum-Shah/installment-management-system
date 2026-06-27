import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentApi } from "../api/payment.api.js";

export function usePayments(params = {}) {
  return useQuery({
    queryKey: ["payments", params],
    queryFn: async () => (await paymentApi.list(params)).data.data,
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => paymentApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["account-payments"] });
      qc.invalidateQueries({ queryKey: ["receipts"] });
    },
  });
}
