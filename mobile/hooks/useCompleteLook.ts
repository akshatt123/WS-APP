import { useApi } from "@/lib/api";
import { Product } from "@/types";
import { useQuery } from "@tanstack/react-query";

export default function useCompleteLook(id?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ["complete-look", id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get<Product[]>(`/products/${id}/complete-look`);
      return data;
    },
  });
}
