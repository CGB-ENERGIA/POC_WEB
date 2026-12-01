import { computed, ref, watch } from "vue";
import { useAuth } from "@/composables/useAuth";
import { getRole, type Role } from "@/lib/role";
import { ehAdmin } from "@/lib/admins";

/** Papel do usuário logado. Administradores mestres contam como admin. */
export function usePapel() {
  const { user } = useAuth();
  const role = ref<Role | null>(null);
  watch(
    user,
    async (u) => {
      role.value = !u ? null : ehAdmin(u.email) ? "admin" : await getRole(u.id, u.app_metadata);
    },
    { immediate: true }
  );
  const isAdmin = computed(() => role.value === "admin");
  const isEditor = computed(() => role.value === "admin" || role.value === "editor");
  return { role, isAdmin, isEditor };
}
