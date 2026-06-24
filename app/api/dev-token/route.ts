import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const seededUsers = {
	alice: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
	bob: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
	carol: "cccccccc-cccc-cccc-cccc-cccccccccccc",
} as const;

const requestSchema = z.object({
	user: z.enum(["alice", "bob", "carol"]),
});

function base64url(value: object) {
	return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signToken(userId: string, secret: string) {
	const header = base64url({ alg: "HS256", typ: "JWT" });
	const payload = base64url({
		sub: userId,
		role: "authenticated",
		exp: Math.floor(Date.now() / 1000) + 60 * 60,
	});
	const signature = crypto
		.createHmac("sha256", secret)
		.update(`${header}.${payload}`)
		.digest("base64url");

	return `${header}.${payload}.${signature}`;
}

export async function POST(req: NextRequest) {
	if (process.env.NODE_ENV === "production") {
		return NextResponse.json({ error: "Not found" }, { status: 404 });
	}

	const secret = process.env.SUPABASE_JWT_SECRET;

	if (!secret) {
		return NextResponse.json(
			{ error: "SUPABASE_JWT_SECRET is not configured" },
			{ status: 500 },
		);
	}

	let body: unknown;

	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const parsed = requestSchema.safeParse(body);

	if (!parsed.success) {
		return NextResponse.json({ error: "Invalid user" }, { status: 400 });
	}

	return NextResponse.json({
		token: signToken(seededUsers[parsed.data.user], secret),
		userId: seededUsers[parsed.data.user],
	});
}
