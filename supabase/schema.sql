-- ============================================================
-- SCHÉMA BASE DE DONNÉES — TABELBALA OPS
-- Sonelgaz PE / DRPO / Unité Béchar / Service Tabelbala
-- ============================================================

-- ─── INTERVENTIONS ────────────────────────────────────────────
CREATE TABLE interventions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titre            TEXT,
  description      TEXT NOT NULL,
  priorite         TEXT NOT NULL DEFAULT 'moyenne'
                     CHECK (priorite IN ('faible','moyenne','urgente','critique')),
  statut           TEXT NOT NULL DEFAULT 'en_attente'
                     CHECK (statut IN ('en_attente','en_cours','suspendue','terminee')),
  equipement_id    TEXT,
  equipement_nom   TEXT,
  equipe           TEXT CHECK (equipe IN ('A','B','C')),
  demandeur        TEXT,
  duree_estimee    TEXT,
  date_prevue      DATE,
  date_debut       TIMESTAMPTZ,
  date_fin         TIMESTAMPTZ,
  notes            TEXT,
  synced           BOOLEAN DEFAULT TRUE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── AFFECTATIONS (intervenants par intervention) ─────────────
CREATE TABLE affectations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intervention_id  UUID REFERENCES interventions(id) ON DELETE CASCADE,
  personnel_id     TEXT NOT NULL,
  role_intervention TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TÂCHES (suivi quotidien/hebdo) ───────────────────────────
CREATE TABLE taches (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_id           TEXT,               -- ID de la tâche dans data.js (ex: tq001)
  titre            TEXT NOT NULL,
  type             TEXT DEFAULT 'quotidienne'
                     CHECK (type IN ('quotidienne','hebdomadaire')),
  categorie        TEXT,
  equipe           TEXT CHECK (equipe IN ('A','B','C')),
  date             DATE NOT NULL,
  statut           TEXT DEFAULT 'en_attente'
                     CHECK (statut IN ('en_attente','en_cours','terminee')),
  personnel_id     TEXT,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── HSE VALIDATIONS ──────────────────────────────────────────
CREATE TABLE hse_validations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intervention_id  UUID REFERENCES interventions(id) ON DELETE SET NULL,
  epi              JSONB DEFAULT '{}',        -- { casque: true, lunettes: true, ... }
  risques          JSONB DEFAULT '{}',        -- { electrique: true, ... }
  analyse_risque   TEXT,
  zone_securisee   BOOLEAN DEFAULT FALSE,
  validateur_id    TEXT NOT NULL,
  validateur_nom   TEXT,
  observation      TEXT,
  date             TIMESTAMPTZ DEFAULT NOW(),
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── INDEX ────────────────────────────────────────────────────
CREATE INDEX idx_interventions_statut    ON interventions(statut);
CREATE INDEX idx_interventions_priorite  ON interventions(priorite);
CREATE INDEX idx_interventions_equipe    ON interventions(equipe);
CREATE INDEX idx_interventions_created   ON interventions(created_at DESC);
CREATE INDEX idx_affectations_interv     ON affectations(intervention_id);
CREATE INDEX idx_taches_date             ON taches(date);
CREATE INDEX idx_taches_equipe           ON taches(equipe);
CREATE INDEX idx_hse_intervention        ON hse_validations(intervention_id);

-- ─── TRIGGER updated_at ───────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_interventions_updated
  BEFORE UPDATE ON interventions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_taches_updated
  BEFORE UPDATE ON taches
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── ROW LEVEL SECURITY (accès public car pas d'auth) ─────────
ALTER TABLE interventions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE affectations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE taches           ENABLE ROW LEVEL SECURITY;
ALTER TABLE hse_validations  ENABLE ROW LEVEL SECURITY;

-- Politiques permissives (accès direct, sans auth)
CREATE POLICY "public_all_interventions"   ON interventions    FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all_affectations"    ON affectations     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all_taches"          ON taches           FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_all_hse"             ON hse_validations  FOR ALL USING (true) WITH CHECK (true);
