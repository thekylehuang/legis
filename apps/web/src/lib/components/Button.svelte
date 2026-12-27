<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let {
    variant = 'default',
    icon = false,
    class: className,
    children,
    ...rest
  }: HTMLButtonAttributes & {
    variant?: 'default' | 'filled' | 'danger' | 'subtle';
    icon?: boolean;
  } = $props();

  const variants = {
    default: 'border border-line-strong hover:border-fg hover:text-bright',
    filled: 'border border-fg bg-fg text-black hover:border-bright hover:bg-bright',
    danger: 'border border-danger-line text-danger hover:border-danger hover:bg-danger-bg',
    subtle: 'text-quiet hover:text-bright',
  };
</script>

<button
  type="button"
  {...rest}
  class={[
    'ctl',
    icon ? 'w-ctl' : 'px-pad',
    variants[variant],
    className,
  ]}
>
  {@render children?.()}
</button>
