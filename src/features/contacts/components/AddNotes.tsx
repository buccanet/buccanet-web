/** Who an add brought into the contacts, or why it failed. */
export const AddNotes = ({ note, error }: { note: string | null; error: string | null }) => (
  <>
    {note ? <p className="text-label text-accent-fg" role="status">{note}</p> : null}
    {error ? <p className="text-label text-danger" role="alert">{error}</p> : null}
  </>
);
