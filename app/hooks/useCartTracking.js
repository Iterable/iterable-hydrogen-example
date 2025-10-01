/**
 * Cart Tracking Hook
 * Integrates with Iterable SDK to track cart updates
 */

import {useEffect, useRef} from 'react';
import {useFetcher} from 'react-router';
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
 * Hook to update cart attributes for campaign/template tracking
 * Uses hidden attributes (prefixed with _) as per Shopify docs
 * @param {Object} urlParams - URL parameters from IterableProvider
 */
export function useCartAttributes(urlParams) {
  const {isInitialized} = useIterable();
  const fetcher = useFetcher();
  const hasUpdatedRef = useRef(false);

  // Monitor fetcher response and log cart attributes
  useEffect(() => {
    if (fetcher.data?.cart?.attributes) {
      console.log('📋 Current cart attributes:', fetcher.data.cart.attributes);
      
      // Filter and log Iterable-specific attributes
      const iterableAttrs = fetcher.data.cart.attributes.filter(
        (attr) => attr.key.startsWith('_iterable_')
      );
      
      if (iterableAttrs.length > 0) {
        console.log('🎯 Iterable tracking attributes:', iterableAttrs);
      }
    }
  }, [fetcher.data]);

  useEffect(() => {
    if (!isInitialized || !urlParams || hasUpdatedRef.current) {
      return;
    }

    // Build attributes array for hidden Iterable tracking fields
    const attributes = [];
    
    if (urlParams.campaignId) {
      attributes.push({
        key: '_iterable_campaign_id',
        value: urlParams.campaignId,
      });
    }
    
    if (urlParams.templateId) {
      attributes.push({
        key: '_iterable_template_id', 
        value: urlParams.templateId,
      });
    }

    // Only update if we have attributes to set
    if (attributes.length > 0) {
      console.log('📊 Setting hidden cart attributes:', attributes);
      
      // Use fetcher to submit via CartForm API
      // This properly serializes the data for CartForm.getFormInput()
      fetcher.submit(
        {
          cartAction: 'AttributesUpdateInput',
          attributes: JSON.stringify(attributes),
        },
        {
          method: 'POST',
          action: '/cart',
        }
      );
      
      hasUpdatedRef.current = true;
      console.log('✅ Cart attributes update submitted');
    }
  }, [urlParams, isInitialized, fetcher]);
}
