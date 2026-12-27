<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import Button from '#lib/components/Button.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SegmentedControl from '#lib/components/SegmentedControl.svelte';
  import Select from '#lib/components/Select.svelte';
  import SettingRow from '#lib/components/SettingRow.svelte';
  import Switch from '#lib/components/Switch.svelte';
  import {
    libraryPrefs,
    SORT_OPTIONS,
    type LibrarySort,
    type LibraryView,
  } from '#lib/state/library-prefs.svelte';
  import { notifications } from '#lib/state/notifications.svelte';
  import { uiPrefs } from '#lib/state/ui-prefs.svelte';

  let picker: HTMLInputElement;

  async function changeAvatar(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    await uiPrefs
      .uploadAvatar(file)
      .catch(() => notifications.error('Couldn’t use that image. Try a JPEG or PNG.'));
    input.value = '';
  }

  const removeAvatar = () =>
    uiPrefs.clearAvatar().catch(() => notifications.error('Couldn’t remove the picture'));
</script>

<PageHeader title="Settings" />

<div class="max-w-2xl pt-2">
  <section class="mb-8">
    <h2 class="mb-1 border-b border-line pb-2 heading">Appearance</h2>
    <div class="divide-y divide-rule">
      <SettingRow label="Theme">
        <SegmentedControl
          label="Theme"
          value={uiPrefs.theme}
          onchange={uiPrefs.setTheme}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
            { value: 'system', label: 'System' },
          ]}
        />
      </SettingRow>
      <SettingRow label="Picture" >
        <input
          bind:this={picker}
          type="file"
          accept="image/*"
          hidden
          onchange={changeAvatar}
        />
        {#if uiPrefs.hasAvatar}
          <img
            src={uiPrefs.avatarUrl}
            alt="Your profile"
            class="size-ctl rounded-ctl border border-line-strong object-cover"
          />
          <Button variant="subtle" onclick={removeAvatar}>Remove</Button>
        {/if}
        <Button onclick={() => picker.click()}>{uiPrefs.hasAvatar ? 'Change' : 'Upload'}</Button>
      </SettingRow>
    </div>
  </section>

  <section>
    <h2 class="mb-1 border-b border-line pb-2 heading">Library</h2>
    <div class="divide-y divide-rule">
      <SettingRow label="Show books as">
        <SegmentedControl
          label="Show books as"
          value={libraryPrefs.view}
          onchange={(view: LibraryView) => (libraryPrefs.view = view)}
          options={[
            { value: 'table', label: 'List' },
            { value: 'cards', label: 'Covers' },
          ]}
        />
      </SettingRow>
      <SettingRow label="Sort by">
        <Select
          label="Sort by"
          class="w-40"
          value={libraryPrefs.sort.key}
          options={SORT_OPTIONS}
          onchange={(key) => libraryPrefs.sortBy(key)}
        />
      </SettingRow>
      <SettingRow label="Order">
        <SegmentedControl
          label="Order"
          value={libraryPrefs.sort.direction}
          onchange={(direction: LibrarySort['direction']) =>
            (libraryPrefs.sort = { ...libraryPrefs.sort, direction })}
          options={[
            { value: 'asc', label: 'Ascending' },
            { value: 'desc', label: 'Descending' },
          ]}
        />
      </SettingRow>
      <SettingRow label="Show hidden books">
        <Switch
          label="Show hidden books"
          checked={libraryPrefs.showHidden}
          onchange={(shown) => (libraryPrefs.showHidden = shown)}
        />
      </SettingRow>
    </div>
  </section>

  <p class="mt-6 meta max-sm:hidden">Everything but the picture is saved in this browser.</p>
  <a
    href="/about"
    class="flex items-center justify-between border-t border-rule py-4 text-bright sm:hidden"
  >
    About Legis <ChevronRight size={16} class="mr-3 text-quiet" />
  </a>
</div>
