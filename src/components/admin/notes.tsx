import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import type { Note } from "@/lib/admin/types";
import { NOTE_LIMIT } from "@/lib/admin/validation";
import { shortDateTimeLabel } from "@/lib/sacramento-time";
import { countCharacters } from "@/lib/validation/text";

type NotesProps = {
  notes: Note[];
  /** The note being written. */
  draft: string;
  onDraftChange: (draft: string) => void;
  onAdd: (text: string) => Promise<void>;
};

export function Notes({ notes, draft, onDraftChange, onAdd }: NotesProps) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const text = draft.trim();
    const input = event.currentTarget.elements.namedItem("note") as HTMLElement;
    if (!text || countCharacters(text) > NOTE_LIMIT) {
      setError(text ? "Shorten this note to save it." : "Write a note first.");
      input.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onAdd(text);
      onDraftChange("");
      input.focus();
    } catch {
      setError("Your note wasn’t saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <ul aria-live="polite" className="mb-4 flex flex-col gap-3 empty:hidden">
        {notes.map((note) => (
          <li key={`${note.author} ${note.writtenAt}`} className="rounded-xl bg-butter px-4 py-2">
            <p className="whitespace-pre-line wrap-anywhere">{note.text}</p>
            <p className="text-base">
              {note.author}, {shortDateTimeLabel(note.writtenAt)}
            </p>
          </li>
        ))}
      </ul>
      <form noValidate onSubmit={handleSubmit}>
        <TextArea
          name="note"
          label="Add a note"
          hint="Only admins see notes."
          rows={3}
          limit={NOTE_LIMIT}
          value={draft}
          error={error}
          readOnly={saving}
          onChange={(event) => onDraftChange(event.target.value)}
        />
        <Button type="submit" variant="secondary" loading={saving} className="mt-2">
          Add note
        </Button>
      </form>
    </>
  );
}
