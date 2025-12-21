import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";

// GET /api/transcripts
export function useTranscripts() {
  return useQuery({
    queryKey: [api.transcripts.list.path],
    queryFn: async () => {
      const res = await fetch(api.transcripts.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transcripts");
      return api.transcripts.list.responses[200].parse(await res.json());
    },
    // Poll frequently to update status
    refetchInterval: 3000, 
  });
}

// GET /api/transcripts/:id
export function useTranscript(id: number) {
  return useQuery({
    queryKey: [api.transcripts.get.path, id],
    queryFn: async () => {
      const url = api.transcripts.get.path.replace(":id", String(id));
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch transcript");
      return api.transcripts.get.responses[200].parse(await res.json());
    },
  });
}

// POST /api/upload (FormData)
export function useUploadFiles() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(api.transcripts.upload.path, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Upload failed");
      }
      return api.transcripts.upload.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.transcripts.list.path] }),
  });
}
