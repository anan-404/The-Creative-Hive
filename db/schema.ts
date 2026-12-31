import {sqliteTable,text,integer} from "drizzle-orm/sqlite-core"
export const workspace=sqliteTable("workspace",{id:integer("id").primaryKey(),rev:integer("rev").notNull(),data:text("data").notNull()})
