import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/* ─── Administration ─────────────────────────────────────────────── */

export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  createdAt: createdAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 du jeton envoyé dans le cookie (le jeton brut n'est jamais stocké). */
    id: text("id").primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_admin_idx").on(t.adminId)],
);

/* ─── Catalogue ──────────────────────────────────────────────────── */

export const productStatus = pgEnum("product_status", ["draft", "active", "archived"]);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    /** Prix en centimes de dollar (2500 = 25 $). */
    priceCents: integer("price_cents").notNull(),
    status: productStatus("status").notNull().default("draft"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("products_price_positive", sql`${t.priceCents} >= 0`),
    index("products_status_idx").on(t.status),
  ],
);

export const colors = pgTable("colors", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  /** Couleur de la pastille, format #RRGGBB. */
  hex: text("hex").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const sizes = pgTable("sizes", {
  id: uuid("id").primaryKey().defaultRandom(),
  label: text("label").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    colorId: uuid("color_id")
      .notNull()
      .references(() => colors.id, { onDelete: "restrict" }),
    sizeId: uuid("size_id")
      .notNull()
      .references(() => sizes.id, { onDelete: "restrict" }),
    stock: integer("stock").notNull().default(0),
  },
  (t) => [
    unique("variants_product_color_size_uq").on(t.productId, t.colorId, t.sizeId),
    check("variants_stock_non_negative", sql`${t.stock} >= 0`),
    index("variants_product_idx").on(t.productId),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Facultatif : photo propre à une couleur (sinon commune à toutes). */
    colorId: uuid("color_id").references(() => colors.id, { onDelete: "set null" }),
    /** Clé dans le stockage ; l'URL publique est calculée par lib/storage. */
    storageKey: text("storage_key").notNull(),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("images_product_idx").on(t.productId)],
);

/* ─── Paramètres (ligne unique) ──────────────────────────────────── */

export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    shopName: text("shop_name").notNull().default("KOPNOSTOP"),
    /** Numéro WhatsApp au format international, chiffres uniquement (ex. 243812345678). */
    whatsappNumber: text("whatsapp_number").notNull().default(""),
    instagramHandle: text("instagram_handle").notNull().default(""),
    tagline: text("tagline").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("settings_singleton", sql`${t.id} = 1`)],
);

/* ─── Relations ──────────────────────────────────────────────────── */

export const productsRelations = relations(products, ({ many }) => ({
  variants: many(productVariants),
  images: many(productImages),
}));

export const variantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
  color: one(colors, { fields: [productVariants.colorId], references: [colors.id] }),
  size: one(sizes, { fields: [productVariants.sizeId], references: [sizes.id] }),
}));

export const imagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
  color: one(colors, { fields: [productImages.colorId], references: [colors.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  admin: one(admins, { fields: [sessions.adminId], references: [admins.id] }),
}));

export type ProductStatus = (typeof productStatus.enumValues)[number];
