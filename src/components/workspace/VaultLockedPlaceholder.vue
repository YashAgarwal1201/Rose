<!-- src/components/workspace/VaultLockedPlaceholder.vue -->
<template>
  <div
    class="flex flex-col items-center justify-center p-6 text-center h-full min-h-[260px] text-rose-text"
  >
    <div
      class="w-12 h-12 rounded-full bg-rose-primary/10 flex items-center justify-center mb-3 text-rose-primary"
    >
      <LockIcon class="w-6 h-6" />
    </div>
    <h3 class="text-base font-semibold mb-1">Item is in your Secure Vault</h3>
    <p class="text-xs text-rose-text-muted max-w-xs mb-4">
      This item is encrypted. Enter your Master PIN to decrypt and inspect its contents.
    </p>

    <form @submit.prevent="handleUnlock" class="w-full max-w-xs flex flex-col gap-2">
      <input
        v-model="pin"
        type="password"
        placeholder="Enter Master PIN"
        required
        autocomplete="current-password"
        class="w-full rounded-lg border border-rose-border bg-rose-surface px-3 py-2 text-sm text-rose-text placeholder:text-rose-text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
      />
      <p v-if="errorMsg" class="text-xs text-red-500 font-medium">
        {{ errorMsg }}
      </p>
      <button
        type="submit"
        :disabled="isSubmitting || !pin"
        class="w-full py-2 px-4 rounded-lg bg-rose-primary text-white text-sm font-medium hover:bg-rose-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
      >
        {{ isSubmitting ? "Unlocking…" : "Unlock to View" }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { LockIcon } from "@lucide/vue";
import { useVaultStore } from "@/stores/vault";

const emit = defineEmits<{
  (e: "unlocked"): void;
}>();

const vaultStore = useVaultStore();
const pin = ref("");
const errorMsg = ref("");
const isSubmitting = ref(false);

async function handleUnlock() {
  if (!pin.value) return;
  isSubmitting.value = true;
  errorMsg.value = "";
  try {
    const success = await vaultStore.unlockVault(pin.value);
    if (success) {
      pin.value = "";
      emit("unlocked");
    } else {
      errorMsg.value = "Incorrect PIN. Please try again.";
    }
  } catch {
    errorMsg.value = "Failed to unlock vault. Please try again.";
  } finally {
    isSubmitting.value = false;
  }
}
</script>
