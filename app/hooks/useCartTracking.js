/**
 * Cart Tracking Hook
 * Integrates with Iterable SDK to track cart updates
 */

import {useEffect, useRef} from 'react';
import {useIterable} from '~/components/IterableProvider';

/**
 * Hook to track cart updates with Iterable
 * @param {Object} cart - Cart data from Hydrogen
 * @param {Object} options - Tracking options
 */
export function useCartTracking(cart, options = {}) {
  const {trackCartUpdate, isInitialized} = useIterable();
  const previousCartRef = useRef(null);
  const {debounceMs = 1000} = options;

  useEffect(() => {
    if (!isInitialized || !cart) {
      return;
    }

    // Debounce cart tracking to avoid excessive API calls
    const timeoutId = setTimeout(() => {
      // Only track if cart has actually changed
      const cartChanged = !previousCartRef.current || 
        JSON.stringify(cart) !== JSON.stringify(previousCartRef.current);

      if (cartChanged) {
        console.log('🛒 Cart changed, tracking with Iterable...');
        trackCartUpdate(cart);
        previousCartRef.current = cart;
      }
    }, debounceMs);

    return () => clearTimeout(timeoutId);
  }, [cart, trackCartUpdate, isInitialized, debounceMs]);

  return {
    isTrackingEnabled: isInitialized,
  };
}

/**
 * Hook to track cart attributes for campaign/template tracking
 * @param {Object} cart - Cart data from Hydrogen
 * @param {Object} urlParams - URL parameters from IterableProvider
 */
export function useCartAttributes(cart, urlParams) {
  const {isInitialized} = useIterable();

  useEffect(() => {
    if (!isInitialized || !cart || !urlParams) {
      return;
    }

    // Add campaign and template IDs to cart attributes
    const attributes = {};
    
    if (urlParams.campaignId) {
      attributes.iterable_campaign_id = urlParams.campaignId;
    }
    
    if (urlParams.templateId) {
      attributes.iterable_template_id = urlParams.templateId;
    }

    if (urlParams.userId) {
      attributes.iterable_user_id = urlParams.userId;
    }

    // Only update if we have attributes to set
    if (Object.keys(attributes).length > 0) {
      console.log('📊 Setting cart attributes:', attributes);
      
      // Note: In a real implementation, you would call the cart update API
      // to set these attributes. For now, we'll just log them.
      // cart.updateAttributes(attributes);
    }
  }, [cart, urlParams, isInitialized]);
}
