import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase";

const noteFields = "id, group_id, author_id, body, created_at, updated_at";

const createNoteSchema = z.object({
	group_id: z.string().uuid(),
	author_id: z.string().uuid(),
	body: z.string().trim().min(1),
});

function errorStatus(code?: string) {
	return code === "42501" ? 403 : 500;
}

export async function GET(req: NextRequest) {
	const supabase = createUserClient(req);

	const { data, error } = await supabase.from("notes").select(noteFields);

	if (error) {
		return NextResponse.json(
			{ error: error.message },
			{ status: errorStatus(error.code) },
		);
	}

	return NextResponse.json({ notes: data });
}

export async function POST(req: NextRequest) {
	let body: unknown;

	try {
		body = await req.json();
	} catch {
		return NextResponse.json(
			{ error: "Invalid JSON body" },
			{ status: 400 },
		);
	}

	const parsed = createNoteSchema.safeParse(body);

	if (!parsed.success) {
		return NextResponse.json(
			{
				error: "Invalid note payload",
				issues: parsed.error.flatten().fieldErrors,
			},
			{ status: 400 },
		);
	}

	const supabase = createUserClient(req);
	const { data, error } = await supabase
		.from("notes")
		.insert(parsed.data)
		.select(noteFields)
		.single();

	if (error) {
		return NextResponse.json(
			{ error: error.message },
			{ status: errorStatus(error.code) },
		);
	}

	return NextResponse.json({ note: data }, { status: 201 });
}
