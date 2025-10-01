/**
 * Iterable Web SDK Configuration
 * Centralized configuration for Iterable integration
 */

/**
 * Extract URL parameters for Iterable tracking
 * Based on handleUrlParams.js logic
 */
export function extractIterableUrlParams(url) {
  const urlObj = new URL(url);
  const params = new URLSearchParams(urlObj.search);

  const urlVars = {};
  for (const [key, value] of params.entries()) {
    urlVars[key] = value;
  }

  // Extract Iterable-specific parameters
  const iterableEmailCampaignId = urlVars.iterable_campaign;
  const iterableTemplateId = urlVars.iterable_template;
  const iterableUserId = urlVars.utm_userid;

  // Handle utm_campaign format: campaign_{{campaignId}}
  const utmCampaignParamValueRegEx = /^campaign_\d*$/;
  const iterableUtmCampaignId = utmCampaignParamValueRegEx.test(
    urlVars.utm_campaign,
  )
    ? (urlVars.utm_campaign || '').split('_')[1]
    : '';

  const campaignId = iterableEmailCampaignId || iterableUtmCampaignId;

  return {
    campaignId: campaignId || null,
    templateId: iterableTemplateId || null,
    userId: iterableUserId || null,
  };
}
