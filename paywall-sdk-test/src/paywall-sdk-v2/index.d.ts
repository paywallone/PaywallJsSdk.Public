// Copied from @paywallone/js-sdk 2.0.0-alpha.0 dist/index.d.ts; replace together with public/sdk/*.umd.js.
/** PRD 4.9 names test and prod; dev is Paywall's internal environment and uses Masterpass test. */
type Environment = 'dev' | 'test' | 'prod';

type Language = 'tr' | 'en';

/** Who produced the error (PRD 4.9, failed step). */
type ErrorOrigin = 'SDK' | 'PAYWALL' | 'MASTERPASS';
/**
 * Thrown by the data functions (create, getAccount). Flow functions never throw;
 * they turn the same fields into a failed step.
 */
declare class PaywallSdkError extends Error {
    readonly code: string;
    readonly origin: ErrorOrigin;
    readonly retryable: boolean;
    /**
     * For debugging: the error underneath an UNEXPECTED_ERROR, or what Masterpass answered ({ code, message,
     * httpStatus }) on a MASTERPASS error. Not enumerable; never part of the message.
     */
    readonly cause?: unknown;
    constructor(code: string, message: string, origin: ErrorOrigin, cause?: unknown);
}

/**
 * Everything the SDK exposes (PRD 4.9). Flow functions return a step; the page looks only at
 * step.status, never at Masterpass codes.
 */

interface CreateOptions {
    environment: Environment;
    /** Temp token from the merchant server (temptoken/sdk). */
    token: string;
    /** Language of the SDK's own messages and of Masterpass descriptions. Default 'tr'. */
    language?: Language;
}
type OtpKind = 'BANK' | 'MASTERPASS' | 'RTA' | 'CVV';
/** Why the step came back from a rejected submit or resend; null means a new verification. */
type OtpError = 'INVALID_CODE' | 'CODE_LOCKED' | 'TOO_SOON' | 'LIMIT_REACHED';
/**
 * A code is expected from the payer. A step is single-use: submit and resend return the next step,
 * and the page drops this one.
 */
interface OtpRequiredStep<TNext> {
    readonly status: 'otp_required';
    /** False only on a failed step. True does not mean money moved: only the server's commit says that. */
    readonly success: true;
    readonly kind: OtpKind;
    /** Whether to offer "send the code again". */
    readonly canResend: boolean;
    /** Resends left for this verification (R22). */
    readonly remainingResends: number;
    readonly lastError: OtpError | null;
    submit(code: string): Promise<TNext>;
    resend(): Promise<TNext>;
}
/**
 * What the merchant server commits with (Paywall's commit takes SessionId and MasterpassPaymentId).
 * Only the browser has them: the payment ID comes from payment init, and the session may be renewed there.
 */
interface CommitParams {
    readonly sessionId: string;
    readonly masterpassPaymentId: string;
}
/** The payer goes to the bank's 3D page; the merchant server continues at the return address. */
interface Redirect3dStep {
    readonly status: 'redirect_3d';
    /** False only on a failed step. True does not mean money moved: only the server's commit says that. */
    readonly success: true;
    readonly url: string;
    /** Send these to the server before redirecting: the page is gone when the payer comes back from 3D. */
    readonly commit: CommitParams;
    redirect(): void;
}
/** Verification is done and Paywall has the transaction token. No money has moved. */
interface ReadyToCommitStep {
    readonly status: 'ready_to_commit';
    /** False only on a failed step. True does not mean money moved: only the server's commit says that. */
    readonly success: true;
    readonly commit: CommitParams;
}
/** An operation without money movement finished. */
interface CompletedStep<TResult> {
    readonly status: 'completed';
    /** False only on a failed step. True does not mean money moved: only the server's commit says that. */
    readonly success: true;
    readonly result: TResult;
}
interface FailedStep {
    readonly status: 'failed';
    readonly success: false;
    readonly code: string;
    readonly message: string;
    readonly origin: ErrorOrigin;
    /**
     * Whether trying again can help (PRD 4.9). For pay that means a new intent from the merchant server:
     * an intent allows one payment attempt.
     */
    readonly retryable: boolean;
    /**
     * For debugging: the error underneath an UNEXPECTED_ERROR, or what Masterpass answered ({ code, message,
     * httpStatus }) on a MASTERPASS failure. Not enumerable; never show it to the payer.
     */
    readonly cause?: unknown;
}
type PaymentStep = OtpRequiredStep<PaymentStep> | Redirect3dStep | ReadyToCommitStep | FailedStep;
type AccountStep<TResult> = OtpRequiredStep<AccountStep<TResult>> | CompletedStep<TResult> | FailedStep;
type AccountState = 'NO_ACCOUNT' | 'NOT_LINKED' | 'LINKED';
interface MasterpassCard {
    alias: string;
    maskedNumber: string;
    bin: string;
    type: string;
    isDefault: boolean;
    isExpired: boolean;
}
interface Account {
    state: AccountState;
    /** Filled only when state is LINKED. */
    cards: MasterpassCard[];
}
/** Same for pay and addCard. */
interface NewCard {
    number: string;
    expMonth: number | string;
    /** Two or four digits. */
    expYear: number | string;
    cvv: string;
    holderName: string;
}
interface AddCardParams {
    card: NewCard;
    alias: string;
}
interface AddedCard {
    alias: string;
    maskedNumber: string;
}
interface RemoveCardParams {
    alias: string;
}
type PaymentSource = {
    type: 'saved';
    alias: string;
}
/** save: Masterpass saves the card when the payment completes (registerAndPurchase). */
 | {
    type: 'new';
    card: NewCard;
    save?: {
        alias: string;
    };
};
interface PayParams {
    /** MasterpassIntentId from the merchant server. The amount and installment come from the intent. */
    intentId: string;
    source: PaymentSource;
    /** Where Paywall sends the payer after 3D. http or https. */
    successUrl: string;
    failUrl: string;
    /** At least one; Paywall rejects the payment unless the amounts add up to the intent's amount. */
    products: Product[];
    /** Optional; Paywall fills what is missing. */
    customer?: Customer;
    /** Marketplace merchants only. */
    marketPlace?: MarketPlace;
}
interface Product {
    productId: string;
    productName: string;
    productAmount: number;
    productCategory?: string;
    productDescription?: string;
    /** Marketplace merchants: the seller, required there. */
    memberId?: number;
    memberEarningCalculated?: boolean;
    memberEarning?: number;
    memberCustomCommission?: boolean;
    /** 0-100, when memberCustomCommission is true. */
    memberCommission?: number;
    /** 0: no discount. */
    discountOwnerType?: number;
    discountType?: number;
    discountValue?: number;
    /** 0: no cargo. */
    cargoType?: number;
    cargoCurrencyId?: number;
    cargoCost?: number;
}
interface Customer {
    fullName?: string;
    phone?: string;
    email?: string;
    country?: string;
    city?: string;
    address?: string;
    identityNumber?: string;
    taxNumber?: string;
}
interface MarketPlace {
    basketAmount?: number;
    basketDiscountType?: number;
    basketDiscountValue?: number;
    basketCargoType?: number;
    basketCargoValue?: number;
}
interface MasterpassApi {
    /** Throws PaywallSdkError. */
    getAccount(): Promise<Account>;
    link(): Promise<AccountStep<void>>;
    addCard(params: AddCardParams): Promise<AccountStep<AddedCard>>;
    removeCard(params: RemoveCardParams): Promise<AccountStep<void>>;
    pay(params: PayParams): Promise<PaymentStep>;
}
interface PaywallSdkInstance {
    readonly masterpass: MasterpassApi;
}

/**
 * Verifies the temp token and returns a ready SDK (PRD R11). Each instance keeps its own session;
 * a new temp token means a new instance. Throws PaywallSdkError.
 */
declare function create(options: CreateOptions): Promise<PaywallSdkInstance>;

/**
 * Paywall JS SDK 2.0: Masterpass with intent and server-side commit (PRD "Masterpass Web SDK 2.0").
 * The public API is described in PRD 4.9; the merchant integration in PRD 5.
 */

declare const PaywallSDK: Readonly<{
    create: typeof create;
}>;

/** Kept in sync with package.json; a test checks it. */
declare const SDK_VERSION = "2.0.0-alpha.0";

export { PaywallSDK, PaywallSdkError, SDK_VERSION, create };
export type { Account, AccountState, AccountStep, AddCardParams, AddedCard, CommitParams, CompletedStep, CreateOptions, Customer, Environment, ErrorOrigin, FailedStep, Language, MarketPlace, MasterpassApi, MasterpassCard, NewCard, OtpError, OtpKind, OtpRequiredStep, PayParams, PaymentSource, PaymentStep, PaywallSdkInstance, Product, ReadyToCommitStep, Redirect3dStep, RemoveCardParams };
