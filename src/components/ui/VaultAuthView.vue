<!-- src/components/ui/VaultAuthView.vue -->
<template>
  <div class="flex h-full w-full flex-col overflow-y-auto p-4 md:p-8 text-center text-rose-text">
    <div
      class="m-auto flex w-full max-w-md flex-col items-center justify-center rounded-3xl border border-rose-border/60 bg-rose-surface p-6 sm:p-8 shrink-0"
    >
      <img
        :src="SecureFolderIllustration"
        alt="Secure Vault"
        class="w-24 md:w-36 h-auto mb-3 md:mb-5 select-none pointer-events-none shrink-0"
      />
      <h1 class="mb-1.5 text-2xl md:text-3xl font-bold tracking-tight text-rose-text">
        Secure Vault
      </h1>

      <!-- Setup: Create PIN -->
      <div v-if="!vaultStore.isSetup && setupPhase === 'initial'" class="w-full">
        <p class="mb-6 text-sm md:text-base text-rose-text-muted">
          Create a Master PIN to protect your private files on this device.
        </p>

        <form @submit.prevent="handleSetup" class="space-y-4 text-left">
          <input
            type="text"
            name="username"
            id="setup-username"
            autocomplete="username"
            class="hidden"
            value="RoseVault"
          />
          <div class="space-y-1.5">
            <label for="new-pin" class="block text-sm font-medium text-rose-text">Master PIN</label>
            <input
              v-model="pin"
              id="new-pin"
              name="new-password"
              autocomplete="new-password"
              type="password"
              required
              class="w-full min-h-11 rounded-xl bg-rose-surface-alt px-4 py-2.5 text-sm text-rose-text placeholder:text-rose-text-muted/70 transition-colors"
              placeholder="Enter a secure PIN"
            />
          </div>
          <div class="space-y-1.5">
            <label for="confirm-pin" class="block text-sm font-medium text-rose-text">
              Confirm PIN
            </label>
            <input
              v-model="confirmPin"
              id="confirm-pin"
              name="confirm-password"
              autocomplete="new-password"
              type="password"
              required
              class="w-full min-h-11 rounded-xl bg-rose-surface-alt px-4 py-2.5 text-sm text-rose-text placeholder:text-rose-text-muted/70 transition-colors"
              placeholder="Re-enter your PIN"
            />
          </div>

          <p v-if="errorMsg" role="alert" class="text-sm font-medium text-rose-error text-center">
            {{ errorMsg }}
          </p>

          <button
            type="submit"
            class="w-full min-h-11 flex items-center justify-center gap-2 rounded-full bg-rose-primary px-5 py-2.5 text-sm font-semibold text-rose-on-primary hover:bg-rose-primary-hover active:scale-[0.98] transition-all"
          >
            <Key :size="16" /> Generate Recovery Key
          </button>
        </form>
      </div>

      <!-- Setup: Recovery Key -->
      <div v-else-if="setupPhase === 'recovery'" class="w-full">
        <div
          class="p-4 mb-6 rounded-2xl bg-rose-warning/10 border border-rose-warning/25 text-left"
        >
          <h3 class="font-semibold text-rose-warning mb-2 flex items-center gap-2 text-base">
            <AlertTriangleIcon class="w-5 h-5 shrink-0" />
            Save Your Recovery Key
          </h3>
          <p class="text-sm text-rose-text-muted mb-4 leading-relaxed">
            If you forget your PIN, this is the <strong class="text-rose-text">only</strong> way to
            recover your encrypted data. Store it somewhere safe.
          </p>
          <div
            class="p-3.5 bg-rose-surface-alt rounded-xl font-mono text-center tracking-widest text-lg select-all text-rose-text"
          >
            {{ generatedRecoveryKey }}
          </div>
        </div>
        <button
          type="button"
          class="w-full min-h-11 rounded-full bg-rose-primary px-5 py-2.5 text-sm font-semibold text-rose-on-primary hover:bg-rose-primary-hover active:scale-[0.98] transition-all"
          @click="finishSetup"
        >
          I have saved my Recovery Key
        </button>
      </div>

      <!-- Unlock -->
      <div v-else class="w-full">
        <p class="mb-6 text-sm md:text-base text-rose-text-muted">
          {{ promptMessage || "Enter your PIN to unlock this item." }}
        </p>

        <form @submit.prevent="handleUnlock" class="space-y-4">
          <input
            type="text"
            name="username"
            id="unlock-username"
            autocomplete="username"
            class="hidden"
            value="RoseVault"
          />
          <input
            v-model="pin"
            id="pin"
            name="password"
            autocomplete="current-password"
            type="password"
            required
            autofocus
            class="w-full min-h-12 rounded-xl bg-rose-surface-alt px-4 py-3 text-center text-xl tracking-[0.5em] text-rose-text placeholder:text-rose-text-muted/60 transition-colors"
            placeholder="••••"
          />

          <p v-if="errorMsg" role="alert" class="text-sm font-medium text-rose-error">
            {{ errorMsg }}
          </p>

          <button
            type="submit"
            class="w-full min-h-11 rounded-full bg-rose-primary px-5 py-2.5 text-sm font-semibold text-rose-on-primary hover:bg-rose-primary-hover active:scale-[0.98] transition-all"
          >
            Unlock
          </button>
        </form>

        <button
          type="button"
          class="mt-5 px-4 py-1.5 rounded-full text-sm font-medium text-rose-text-muted hover:text-rose-primary hover:bg-rose-surface-alt transition-colors"
          @click="showRecoveryMode = !showRecoveryMode"
        >
          Forgot PIN?
        </button>

        <div v-if="showRecoveryMode" class="mt-4 p-4 bg-rose-surface-alt rounded-2xl text-left">
          <p class="text-sm font-medium mb-3 text-rose-text">
            Enter your Recovery Key to reset your PIN:
          </p>
          <input
            v-model="recoveryInput"
            type="text"
            class="w-full min-h-11 rounded-xl bg-rose-surface px-3.5 py-2.5 text-sm mb-3 font-mono uppercase text-rose-text placeholder:text-rose-text-muted/70"
            placeholder="XXXX-XXXX-XXXX-XXXX"
          />
          <input
            v-model="newPinInput"
            type="password"
            class="w-full min-h-11 rounded-xl bg-rose-surface px-3.5 py-2.5 text-sm mb-4 text-rose-text placeholder:text-rose-text-muted/70"
            placeholder="Enter new PIN"
          />
          <button
            type="button"
            class="w-full min-h-11 rounded-full bg-rose-secondary-container text-rose-on-secondary-container px-5 py-2.5 text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
            @click="handleRecover"
          >
            Recover Vault
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { AlertTriangleIcon, Key } from "@lucide/vue";
import SecureFolderIllustration from "@/assets/illustrations/secure-folder.svg";
import { useVaultStore } from "@/stores/vault";
import { generateRecoveryKey } from "@/utils/crypto";

defineProps<{
  promptMessage?: string;
}>();

const emit = defineEmits<{
  (e: "unlocked"): void;
}>();

const vaultStore = useVaultStore();

const pin = ref("");
const confirmPin = ref("");
const errorMsg = ref("");

const setupPhase = ref<"initial" | "recovery">("initial");
const generatedRecoveryKey = ref("");

const showRecoveryMode = ref(false);
const recoveryInput = ref("");
const newPinInput = ref("");

async function handleSetup() {
  errorMsg.value = "";
  if (pin.value !== confirmPin.value) {
    errorMsg.value = "PINs do not match.";
    return;
  }
  if (pin.value.length < 4) {
    errorMsg.value = "PIN must be at least 4 characters.";
    return;
  }
  generatedRecoveryKey.value = generateRecoveryKey();
  setupPhase.value = "recovery";
}

async function finishSetup() {
  await vaultStore.setupVault(pin.value, generatedRecoveryKey.value);
  emit("unlocked");
}

async function handleUnlock() {
  errorMsg.value = "";
  const success = await vaultStore.unlockVault(pin.value);
  if (success) {
    emit("unlocked");
  } else {
    errorMsg.value = "Incorrect PIN.";
    pin.value = "";
  }
}

async function handleRecover() {
  errorMsg.value = "";
  if (newPinInput.value.length < 4) {
    errorMsg.value = "New PIN must be at least 4 characters.";
    return;
  }
  const success = await vaultStore.unlockWithRecoveryKey(recoveryInput.value, newPinInput.value);
  if (success) {
    emit("unlocked");
  } else {
    errorMsg.value = "Incorrect Recovery Key.";
  }
}
</script>
