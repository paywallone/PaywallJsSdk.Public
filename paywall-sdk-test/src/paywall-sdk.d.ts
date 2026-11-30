import type * as PaywallSdkV2 from './paywall-sdk-v2';

declare global {
  interface Window {
    /** 1.x global; the v2 UMD no longer defines it. Kept so the old v1 pages still compile. */
    PaywallJsSdk: PaywallJsSdkType;
    /** v2 UMD (public/sdk/paywall-jssdk.2.0.0-alpha.0.umd.js). */
    PaywallSDK?: typeof PaywallSdkV2;
  }
}

interface PaywallJsSdkType {
  InitPaywallSdk: (params: {
    token: string;
    environment: 'dev' | 'test' | 'prod';
    includeMasterpassSession?: boolean;
  }) => Promise<any>;
  providers: {
    masterpass: {
      init: (params?: any) => Promise<any>;
      addCard: (params?: any) => Promise<any>;
      deleteCard: (params?: any) => Promise<any>;
      verifyOtp: (params?: any) => Promise<any>;
      merchantLink: (params?: any) => Promise<any>;
      accountAccess: (params?: any) => Promise<any>;
      [key: string]: any;
    };
    [key: string]: any;
  };
  payment: {
    init: (params?: any) => Promise<any>;
    registerAndPurchase: (params?: any) => Promise<any>;
    [key: string]: any;
  };
  InternalService: any;
  utils: any;
  [key: string]: any;
}

export {};
