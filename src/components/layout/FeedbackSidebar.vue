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
    enter-active-class="transition-transform duration-300 ease-[var(--ease-m3-emphasized-decel)] motion-reduce:transition-none"
    enter-from-class="translate-x-full"
    enter-to-class="translate-x-0"
    leave-active-class="transition-transform duration-200 ease-[var(--ease-m3-emphasized-accel)] motion-reduce:transition-none"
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
      class="fixed top-0 right-0 h-full z-50 w-full max-w-md md:rounded-l-3xl bg-rose-bg shadow-2xl flex flex-col"
    >
      <div class="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
        <h3 id="feedback-sidebar-title" class="text-xl font-semibold text-rose-text">
          Let's connect
        </h3>
        <button
          class="p-2 hover:bg-rose-surface-overlay active:bg-rose-surface-overlay rounded-full transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
          @click="close"
          aria-label="Close sidebar"
        >
          <XIcon class="w-5 h-5 text-rose-text" />
        </button>
      </div>

      <div class="grow overflow-y-auto px-5 pb-6">
        <form id="feedback-form" @submit.prevent="submit" class="flex flex-col gap-5">
          <div class="rounded-2xl bg-rose-surface p-5 flex flex-col gap-5">
            <!-- Category Selector -->
            <fieldset>
              <legend
                class="block text-xs font-semibold uppercase tracking-wider text-rose-primary mb-2.5"
              >
                Category
              </legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="cat in categories"
                  :key="cat.id"
                  type="button"
                  :aria-pressed="category === cat.id"
                  class="min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-colors active:scale-95"
                  :class="
                    category === cat.id
                      ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                      : 'bg-rose-surface-alt text-rose-text-muted hover:bg-rose-surface-overlay hover:text-rose-text'
                  "
                  @click="category = cat.id"
                >
                  <component :is="cat.icon" class="w-4 h-4 shrink-0" aria-hidden="true" />
                  {{ cat.label }}
                </button>
              </div>
            </fieldset>

            <!-- Name Field -->
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-rose-text flex items-center gap-2">
                <UserIcon class="w-4 h-4 text-rose-text-muted" />
                Name <span class="text-rose-primary">*</span>
              </label>
              <input
                v-model="name"
                type="text"
                placeholder="e.g. Boba Fett"
                class="w-full bg-rose-surface-alt border rounded-xl px-4 py-3 text-sm text-rose-text placeholder-rose-text-muted/60 focus:outline-none focus:bg-rose-surface focus-visible:ring-2 focus-visible:ring-rose-primary/30 transition-colors"
                :class="
                  nameError ? 'border-rose-error' : 'border-transparent focus:border-rose-primary'
                "
              />
              <span v-if="nameError" class="text-xs text-rose-error">{{ nameError }}</span>
            </div>

            <!-- Email Field -->
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-rose-text flex items-center gap-2">
                <MailIcon class="w-4 h-4 text-rose-text-muted" />
                Email Address <span class="text-rose-primary">*</span>
              </label>
              <input
                v-model="email"
                type="email"
                placeholder="e.g. boba.fett@bountyhunter.com"
                class="w-full bg-rose-surface-alt border rounded-xl px-4 py-3 text-sm text-rose-text placeholder-rose-text-muted/60 focus:outline-none focus:bg-rose-surface focus-visible:ring-2 focus-visible:ring-rose-primary/30 transition-colors"
                :class="
                  emailError ? 'border-rose-error' : 'border-transparent focus:border-rose-primary'
                "
              />
              <span v-if="emailError" class="text-xs text-rose-error">{{ emailError }}</span>
            </div>

            <!-- Message Field -->
            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-rose-text flex items-center gap-2">
                <PencilIcon class="w-4 h-4 text-rose-text-muted" />
                Message <span class="text-rose-primary">*</span>
              </label>
              <textarea
                v-model="message"
                placeholder="e.g. Jabba ruled with fear. I intend to rule with respect."
                rows="5"
                class="w-full bg-rose-surface-alt border rounded-xl px-4 py-3 text-sm text-rose-text placeholder-rose-text-muted/60 focus:outline-none focus:bg-rose-surface focus-visible:ring-2 focus-visible:ring-rose-primary/30 transition-colors resize-none"
                :class="
                  messageError
                    ? 'border-rose-error'
                    : 'border-transparent focus:border-rose-primary'
                "
              ></textarea>
              <span v-if="messageError" class="text-xs text-rose-error">{{ messageError }}</span>
            </div>
          </div>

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
        </form>
      </div>

      <!-- Sticky Footer Actions -->
      <div class="px-5 py-4 border-t border-rose-border/40 grid grid-cols-2 gap-3 shrink-0">
        <button
          type="button"
          @click="close"
          class="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-rose-secondary-container text-rose-on-secondary-container text-sm font-medium hover:opacity-90 active:scale-95 transition-all"
        >
          <X class="w-4 h-4" />
          Cancel
        </button>
        <button
          type="submit"
          form="feedback-form"
          :disabled="isSubmitting"
          class="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-rose-primary text-rose-on-primary text-sm font-medium hover:bg-rose-primary-hover active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <LoaderIcon v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <SendIcon v-else class="w-4 h-4" />
          {{ isSubmitting ? "Sending…" : "Send Message" }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import {
  BugIcon,
  LightbulbIcon,
  LoaderIcon,
  MailIcon,
  MessageSquareHeartIcon,
  PencilIcon,
  SendIcon,
  UserIcon,
  X,
  XIcon,
} from "@lucide/vue";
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
const { activate, deactivate } = useFocusTrap(sidebarRef, {
  escapeDeactivates: false,
  allowOutsideClick: true,
});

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

const categories = [
  { id: "bug", label: "Bug", icon: BugIcon },
  { id: "feature", label: "Feature", icon: LightbulbIcon },
  { id: "general", label: "General", icon: MessageSquareHeartIcon },
] as const;

type FeedbackCategory = (typeof categories)[number]["id"];

const schema = toTypedSchema(
  z.object({
    category: z.enum(["bug", "feature", "general"]),
    name: z.string().min(1, "Name is required"),
    email: z.string().min(1, "Email is required").email("Invalid email address"),
    message: z.string().min(1, "Message is required"),
  }),
);

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: schema,
  initialValues: {
    category: "general" as FeedbackCategory,
    name: "",
    email: "",
    message: "",
  },
});

const { value: category } = useField<FeedbackCategory>("category");
const { value: name, errorMessage: nameError } = useField<string>("name");
const { value: email, errorMessage: emailError } = useField<string>("email");
const { value: message, errorMessage: messageError } = useField<string>("message");

const { showToast } = useToast();

function openMailtoFallback(values: {
  category: FeedbackCategory;
  name: string;
  email: string;
  message: string;
}) {
  const targetEmail = import.meta.env.VITE_FEEDBACK_EMAIL;
  const subject = encodeURIComponent(
    `Rose Journal App Feedback [${values.category}] from ${values.name}`,
  );
  const body = encodeURIComponent(
    `Name: ${values.name}\nEmail: ${values.email}\nCategory: ${values.category}\n\nMessage:\n${values.message}`,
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
        category: values.category,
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
