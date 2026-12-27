export type Notice = {
  id: number;
  text: string;
  subject?: string;
  failed?: boolean;
  action?: { label: string; run: () => void };
};

let list = $state.raw<Notice[]>([]);
let nextId = 0;

export const notifications = {
  get list() {
    return list;
  },
  dismiss(id: number) {
    list = list.filter((notice) => notice.id !== id);
  },
  show(notice: Omit<Notice, 'id'>) {
    const id = ++nextId;
    // Two at most: a phone has no room for a pile, and older news is stale news.
    list = [...list.slice(-1), { ...notice, id }];
    setTimeout(() => notifications.dismiss(id), notice.action || notice.failed ? 7000 : 3000);
  },
  error(text: string, subject?: string) {
    notifications.show({ text, subject, failed: true });
  },
};
