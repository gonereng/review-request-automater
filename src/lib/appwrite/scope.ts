import { AppwriteException, ID, Query, type Models, type TablesDB } from "node-appwrite";
import type { Business } from "@/lib/intake/types";
import { businessData, rowToBusiness, type NewBusiness } from "./mappers";
import { DB_ID, TABLES } from "./server";

/** Tables whose rows belong to exactly one business via a `businessId` column. */
export type OwnedTable = typeof TABLES.reviewRequests | typeof TABLES.apiKeys | typeof TABLES.optOuts;

export class NotFoundError extends Error {}

/**
 * The only door to a business's data. Created for one business ID (from the signed-in user,
 * an API key or a system job) and impossible to point at another:
 *  - every list adds `businessId = <this business>` to the query
 *  - every create stamps `businessId`
 *  - get/update of a single row checks the row's `businessId` first
 *  - the business row itself can only be read/updated for this ID, and ownership can't change
 *
 * Because the server uses an Appwrite API key (which bypasses permissions), this class is what
 * keeps one customer from seeing another's data. A test makes sure nothing else in the app
 * queries the tables directly (see src/lib/appwrite/data-access.test.ts).
 */
export class BusinessScope {
  constructor(
    private db: TablesDB,
    readonly businessId: string,
  ) {
    if (!businessId) throw new Error("BusinessScope needs a business ID");
  }

  list(table: OwnedTable, queries: string[] = [], opts: { total?: boolean } = {}): Promise<Models.RowList<Models.DefaultRow>> {
    return this.db.listRows({
      databaseId: DB_ID,
      tableId: table,
      queries: [Query.equal("businessId", this.businessId), ...queries],
      total: opts.total ?? false,
    });
  }

  /** The row, or null if it doesn't exist or belongs to another business. */
  async get(table: OwnedTable, rowId: string): Promise<Models.DefaultRow | null> {
    try {
      const row = await this.db.getRow({ databaseId: DB_ID, tableId: table, rowId });
      return row.businessId === this.businessId ? row : null;
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 404) return null;
      throw err;
    }
  }

  create(table: OwnedTable, data: Record<string, unknown>, rowId: string = ID.unique()): Promise<Models.DefaultRow> {
    return this.db.createRow({ databaseId: DB_ID, tableId: table, rowId, data: { ...data, businessId: this.businessId } });
  }

  /** Updates a row of this business. Throws NotFoundError for missing or foreign rows. */
  async update(table: OwnedTable, rowId: string, data: Record<string, unknown>): Promise<Models.DefaultRow> {
    if ("businessId" in data) throw new Error("A row's business can't be changed");
    if (!(await this.get(table, rowId))) throw new NotFoundError(`${table}/${rowId} not found`);
    return this.db.updateRow({ databaseId: DB_ID, tableId: table, rowId, data });
  }

  /** Deletes a row of this business. Throws NotFoundError for missing or foreign rows. */
  async delete(table: OwnedTable, rowId: string): Promise<void> {
    if (!(await this.get(table, rowId))) throw new NotFoundError(`${table}/${rowId} not found`);
    try {
      await this.db.deleteRow({ databaseId: DB_ID, tableId: table, rowId });
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 404) throw new NotFoundError(`${table}/${rowId} not found`);
      throw err;
    }
  }

  /** Deletes every row of this business in a table (bulk, in batches). Returns how many were deleted. */
  async deleteAll(table: OwnedTable): Promise<number> {
    let deleted = 0;
    for (let i = 0; i < 1000; i++) {
      const res = await this.db.deleteRows({
        databaseId: DB_ID,
        tableId: table,
        queries: [Query.equal("businessId", this.businessId), Query.limit(1000)],
      });
      // Appwrite reports the deleted rows and/or their count; take whichever is larger.
      const n = Math.max(res.rows?.length ?? 0, res.total ?? 0);
      deleted += n;
      if (n === 0) return deleted;
    }
    throw new Error(`Could not delete all rows of ${table}`);
  }

  /** Deletes the business row itself. Missing is fine (already deleted). */
  async deleteBusiness(): Promise<void> {
    try {
      await this.db.deleteRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: this.businessId });
    } catch (err) {
      if (!(err instanceof AppwriteException && err.code === 404)) throw err;
    }
  }

  async getBusiness(): Promise<Business | null> {
    try {
      return rowToBusiness(await this.db.getRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: this.businessId }));
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 404) return null;
      throw err;
    }
  }

  async updateBusiness(patch: Partial<NewBusiness>): Promise<Business> {
    const data = businessData(patch);
    for (const forbidden of ["ownerUserId", "id", "$id"]) if (forbidden in data) throw new Error(`${forbidden} can't be changed here`);
    return rowToBusiness(await this.db.updateRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: this.businessId, data }));
  }
}
