import type { FranchiseeProfile } from './types'

/**
 * What a signed-in candidate or brand loads from their own record.
 *
 * Use these instead of select('*') with the user's own client. Pages that need the full
 * record are admin ones, and read it with createAdminClient().
 */
export const OWN_CANDIDATE_COLUMNS =
  'id, user_id, investment_min, investment_max, liquid_capital, preferred_locations, operator_model, experience, full_time_available, multi_site_interest, timeline_months, sectors, format_types, goals, status, pipeline_stage, tier_2_unlocked, assigned_franchisor_id, backup_franchisor_1_id, backup_franchisor_2_id, created_at, updated_at'

export type OwnCandidateProfile = Omit<
  FranchiseeProfile,
  'meeting_notes' | 'internal_rating' | 'invited_at' | 'activated_at' | 'signed_at' | 'assigned_admin'
>

export const OWN_BRAND_COLUMNS =
  'id, user_id, brand_name, slug, category, teaser, investment_min, investment_max, investment_display, liquid_capital_min, locations_available, locations_display, sectors, timeline_months, highlights, operator_model, format, experience_required, multi_site_ready, min_sites_required, full_time_required, franchise_fee, royalty_pct, marketing_levy_pct, marketplace_unlocked, status, logo_url, contact_email, contact_name, company_id, quiz_completed_at, answers_changed_at, created_at, updated_at'
