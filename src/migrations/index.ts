import * as migration_20260226_161331_baseline from "./20260226_161331_baseline";
import * as migration_20260422_183456 from "./20260422_183456";
import * as migration_20261002_140539_payload_3_90_upgrade from "./20261002_140539_payload_3_90_upgrade";
import * as migration_20261002_150000_search_functions from "./20261002_150000_search_functions";
import * as migration_20261002_160000_dedupe_relationship_rows from "./20261002_160000_dedupe_relationship_rows";
import * as migration_20261002_170851_remove_plugins_jobs_contacts_sizes from "./20261002_170851_remove_plugins_jobs_contacts_sizes";
import * as migration_20261016_132922_portfolio_projects from "./20261016_132922_portfolio_projects";
import * as migration_20261016_145009_live_highlights from "./20261016_145009_live_highlights";
import * as migration_20261023_132410_project_kind from "./20261023_132410_project_kind";
import * as migration_20261023_141615_sizes_to_variants from "./20261023_141615_sizes_to_variants";
import * as migration_20261023_141617_payload_4_schema from "./20261023_141617_payload_4_schema";
import * as migration_20261023_141618_drop_legacy_columns from "./20261023_141618_drop_legacy_columns";
import * as migration_20261023_171114_trash from "./20261023_171114_trash";
import * as migration_20261023_173048_topic_hierarchy from "./20261023_173048_topic_hierarchy";
import * as migration_20261023_181124_reference_system_v2 from "./20261023_181124_reference_system_v2";
import * as migration_20261023_221810_reference_hubs from "./20261023_221810_reference_hubs";
import * as migration_20261024_065603_reference_relations from "./20261024_065603_reference_relations";
import * as migration_20261024_113002_agents from "./20261024_113002_agents";
import * as migration_20261024_144952_retire_notes from "./20261024_144952_retire_notes";
import * as migration_20261120_060414_payload_4_beta_10 from "./20261120_060414_payload_4_beta_10";
import * as migration_20261202_202600_sports_match from "./20261202_202600_sports_match";
import * as migration_20261202_224032_reference_activity_polish from "./20261202_224032_reference_activity_polish";
import * as migration_20261203_081339_activity_abandoned_score_note from "./20261203_081339_activity_abandoned_score_note";
import * as migration_20261216_134653_reference_grokipedia_url from "./20261216_134653_reference_grokipedia_url";
import * as migration_20261223_173842_row_ids from "./20261223_173842_row_ids";
import * as migration_20261223_174617_agents_api_key_index from "./20261223_174617_agents_api_key_index";

export const migrations = [
  {
    up: migration_20260226_161331_baseline.up,
    down: migration_20260226_161331_baseline.down,
    name: "20260226_161331_baseline",
  },
  {
    up: migration_20260422_183456.up,
    down: migration_20260422_183456.down,
    name: "20260422_183456",
  },
  {
    up: migration_20261002_140539_payload_3_90_upgrade.up,
    down: migration_20261002_140539_payload_3_90_upgrade.down,
    name: "20261002_140539_payload_3_90_upgrade",
  },
  {
    up: migration_20261002_150000_search_functions.up,
    down: migration_20261002_150000_search_functions.down,
    name: "20261002_150000_search_functions",
  },
  {
    up: migration_20261002_160000_dedupe_relationship_rows.up,
    down: migration_20261002_160000_dedupe_relationship_rows.down,
    name: "20261002_160000_dedupe_relationship_rows",
  },
  {
    up: migration_20261002_170851_remove_plugins_jobs_contacts_sizes.up,
    down: migration_20261002_170851_remove_plugins_jobs_contacts_sizes.down,
    name: "20261002_170851_remove_plugins_jobs_contacts_sizes",
  },
  {
    up: migration_20261016_132922_portfolio_projects.up,
    down: migration_20261016_132922_portfolio_projects.down,
    name: "20261016_132922_portfolio_projects",
  },
  {
    up: migration_20261016_145009_live_highlights.up,
    down: migration_20261016_145009_live_highlights.down,
    name: "20261016_145009_live_highlights",
  },
  {
    up: migration_20261023_132410_project_kind.up,
    down: migration_20261023_132410_project_kind.down,
    name: "20261023_132410_project_kind",
  },
  {
    up: migration_20261023_141615_sizes_to_variants.up,
    down: migration_20261023_141615_sizes_to_variants.down,
    name: "20261023_141615_sizes_to_variants",
  },
  {
    up: migration_20261023_141617_payload_4_schema.up,
    down: migration_20261023_141617_payload_4_schema.down,
    name: "20261023_141617_payload_4_schema",
  },
  {
    up: migration_20261023_141618_drop_legacy_columns.up,
    down: migration_20261023_141618_drop_legacy_columns.down,
    name: "20261023_141618_drop_legacy_columns",
  },
  {
    up: migration_20261023_171114_trash.up,
    down: migration_20261023_171114_trash.down,
    name: "20261023_171114_trash",
  },
  {
    up: migration_20261023_173048_topic_hierarchy.up,
    down: migration_20261023_173048_topic_hierarchy.down,
    name: "20261023_173048_topic_hierarchy",
  },
  {
    up: migration_20261023_181124_reference_system_v2.up,
    down: migration_20261023_181124_reference_system_v2.down,
    name: "20261023_181124_reference_system_v2",
  },
  {
    up: migration_20261023_221810_reference_hubs.up,
    down: migration_20261023_221810_reference_hubs.down,
    name: "20261023_221810_reference_hubs",
  },
  {
    up: migration_20261024_065603_reference_relations.up,
    down: migration_20261024_065603_reference_relations.down,
    name: "20261024_065603_reference_relations",
  },
  {
    up: migration_20261024_113002_agents.up,
    down: migration_20261024_113002_agents.down,
    name: "20261024_113002_agents",
  },
  {
    up: migration_20261024_144952_retire_notes.up,
    down: migration_20261024_144952_retire_notes.down,
    name: "20261024_144952_retire_notes",
  },
  {
    up: migration_20261120_060414_payload_4_beta_10.up,
    down: migration_20261120_060414_payload_4_beta_10.down,
    name: "20261120_060414_payload_4_beta_10",
  },
  {
    up: migration_20261202_202600_sports_match.up,
    down: migration_20261202_202600_sports_match.down,
    name: "20261202_202600_sports_match",
  },
  {
    up: migration_20261202_224032_reference_activity_polish.up,
    down: migration_20261202_224032_reference_activity_polish.down,
    name: "20261202_224032_reference_activity_polish",
  },
  {
    up: migration_20261203_081339_activity_abandoned_score_note.up,
    down: migration_20261203_081339_activity_abandoned_score_note.down,
    name: "20261203_081339_activity_abandoned_score_note",
  },
  {
    up: migration_20261216_134653_reference_grokipedia_url.up,
    down: migration_20261216_134653_reference_grokipedia_url.down,
    name: "20261216_134653_reference_grokipedia_url",
  },
  {
    up: migration_20261223_173842_row_ids.up,
    down: migration_20261223_173842_row_ids.down,
    name: "20261223_173842_row_ids",
  },
  {
    up: migration_20261223_174617_agents_api_key_index.up,
    down: migration_20261223_174617_agents_api_key_index.down,
    name: "20261223_174617_agents_api_key_index",
  },
];
