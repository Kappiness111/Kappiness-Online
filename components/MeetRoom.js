"use client";
import { useState } from "react";
import Field from "@/components/Field";
import { api } from "@/lib/api";

/** Saves the Google Meet room a psychologist's sessions use. The team passes a slug. */
export default function MeetRoom({ room, slug, name, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  async function save(event) {
    event.preventDefault();
    const { url } = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setError(null);
    try {
      await api("/rooms", { body: { url, slug } });
      setEditing(false);
      onSaved();
    } catch (problem) {
      setError(problem.fields?.url ?? problem.message);
    } finally {
      setSaving(false);
    }
  }
  if (!editing && (room || name))
    return (
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0">{name && <strong className="block">{name}</strong>}{room ? <a className={`break-all ${name ? "text-ink-soft" : "font-semibold"}`} href={room} target="_blank" rel="noopener noreferrer">{room.replace("https://", "")}</a> : <span className="text-ink-soft">No room yet</span>}</p>
        <button type="button" className="link shrink-0" onClick={() => setEditing(true)}>{room ? "Change" : "Add room"}<span className="sr-only"> {name ? `for ${name}` : ""}</span></button>
      </div>
    );
  return (
    <form onSubmit={save} noValidate>
      <Field label={name ? `Meet room for ${name}` : "Your Meet room"} error={error}>
        {(p) => <div className="flex flex-wrap gap-2"><input {...p} name="url" autoFocus={editing} defaultValue={room ?? ""} placeholder="https://meet.google.com/abc-defg-hij" className="field min-w-0 flex-1 basis-52" /><button className="btn btn-primary" disabled={saving}>Save room</button>{editing && <button type="button" className="btn btn-quiet" onClick={() => { setEditing(false); setError(null); }}>Cancel</button>}</div>}
      </Field>
    </form>
  );
}
