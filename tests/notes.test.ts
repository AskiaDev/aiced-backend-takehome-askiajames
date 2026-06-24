import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asOwner, asUser, pool, ACME, GLOBEX, ALICE, BOB, CAROL } from "./helpers";

describe("notes", () => {
  beforeAll(async () => {
    await asOwner("delete from notes");
    await asOwner(
      `
        insert into notes (group_id, author_id, body)
        values
          ($1, $2, 'Acme private note'),
          ($3, $4, 'Globex private note')
      `,
      [ACME, ALICE, GLOBEX, BOB],
    );
  });

  afterAll(async () => {
    await asOwner("delete from notes").catch(() => {});
    await pool.end();
  });

  it("shows members only notes from their groups", async () => {
    const aliceRows = await asUser(
      ALICE,
      async (q) => (await q("select group_id, body from notes order by body")).rows,
    );
    const bobRows = await asUser(
      BOB,
      async (q) => (await q("select group_id, body from notes order by body")).rows,
    );
    const carolRows = await asUser(
      CAROL,
      async (q) => (await q("select group_id, body from notes order by body")).rows,
    );

    expect(aliceRows).toEqual([{ group_id: ACME, body: "Acme private note" }]);
    expect(bobRows).toEqual([{ group_id: GLOBEX, body: "Globex private note" }]);
    expect(carolRows).toEqual([
      { group_id: ACME, body: "Acme private note" },
      { group_id: GLOBEX, body: "Globex private note" },
    ]);
  });

  it("lets members insert notes for their own group", async () => {
    const rows = await asUser(
      ALICE,
      async (q) =>
        (
          await q(
            `
              insert into notes (group_id, author_id, body)
              values ($1, $2, 'Alice draft')
              returning group_id, author_id, body
            `,
            [ACME, ALICE],
          )
        ).rows,
    );

    expect(rows).toEqual([{ group_id: ACME, author_id: ALICE, body: "Alice draft" }]);
  });

  it("blocks inserts into groups the user does not belong to", async () => {
    await expect(
      asUser(ALICE, async (q) =>
        q(
          `
            insert into notes (group_id, author_id, body)
            values ($1, $2, 'Bad tenant')
          `,
          [GLOBEX, ALICE],
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it("blocks author forgery", async () => {
    await expect(
      asUser(ALICE, async (q) =>
        q(
          `
            insert into notes (group_id, author_id, body)
            values ($1, $2, 'Forged author')
          `,
          [ACME, BOB],
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });
});
