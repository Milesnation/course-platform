DROP INDEX "courses_polar_product_id_uidx";--> statement-breakpoint
CREATE INDEX "courses_polar_product_id_idx" ON "courses" USING btree ("polar_product_id");