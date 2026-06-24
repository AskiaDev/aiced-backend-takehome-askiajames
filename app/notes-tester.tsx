"use client";

import { FormEvent, useMemo, useState } from "react";

type SeededUser = "alice" | "bob" | "carol";
type SeededGroup = "acme" | "globex";

type Note = {
	id: string;
	group_id: string;
	author_id: string;
	body: string;
	created_at: string;
	updated_at: string;
};

const users: Record<SeededUser, { id: string; label: string }> = {
	alice: {
		id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
		label: "Alice / Acme",
	},
	bob: {
		id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
		label: "Bob / Globex",
	},
	carol: {
		id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
		label: "Carol / both",
	},
};

const groups: Record<SeededGroup, { id: string; label: string }> = {
	acme: {
		id: "11111111-1111-1111-1111-111111111111",
		label: "Acme",
	},
	globex: {
		id: "22222222-2222-2222-2222-222222222222",
		label: "Globex",
	},
};

async function parseJson(response: Response) {
	const json = await response.json().catch(() => ({}));

	if (!response.ok) {
		const message = typeof json.error === "string" ? json.error : "Request failed";
		throw new Error(message);
	}

	return json;
}

export function NotesTester() {
	const [selectedUser, setSelectedUser] = useState<SeededUser>("alice");
	const [selectedGroup, setSelectedGroup] = useState<SeededGroup>("acme");
	const [body, setBody] = useState("UI smoke note");
	const [notes, setNotes] = useState<Note[]>([]);
	const [status, setStatus] = useState("Ready");
	const [isBusy, setIsBusy] = useState(false);

	const selectedUserId = users[selectedUser].id;

	const selectedGroupId = useMemo(() => groups[selectedGroup].id, [selectedGroup]);

	async function authHeaders() {
		const response = await fetch("/api/dev-token", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ user: selectedUser }),
		});
		const { token } = await parseJson(response);

		return {
			authorization: `Bearer ${token}`,
			"content-type": "application/json",
		};
	}

	async function loadNotes() {
		setIsBusy(true);
		setStatus("Loading notes");

		try {
			const response = await fetch("/api/notes", {
				headers: await authHeaders(),
			});
			const json = await parseJson(response);
			setNotes(json.notes ?? []);
			setStatus(`Loaded ${(json.notes ?? []).length} note(s)`);
		} catch (error) {
			setStatus(error instanceof Error ? error.message : "Could not load notes");
		} finally {
			setIsBusy(false);
		}
	}

	async function createNote(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setIsBusy(true);
		setStatus("Creating note");

		try {
			const response = await fetch("/api/notes", {
				method: "POST",
				headers: await authHeaders(),
				body: JSON.stringify({
					group_id: selectedGroupId,
					author_id: selectedUserId,
					body,
				}),
			});
			await parseJson(response);
			setBody("");
			setStatus("Note created");
			await loadNotes();
		} catch (error) {
			setStatus(error instanceof Error ? error.message : "Could not create note");
			setIsBusy(false);
		}
	}

	return (
		<main className="shell">
			<section className="header">
				<h1>Tenant Notes</h1>
				<p data-testid="status">{status}</p>
			</section>

			<form className="panel" onSubmit={createNote}>
				<div className="fieldGrid">
					<label>
						User
						<select
							value={selectedUser}
							onChange={(event) => setSelectedUser(event.target.value as SeededUser)}
						>
							{Object.entries(users).map(([value, user]) => (
								<option key={value} value={value}>
									{user.label}
								</option>
							))}
						</select>
					</label>

					<label>
						Group
						<select
							value={selectedGroup}
							onChange={(event) =>
								setSelectedGroup(event.target.value as SeededGroup)
							}
						>
							{Object.entries(groups).map(([value, group]) => (
								<option key={value} value={value}>
									{group.label}
								</option>
							))}
						</select>
					</label>
				</div>

				<label>
					Body
					<textarea
						value={body}
						onChange={(event) => setBody(event.target.value)}
						rows={4}
						placeholder="Note body"
					/>
				</label>

				<div className="actions">
					<button type="submit" disabled={isBusy || body.trim().length === 0}>
						Create note
					</button>
					<button type="button" disabled={isBusy} onClick={loadNotes}>
						Load visible notes
					</button>
				</div>
			</form>

			<section className="notes" aria-label="Visible notes">
				{notes.length === 0 ? (
					<p className="empty">No visible notes</p>
				) : (
					<ul>
						{notes.map((note) => (
							<li key={note.id}>
								<strong>
									{note.group_id === groups.acme.id ? "Acme" : "Globex"}
								</strong>
								<span>{note.body}</span>
							</li>
						))}
					</ul>
				)}
			</section>
		</main>
	);
}
