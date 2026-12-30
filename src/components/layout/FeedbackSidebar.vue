<template>
  <Transition
    enter-active-class="transition-opacity duration-300"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-300"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="isOpen"
      class="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
      @click="closeOnBackdrop && close()"
      aria-hidden="true"
    ></div>
  </Transition>

  <Transition
    enter-active-class="transition-transform duration-300 ease-in-out"
    enter-from-class="translate-x-full"
    enter-to-class="translate-x-0"
    leave-active-class="transition-transform duration-300 ease-in-out"
    leave-from-class="translate-x-0"
    leave-to-class="translate-x-full"
  >
    <div
      v-if="isOpen"
      ref="sidebarRef"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-sidebar-title"
      @keydown.escape="close"
      class="fixed top-0 right-0 h-full z-50 w-full max-w-3xl rounded-none md:rounded-l-xl! bg-rose-bg shadow-2xl flex flex-col border-l border-rose-border"
    >
      <div class="flex items-center justify-between p-5 shrink-0">
        <h3
          id="feedback-sidebar-title"
          class="text-lg sm:text-xl md:text-2xl font-semibold text-rose-text"
        >
          Let's connect
        </h3>
        <button
          class="p-2 hover:bg-rose-surface-alt rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-rose-primary"
          @click="close"
          aria-label="Close sidebar"
        >
          <XIcon class="w-5 h-5 text-rose-text" />
        </button>
      </div>

      <div class="grow overflow-y-auto px-5 pb-5">
        <div class="p-4 rounded-xl bg-rose-surface-alt border border-rose-border overflow-hidden">
          <form @submit.prevent="submit" class="flex flex-col gap-6">
            <!-- Name Field -->
            <div class="flex flex-col gap-2">
              <label class="text-lg font-semibold text-rose-text flex items-center gap-2">
                <UserIcon class="w-4 h-4 text-rose-text-muted" />
                Name <span class="text-rose-primary">*</span>
              </label>
              <input
                v-model="name"
                type="text"
                placeholder="e.g. Boba Fett"
                class="w-full bg-rose-surface border rounded-xl px-4 py-3 text-rose-text placeholder-rose-text-muted/50 focus:outline-none focus:ring-2 focus:ring-rose-primary focus:border-rose-primary transition-all"
                :class="nameError ? 'border-red-500' : 'border-rose-border'"
              />
              <span v-if="nameError" class="text-xs text-red-500">{{ nameError }}</span>
            </div>
            <div class="divider" />
            <!-- Email Field -->
            <div class="flex flex-col gap-2">
              <label class="text-lg font-semibold text-rose-text flex items-center gap-2">
                <MailIcon class="w-4 h-4 text-rose-text-muted" />
                Email Address <span class="text-rose-primary">*</span>
              </label>
              <input
                v-model="email"
                type="email"
                placeholder="e.g. boba.fett@bountyhunter.com"
                class="w-full bg-rose-surface border rounded-xl px-4 py-3 text-rose-text placeholder-rose-text-muted/50 focus:outline-none focus:ring-2 focus:ring-rose-primary focus:border-rose-primary transition-all"
                :class="emailError ? 'border-red-500' : 'border-rose-border'"
              />
              <span v-if="emailError" class="text-xs text-red-500">{{ emailError }}</span>
            </div>
            <div class="divider" />
            <!-- Message Field -->
            <div class="flex flex-col gap-2">
              <label class="text-lg font-semibold text-rose-text flex items-center gap-2">
                <PencilIcon class="w-4 h-4 text-rose-text-muted" />
                Message <span class="text-rose-primary">*</span>
              </label>
              <textarea
                v-model="message"
                placeholder="e.g. Jabba ruled with fear. I intend to rule with respect."
                rows="5"
                class="w-full bg-rose-surface border rounded-xl px-4 py-3 text-rose-text placeholder-rose-text-muted/50 focus:outline-none focus:ring-2 focus:ring-rose-primary focus:border-rose-primary transition-all resize-none"
                :class="messageError ? 'border-red-500' : 'border-rose-border'"
              ></textarea>
              <span v-if="messageError" class="text-xs text-red-500">{{ messageError }}</span>
            </div>

            <div class="divider" />

            <!-- Decoy fields positioned off-screen (avoid display:none which bots detect) -->
            <div
              class="absolute left-[-9999px] top-[-9999px] h-0 w-0 opacity-0 overflow-hidden pointer-events-none"
              aria-hidden="true"
            >
              <label for="referral-source">How did you hear about us?</label>
              <input
                id="referral-source"
                name="referral_source"
                v-model="referralSource"
                type="text"
                tabindex="-1"
                autocomplete="new-password"
              />
              <label for="subscribe-updates">Receive product updates</label>
              <input
                id="subscribe-updates"
                name="subscribe_updates"
                v-model="subscribeUpdates"
                type="checkbox"
                tabindex="-1"
              />
            </div>

            <!-- Actions -->
            <div class="gap-3 grid grid-cols-2">
              <button
                type="button"
                @click="close"
                class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-rose-border bg-transparent text-rose-text font-medium hover:bg-rose-surface-alt transition-colors focus:outline-none focus:ring-2 focus:ring-rose-primary"
              >
                <X class="w-4 h-4" />
                Cancel
              </button>
              <button
                type="submit"
                :disabled="isSubmitting"
                class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-primary text-white font-medium hover:bg-rose-primary-hover transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-primary disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <LoaderIcon v-if="isSubmitting" class="w-4 h-4 animate-spin" />
                <SendIcon v-else class="w-4 h-4" />
                Send Message
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { LoaderIcon, MailIcon, PencilIcon, SendIcon, UserIcon, X, XIcon } from "@lucide/vue";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import { useSettingsStore } from "@/stores/settings";

const closeOnBackdrop = computed(() => {
  try {
    return useSettingsStore().closeModalOnBackdrop;
  } catch {
    return true;
  }
});
import { z } from "zod";
import { useField, useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { useToast } from "@/composables/ui/useToast.ts";

const { isOpen } = defineProps<{ isOpen: boolean }>();
const emit = defineEmits<{ close: []; cancel: [] }>();

const sidebarRef = ref<HTMLElement | null>(null);
const referralSource = ref("");
const subscribeUpdates = ref(false);
const openedAt = ref<number>(0);
const { activate, deactivate } = useFocusTrap(sidebarRef, { escapeDeactivates: false });

const RATE_LIMIT_KEY = "rose_feedback_submissions";
const RATE_LIMIT_MAX = 3;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MIN_SUBMIT_TIME_MS = 1500; // 1.5 seconds

function getRecentSubmissions(): number[] {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as number[];
    const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
    return parsed.filter((ts) => typeof ts === "number" && ts > cutoff);
  } catch {
    return [];
  }
}

function recordSubmission() {
  try {
    const recent = getRecentSubmissions();
    recent.push(Date.now());
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage errors
  }
}

watch(
  () => isOpen,
  (val) => {
    if (val) {
      openedAt.value = Date.now();
      referralSource.value = "";
      subscribeUpdates.value = false;
      nextTick().then(() => activate());
    } else {
      deactivate();
      resetForm();
    }
  },
);

const schema = toTypedSchema(
  z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().min(1, "Email is required").email("Invalid email address"),
    message: z.string().min(1, "Message is required"),
  }),
);

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: schema,
  initialValues: {
    name: "",
    email: "",
    message: "",
  },
});

const { value: name, errorMessage: nameError } = useField<string>("name");
const { value: email, errorMessage: emailError } = useField<string>("email");
const { value: message, errorMessage: messageError } = useField<string>("message");

const { showToast } = useToast();

function openMailtoFallback(values: { name: string; email: string; message: string }) {
  const targetEmail = import.meta.env.VITE_FEEDBACK_EMAIL;
  const subject = encodeURIComponent(`Rose Journal App Feedback from ${values.name}`);
  const body = encodeURIComponent(
    `Name: ${values.name}\nEmail: ${values.email}\n\nMessage:\n${values.message}`,
  );
  globalThis.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
}

const submit = handleSubmit(async (values) => {
  // Honeypot & timing check: silently succeed for bots without hitting API
  if (
    referralSource.value.trim() !== "" ||
    subscribeUpdates.value ||
    Date.now() - openedAt.value < MIN_SUBMIT_TIME_MS
  ) {
    showToast("Feedback sent! Thank you.", "success");
    emit("close");
    return;
  }

  // Client-side rate limiting
  const recentSubmissions = getRecentSubmissions();
  if (recentSubmissions.length >= RATE_LIMIT_MAX) {
    showToast("Too many feedback requests. Please try again later.", "warning");
    return;
  }

  try {
    const apiUrl = import.meta.env.VITE_FEEDBACK_API_URL;
    if (!apiUrl) {
      throw new Error("VITE_FEEDBACK_API_URL is not configured");
    }

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        email: values.email,
        message: values.message,
      }),
    });

    if (!response.ok) {
      throw new Error(`Feedback API responded with status ${response.status}`);
    }

    recordSubmission();
    showToast("Feedback sent! Thank you.", "success");
    emit("close");
  } catch (error) {
    console.error("Failed to submit feedback:", error);
    showToast("Failed to send feedback. Opening your email app instead.", "error");
    openMailtoFallback(values);
    emit("close");
  }
});

function close() {
  emit("cancel");
}
</script>
