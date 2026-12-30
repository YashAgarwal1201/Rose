import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import ConfirmDialog from "@/components/ui/ConfirmDialog.vue";
import { useConfirm } from "@/composables/ui/useConfirm";
import { ref } from "vue";
import { createPinia } from "pinia";

vi.mock(import("@/composables/ui/useConfirm"), () => ({
  useConfirm: vi.fn(),
}));
vi.mock(import("@/composables/ui/useBackButtonClose"), () => ({
  useBackButtonClose: vi.fn(),
}));
vi.mock(
  import("@vueuse/integrations/useFocusTrap"),
  () =>
    ({
      useFocusTrap: () => ({ activate: vi.fn(), deactivate: vi.fn() }),
    }) as any,
);

describe("ConfirmDialog.vue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders when isOpen is true", async () => {
    expect.hasAssertions();
    const handleConfirm = vi.fn();
    const handleCancel = vi.fn();

    vi.mocked(useConfirm).mockReturnValue({
      isOpen: ref(true),
      options: ref({
        title: "Test Title",
        message: "Test Message",
        confirmLabel: "Yes",
        cancelLabel: "No",
      }),
      handleConfirm,
      handleCancel,
      confirm: vi.fn(),
    });

    const wrapper = mount(ConfirmDialog, {
      global: {
        plugins: [createPinia()],
        stubs: { Teleport: true },
      },
    });

    expect(wrapper.find("h2").text()).toBe("Test Title");
    expect(wrapper.find("p").text()).toBe("Test Message");

    const buttons = wrapper.findAll("footer button");
    expect(buttons[0]?.text()).toBe("No");
    expect(buttons[1]?.text()).toBe("Yes");
    expect(buttons[0]?.find("svg").exists()).toBe(true);
    expect(buttons[1]?.find("svg").exists()).toBe(true);

    await buttons[0]?.trigger("click");
    expect(handleCancel).toHaveBeenCalled();

    await buttons[1]?.trigger("click");
    expect(handleConfirm).toHaveBeenCalled();
  });

  it("does not render when isOpen is false", async () => {
    expect.hasAssertions();
    vi.mocked(useConfirm).mockReturnValue({
      isOpen: ref(false),
      options: ref({ title: "Test Title", message: "Test Message" }),
      handleConfirm: vi.fn(),
      handleCancel: vi.fn(),
      confirm: vi.fn(),
    });

    const wrapper = mount(ConfirmDialog, {
      global: {
        plugins: [createPinia()],
        stubs: { Teleport: true },
      },
    });

    expect(wrapper.find("h2").exists()).toBe(false);
  });
});
