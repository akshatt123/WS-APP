import { useApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export interface Brand {
  name: string;
  count: number;
  image: string;
}

export default function useBrands() {
  const api = useApi();
  return useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data } = await api.get<Brand[]>("/products/brands");
      return data;
    },
  });
}
