// src/__tests__/components/workspace/VaultLockedPlaceholder.component.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import VaultLockedPlaceholder from "@/components/workspace/VaultLockedPlaceholder.vue";
import { useVaultStore } from "@/stores/vault";

describe("VaultLockedPlaceholder.vue", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("renders the locked state message and PIN input form", () => {
    const wrapper = mount(VaultLockedPlaceholder);

    expect(wrapper.text()).toContain("Item is in your Secure Vault");
    expect(wrapper.find("input[type='password']").exists()).toBe(true);
    expect(wrapper.find("button[type='submit']").exists()).toBe(true);
  });

  it("shows error message when unlockVault fails", async () => {
    const vaultStore = useVaultStore();
    vi.spyOn(vaultStore, "unlockVault").mockResolvedValue(false);

    const wrapper = mount(VaultLockedPlaceholder);
    await wrapper.find("input[type='password']").setValue("wrong-pin");
    await wrapper.find("form").trigger("submit.prevent");

    expect(vaultStore.unlockVault).toHaveBeenCalledWith("wrong-pin");
    expect(wrapper.text()).toContain("Incorrect PIN. Please try again.");
    expect(wrapper.emitted("unlocked")).toBeUndefined();
  });

  it("emits unlocked event when unlockVault succeeds", async () => {
    const vaultStore = useVaultStore();
    vi.spyOn(vaultStore, "unlockVault").mockResolvedValue(true);

    const wrapper = mount(VaultLockedPlaceholder);
    await wrapper.find("input[type='password']").setValue("correct-pin");
    await wrapper.find("form").trigger("submit.prevent");

    expect(vaultStore.unlockVault).toHaveBeenCalledWith("correct-pin");
    expect(wrapper.emitted("unlocked")).toBeDefined();
  });
});
