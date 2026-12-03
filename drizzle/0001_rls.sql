-- Sécurité Supabase : Supabase expose automatiquement les tables du schéma « public »
-- via son API REST (PostgREST). L'application n'utilise pas cette API : elle se connecte
-- directement à PostgreSQL en tant que propriétaire des tables, ce qui n'est pas soumis au RLS.
-- Activer le RLS SANS AUCUNE politique bloque donc tout accès par l'API publique
-- (clés « anon » / « authenticated »), sans rien changer pour le site.
ALTER TABLE "admins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "colors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sizes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "product_variants" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "product_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;
