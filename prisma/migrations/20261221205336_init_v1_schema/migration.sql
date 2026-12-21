-- CreateEnum
CREATE TYPE "ClubType" AS ENUM ('INDEPENDENT', 'MULTI_SPORT', 'UNIVERSITY', 'MILITARY', 'STATE_OWNED', 'CORPORATE');

-- CreateEnum
CREATE TYPE "TeamCategory" AS ENUM ('MAIN', 'RESERVE_B', 'U20', 'U17');

-- CreateEnum
CREATE TYPE "GeoLocationType" AS ENUM ('WORLD', 'CONTINENT', 'SUBCONTINENT', 'COUNTRY', 'STATE', 'REGION', 'CITY');

-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('WORLD_BODY', 'CONFEDERATION', 'SUB_CONFEDERATION', 'NATIONAL_ASSOCIATION', 'REGIONAL_FEDERATION', 'LEAGUE_BODY');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "OAuthProvider" AS ENUM ('GOOGLE', 'GITHUB');

-- CreateEnum
CREATE TYPE "UniverseStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "stadiums" (
    "id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "geo_location_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "short_name" VARCHAR(80),
    "slug" VARCHAR(120) NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 1000,
    "has_floodlights" BOOLEAN NOT NULL DEFAULT false,
    "has_var_infrastructure" BOOLEAN NOT NULL DEFAULT false,
    "license_tier" INTEGER NOT NULL DEFAULT 1,
    "opened_year" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "stadiums_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clubs" (
    "id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "geo_location_id" UUID NOT NULL,
    "primary_organization_id" UUID NOT NULL,
    "home_stadium_id" UUID,
    "name" VARCHAR(160) NOT NULL,
    "short_name" VARCHAR(80) NOT NULL,
    "code" VARCHAR(6) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "club_type" "ClubType" NOT NULL DEFAULT 'INDEPENDENT',
    "founded_year" INTEGER,
    "primary_color" VARCHAR(7),
    "secondary_color" VARCHAR(7),
    "crest_url" TEXT,
    "base_reputation" INTEGER NOT NULL DEFAULT 50,
    "licensing_profile" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "clubs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "club_id" UUID NOT NULL,
    "category" "TeamCategory" NOT NULL,
    "custom_name" VARCHAR(160),
    "base_rating" INTEGER NOT NULL DEFAULT 50,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geo_locations" (
    "id" UUID NOT NULL,
    "parent_id" UUID,
    "universe_id" UUID,
    "name" VARCHAR(160) NOT NULL,
    "short_name" VARCHAR(80),
    "slug" VARCHAR(120) NOT NULL,
    "type" "GeoLocationType" NOT NULL,
    "iso_code" VARCHAR(16),
    "path" VARCHAR(512) NOT NULL,
    "depth" INTEGER NOT NULL DEFAULT 0,
    "is_universe_custom" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "geo_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "universe_geo_overrides" (
    "id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "geo_location_id" UUID NOT NULL,
    "override_parent_id" UUID,
    "override_name" VARCHAR(160),
    "override_type" "GeoLocationType" NOT NULL,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "universe_geo_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "parent_id" UUID,
    "geo_location_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "short_name" VARCHAR(80) NOT NULL,
    "acronym" VARCHAR(16),
    "slug" VARCHAR(120) NOT NULL,
    "type" "OrganizationType" NOT NULL,
    "path" VARCHAR(512) NOT NULL,
    "depth" INTEGER NOT NULL DEFAULT 0,
    "founded_year" INTEGER,
    "logo_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255),
    "display_name" VARCHAR(120) NOT NULL,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'VIEWER',
    "preferred_locale" VARCHAR(10) NOT NULL DEFAULT 'en',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oauth_accounts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "provider" "OAuthProvider" NOT NULL,
    "provider_account_id" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "user_agent" VARCHAR(512),
    "ip_address" VARCHAR(64),
    "expires_at" TIMESTAMPTZ NOT NULL,
    "revoked_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "universes" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "status" "UniverseStatus" NOT NULL DEFAULT 'DRAFT',
    "is_public_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "universes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stadiums_universe_id_idx" ON "stadiums"("universe_id");

-- CreateIndex
CREATE INDEX "stadiums_geo_location_id_idx" ON "stadiums"("geo_location_id");

-- CreateIndex
CREATE UNIQUE INDEX "stadiums_universe_id_slug_key" ON "stadiums"("universe_id", "slug");

-- CreateIndex
CREATE INDEX "clubs_universe_id_idx" ON "clubs"("universe_id");

-- CreateIndex
CREATE INDEX "clubs_geo_location_id_idx" ON "clubs"("geo_location_id");

-- CreateIndex
CREATE INDEX "clubs_primary_organization_id_idx" ON "clubs"("primary_organization_id");

-- CreateIndex
CREATE INDEX "clubs_home_stadium_id_idx" ON "clubs"("home_stadium_id");

-- CreateIndex
CREATE UNIQUE INDEX "clubs_universe_id_slug_key" ON "clubs"("universe_id", "slug");

-- CreateIndex
CREATE INDEX "teams_club_id_idx" ON "teams"("club_id");

-- CreateIndex
CREATE UNIQUE INDEX "teams_club_id_category_key" ON "teams"("club_id", "category");

-- CreateIndex
CREATE INDEX "geo_locations_parent_id_idx" ON "geo_locations"("parent_id");

-- CreateIndex
CREATE INDEX "geo_locations_universe_id_idx" ON "geo_locations"("universe_id");

-- CreateIndex
CREATE INDEX "geo_locations_path_idx" ON "geo_locations"("path");

-- CreateIndex
CREATE INDEX "geo_locations_type_idx" ON "geo_locations"("type");

-- CreateIndex
CREATE UNIQUE INDEX "geo_locations_universe_id_path_key" ON "geo_locations"("universe_id", "path");

-- CreateIndex
CREATE INDEX "universe_geo_overrides_universe_id_idx" ON "universe_geo_overrides"("universe_id");

-- CreateIndex
CREATE INDEX "universe_geo_overrides_geo_location_id_idx" ON "universe_geo_overrides"("geo_location_id");

-- CreateIndex
CREATE UNIQUE INDEX "universe_geo_overrides_universe_id_geo_location_id_key" ON "universe_geo_overrides"("universe_id", "geo_location_id");

-- CreateIndex
CREATE INDEX "organizations_universe_id_idx" ON "organizations"("universe_id");

-- CreateIndex
CREATE INDEX "organizations_parent_id_idx" ON "organizations"("parent_id");

-- CreateIndex
CREATE INDEX "organizations_geo_location_id_idx" ON "organizations"("geo_location_id");

-- CreateIndex
CREATE INDEX "organizations_path_idx" ON "organizations"("path");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_universe_id_slug_key" ON "organizations"("universe_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_universe_id_path_key" ON "organizations"("universe_id", "path");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "oauth_accounts_user_id_idx" ON "oauth_accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "oauth_accounts_provider_provider_account_id_key" ON "oauth_accounts"("provider", "provider_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "universes_slug_key" ON "universes"("slug");

-- CreateIndex
CREATE INDEX "universes_owner_id_idx" ON "universes"("owner_id");

-- CreateIndex
CREATE INDEX "universes_status_idx" ON "universes"("status");

-- AddForeignKey
ALTER TABLE "stadiums" ADD CONSTRAINT "stadiums_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stadiums" ADD CONSTRAINT "stadiums_geo_location_id_fkey" FOREIGN KEY ("geo_location_id") REFERENCES "geo_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_geo_location_id_fkey" FOREIGN KEY ("geo_location_id") REFERENCES "geo_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_primary_organization_id_fkey" FOREIGN KEY ("primary_organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_home_stadium_id_fkey" FOREIGN KEY ("home_stadium_id") REFERENCES "stadiums"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geo_locations" ADD CONSTRAINT "geo_locations_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "geo_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geo_locations" ADD CONSTRAINT "geo_locations_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universe_geo_overrides" ADD CONSTRAINT "universe_geo_overrides_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universe_geo_overrides" ADD CONSTRAINT "universe_geo_overrides_geo_location_id_fkey" FOREIGN KEY ("geo_location_id") REFERENCES "geo_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universe_geo_overrides" ADD CONSTRAINT "universe_geo_overrides_override_parent_id_fkey" FOREIGN KEY ("override_parent_id") REFERENCES "geo_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_geo_location_id_fkey" FOREIGN KEY ("geo_location_id") REFERENCES "geo_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oauth_accounts" ADD CONSTRAINT "oauth_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universes" ADD CONSTRAINT "universes_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Enforce unique materialized paths for global (non-universe-custom) geo locations
CREATE UNIQUE INDEX "geo_locations_global_path_key"
  ON "geo_locations" ("path")
  WHERE "universe_id" IS NULL;