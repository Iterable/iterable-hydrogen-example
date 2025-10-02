import {createContext, useContext, useEffect, useState, useRef} from 'react';
import {initializeIterableSDK} from '~/lib/iterable-sdk.js';
import {extractIterableUrlParams} from '~/lib/iterable-config.js';

const IterableContext = createContext();

/**
 * Component to initialize Iterable SDK
 * Handles customer email state and SDK initialization
 */
export function IterableProvider({children, apiKey, jwtSecret, customerEmailPromise}) {
  const [iterableSDK, setIterableSDK] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [customerEmail, setCustomerEmail] = useState(null);
  const initializingRef = useRef(false);
  
  // Extract and store campaign/template IDs from URL params once on mount
  const [campaignId, setCampaignId] = useState(null);
  const [templateId, setTemplateId] = useState(null);

  // Resolve customer email promise
  useEffect(() => {
    if (customerEmailPromise) {
      customerEmailPromise.then((email) => {
        console.log('📧 Customer email resolved:', email || 'none (guest)');
        setCustomerEmail(email);
      }).catch((error) => {
        console.error('Failed to resolve customer email:', error);
        setCustomerEmail(null);
      });
    }
  }, [customerEmailPromise]);

  // Extract URL parameters once on mount and store in React state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const params = extractIterableUrlParams(window.location.href);
    
    if (params.campaignId) {
      console.log('📊 Campaign ID from URL:', params.campaignId);
      setCampaignId(params.campaignId);
    }
    
    if (params.templateId) {
      console.log('📊 Template ID from URL:', params.templateId);
      setTemplateId(params.templateId);
    }
    
    if (params.campaignId || params.templateId) {
      console.log('📊 Tracking params captured:', {
        campaignId: params.campaignId || 'none',
        templateId: params.templateId || 'none',
      });
    }
  }, []);

  // Initialize SDK and set email
  useEffect(() => {
    if (initializingRef.current) return;
    
    const initSDK = async () => {
      try {
        initializingRef.current = true;
        console.log('🚀 Initializing Iterable SDK...');

        if (!apiKey) {
          throw new Error('Iterable API key is required');
        }

        if (!jwtSecret) {
          throw new Error('Iterable JWT secret is required');
        }

        // Initialize the SDK with the provided API key and JWT secret
        const sdk = await initializeIterableSDK(apiKey, jwtSecret);
        setIterableSDK(sdk);
        setIsInitialized(true);

        console.log('✅ Iterable SDK initialized successfully');
        
        // If customer email is already available, set it immediately
        if (customerEmail) {
          console.log('👤 Setting customer email on SDK after init:', customerEmail);
          await sdk.setEmail(customerEmail);
        }
      } catch (error) {
        console.error('❌ Failed to initialize Iterable SDK:', error);
        setIsInitialized(false);
      }
    };

    initSDK();
  }, [apiKey, jwtSecret, customerEmail]);

  // Update SDK email when customer email changes (login/logout)
  useEffect(() => {
    if (!iterableSDK || !isInitialized) {
      return;
    }

    if (customerEmail) {
      console.log('👤 Customer logged in, setting email in SDK:', customerEmail);
      iterableSDK.setEmail(customerEmail).catch((error) => {
        console.error('Failed to set SDK email:', error);
      });
    } else {
      console.log('👋 Customer logged out, SDK will track as guest');
      // SDK will use unknown user tracking for logged out users
    }
  }, [iterableSDK, isInitialized, customerEmail]);

  const trackCartUpdate = async (cartData, customerEmail) => {
    if (!iterableSDK) {
      console.warn('Iterable SDK not initialized, skipping cart tracking');
      return;
    }

    try {
      const {trackCartUpdate: trackCart} = await import(
        '~/lib/iterable-sdk.js'
      );
      // Pass customer email, campaign and template IDs from state
      await trackCart(
        cartData,
        customerEmail,
        campaignId,
        templateId,
      );
    } catch (error) {
      console.error('Failed to track cart update:', error);
    }
  };

  return (
    <IterableContext.Provider
      value={{
        iterableSDK,
        isInitialized,
        trackCartUpdate,
        customerEmail,
        campaignId,
        templateId,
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
