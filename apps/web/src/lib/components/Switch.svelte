<script lang="ts">
  let {
    checked,
    label,
    onchange,
  }: { checked: boolean; label: string; onchange: (checked: boolean) => void } = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={label}
  onclick={() => onchange(!checked)}
  class="group inline-flex h-ctl items-center"
>
  <span
    class="flex h-5 w-9 rounded-ctl border border-line-strong p-0.5 group-hover:border-fg group-aria-checked:border-fg group-aria-checked:bg-fg"
  >
    <span
      class="w-3.5 rounded-mark bg-quiet transition-transform duration-100 group-aria-checked:translate-x-4 group-aria-checked:bg-black"
    ></span>
  </span>
</button>
