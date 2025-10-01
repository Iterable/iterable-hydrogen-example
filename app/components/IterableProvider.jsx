import {createContext, useContext, useEffect, useState} from 'react';
import {initializeIterableSDK} from '~/lib/iterable-sdk.js';
import {extractIterableUrlParams} from '~/lib/iterable-config.js';

const IterableContext = createContext();

/**
 * Component to initialize Iterable SDK
 * Place this in your app root or layout component
 */
export function IterableProvider({children, apiKey, email, jwtSecret}) {
  const [iterableSDK, setIterableSDK] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [urlParams, setUrlParams] = useState(null);

  useEffect(() => {
    // Initialize Iterable SDK (client-side only)
    const initSDK = async () => {
      try {
        console.log('🚀 Initializing Iterable SDK...');

        // Extract URL parameters from browser location for tracking
        if (typeof window !== 'undefined') {
          const params = extractIterableUrlParams(window.location.href);
          setUrlParams(params);
          console.log('📊 Extracted URL parameters:', params);
        }

        if (!apiKey) {
          throw new Error('Iterable API key is required');
        }

        if (!jwtSecret) {
          throw new Error('Iterable JWT secret is required');
        }

        // Initialize the SDK with the provided API key, email, and JWT secret
        const sdk = await initializeIterableSDK(apiKey, email, jwtSecret);
        setIterableSDK(sdk);
        setIsInitialized(true);

        console.log('✅ Iterable SDK initialized successfully');
      } catch (error) {
        console.error('❌ Failed to initialize Iterable SDK:', error);
        setIsInitialized(false);
      }
    };

    initSDK();
  }, [apiKey, email, jwtSecret]);

  const trackCartUpdate = async (cartData) => {
    if (!iterableSDK) {
      console.warn('Iterable SDK not initialized, skipping cart tracking');
      return;
    }

    try {
      const {trackCartUpdate: trackCart} = await import(
        '~/lib/iterable-sdk.js'
      );
      await trackCart(cartData, urlParams?.campaignId, urlParams?.templateId);
    } catch (error) {
      console.error('Failed to track cart update:', error);
    }
  };

  const trackPurchase = async (orderData) => {
    if (!iterableSDK) {
      console.warn('Iterable SDK not initialized, skipping purchase tracking');
      return;
    }

    try {
      const {trackPurchase: trackPurchaseEvent} = await import(
        '~/lib/iterable-sdk.js'
      );
      await trackPurchaseEvent(
        orderData,
        urlParams?.campaignId,
        urlParams?.templateId,
      );
    } catch (error) {
      console.error('Failed to track purchase:', error);
    }
  };

  return (
    <IterableContext.Provider
      value={{
        iterableSDK,
        isInitialized,
        urlParams,
        trackCartUpdate,
        trackPurchase,
      }}
    >
      {children}
    </IterableContext.Provider>
  );
}

export function useIterable() {
  const context = useContext(IterableContext);
  if (!context) {
    throw new Error('useIterable must be used within an IterableProvider');
  }
  return context;
}
