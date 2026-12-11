import { useState, type FormEvent } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IconButton } from '@/components/ui/IconButton';
import { Modal } from '@/components/ui/Modal';
import { common } from '@/i18n/common';
import type { ChatList } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { createList, deleteList, renameList } from '../api/organize';
import { roomListStrings as t } from '../constants/roomListStrings';

const FIELD = 'h-10 min-w-0 flex-1 rounded-control border border-line bg-canvas px-3 text-label outline-none '
  + 'placeholder:text-muted focus:border-accent-fg';

interface NameFormProps {
  initial: string;
  label: string;
  action: string;
  onDone: (name: string) => Promise<unknown>;
}

/** A name field with its button, for a new list or a list renamed in place. */
const NameForm = ({ initial, label, action, onDone }: NameFormProps) => {
  const [name, setName] = useState(initial);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) {
      void onDone(name.trim()).then(() => setName(''));
    }
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        aria-label={label} placeholder={label} value={name} className={FIELD} autoFocus={initial !== ''}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" size="compact" disabled={!name.trim()}>{action}</Button>
    </form>
  );
};

const ListRow = ({ list, onDelete }: { list: ChatList; onDelete: () => void }) => {
  const session = useSession();
  const [renaming, setRenaming] = useState(false);
  if (renaming) {
    const done = (name: string) => renameList(session, list.id, name).finally(() => setRenaming(false));
    return (
      <li><NameForm initial={list.name} label={t.listName} action={common.save} onDone={done} /></li>
    );
  }
  return (
    <li className="flex min-h-11 items-center gap-1">
      <span className="min-w-0 flex-1 truncate text-body">{list.name}</span>
      <IconButton icon={Pencil} label={t.renameList(list.name)} onClick={() => setRenaming(true)} />
      <IconButton icon={Trash2} label={t.deleteList(list.name)} onClick={onDelete} />
    </li>
  );
};

/** The person's lists: create one, rename or delete each; the same lists show on all of the person's devices. */
export const ListsDialog = ({ onClose }: { onClose: () => void }) => {
  const session = useSession();
  const { lists } = useBuccanet();
  const [deleting, setDeleting] = useState<ChatList | null>(null);
  return (
    <Modal title={t.listsTitle} onClose={onClose}>
      <p className="text-label text-muted">{t.listsHint}</p>
      {lists.length === 0 ? <p className="text-label text-muted">{t.noLists}</p> : (
        <ul className="space-y-1">
          {lists.map((list) => <ListRow key={list.id} list={list} onDelete={() => setDeleting(list)} />)}
        </ul>
      )}
      <NameForm initial="" label={t.newList} action={t.addList} onDone={(name) => createList(session, name)} />
      {deleting ? (
        <ConfirmDialog
          title={t.deleteListTitle} confirmLabel={t.deleteList(deleting.name)} variant="danger"
          onConfirm={() => deleteList(session, deleting.id)} onClose={() => setDeleting(null)}
        >
          <p>{t.deleteListBody(deleting.name)}</p>
        </ConfirmDialog>
      ) : null}
    </Modal>
  );
};
