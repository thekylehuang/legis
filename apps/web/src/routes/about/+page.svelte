<script lang="ts">
  import { Copy } from '@lucide/svelte';
  import Button from '#lib/components/Button.svelte';
  import Kbd from '#lib/components/Kbd.svelte';
  import Title from '#lib/components/Title.svelte';
  import { API_URL, SERVER_URL } from '#lib/api/client';
  import { notifications } from '#lib/state/notifications.svelte';
  import { overlay } from '#lib/state/overlay.svelte';

  const server = SERVER_URL || window.location.origin;

  async function copy() {
    try {
      await navigator.clipboard.writeText(server);
      notifications.show({ text: 'Copied' });
    } catch {
      notifications.error('This browser only allows copying over https');
    }
  }
</script>

<Title text="About" />

<article class="max-w-[64ch] leading-relaxed">
  <!-- The name, set the way a dictionary would. -->
  <header class="mb-4">
    <h1 class="title text-[2.75rem] leading-none sm:text-[3.5rem]">legis</h1>
    <p class="mt-3 text-lead text-quiet">
      <span lang="eo">/ˈle.ɡis/</span> <i class="ml-2">verb, Esperanto</i>
    </p>
    <p class="mt-2 text-lead text-fg">
      Past tense of <i lang="eo" class="text-bright">legi</i>, “to read”. <i lang="eo">Mi legis</i>:
      I read, I was reading, I have read.
    </p>
  </header>

  <p class="mb-4">
    Legis keeps a record of what you have read. It runs on your own server, takes in the page turns,
    highlights and notes from KOReader, and sets them out as a library, a calendar and a page of stats.
  </p>

  <section class="mb-4">
    <h2 class="mb-4 border-b border-line pb-2 heading">Connect KOReader</h2>
    <ol class="list-decimal space-y-3 pl-5 marker:text-quiet">
      <li>
        <a href="{API_URL}/plugin/download" class="textlink" download>Download the plugin</a> and unzip it
        into KOReader’s <code class="text-bright">plugins</code> folder.
      </li>
      <li>
        Restart KOReader, open Legis from its menu, and give it this address:
        <span class="mt-2 flex rounded-ctl border border-line-strong">
          <code class="flex min-w-0 flex-1 items-center overflow-x-auto px-pad text-bright select-all"
            >{server}</code
          >
          <Button
            variant="subtle"
            icon
            aria-label="Copy address"
            data-tip="Copy"
            onclick={copy}
            class="rounded-l-none border-l border-line-strong"
          >
            <Copy />
          </Button>
        </span>
      </li>
      <li>Sync. It can also sync by itself whenever the reader sleeps or powers off.</li>
    </ol>
    <p class="mt-4">
      To carry your place between devices, set the same address as the custom server in KOReader’s own
      Progress sync. Each device then shows up under
      <a href="/syncs" class="textlink">progress syncs</a>.
    </p>
  </section>

  <section class="mb-4 pointer-coarse:hidden">
    <h2 class="mb-4 border-b border-line pb-2 heading">Without a mouse</h2>
    <p>
      Everything here can be reached from the keyboard.
      <button type="button" class="textlink" onclick={() => (overlay.open = 'keys')}>
        See the shortcuts
      </button>
      for whichever page you are on by pressing <Kbd keys="?" />.
    </p>
  </section>

  <footer class="border-t border-line pt-3 meta">
    Version {__APP_VERSION__}, MIT license
  </footer>
</article>
