import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import type {
  Account,
  AccountStep,
  CommitParams,
  Customer,
  Environment,
  Language,
  MasterpassCard,
  NewCard,
  PaymentSource,
  PaymentStep,
  PaywallSdkInstance,
  Product,
} from '../../../../paywall-sdk-v2';

type Step = PaymentStep | AccountStep<unknown>;
type OtpStep = Extract<Step, { status: 'otp_required' }>;

/** Every SDK method the page calls; each has its own result block under its button. */
export type MethodKey =
  | 'create'
  | 'getAccount'
  | 'link'
  | 'addCard'
  | 'removeCard'
  | 'pay'
  | 'recurringRegister'
  | 'recurringRemove';

type Outcome = 'loading' | 'success' | 'waiting' | 'failed';

/** One HTTP request the SDK made (to Paywall or Masterpass), recorded from window.fetch. */
export interface HttpCall {
  service: 'Paywall' | 'Masterpass' | 'Diğer';
  method: string;
  /** Path and query only; hosts are not shown. */
  path: string;
  requestHeaders: Record<string, string>;
  requestBody?: unknown;
  status?: number;
  responseBody?: unknown;
  error?: string;
  ms?: number;
}

interface Call {
  time: Date;
  title: string;
  request?: unknown;
  response: unknown;
  outcome: Exclude<Outcome, 'loading'>;
  /** HTTP requests made during the call; reports Paywall answers later are added as they happen. */
  http: HttpCall[];
}

interface MethodResult {
  status: Outcome;
  /** Newest first. A flow's submit and resend calls are added to the method that started it. */
  calls: Call[];
  open: boolean;
}

interface LogEntry extends Call {
  method: MethodKey;
}

/** Where the fetch recorder puts what it sees: the http list of the latest call. */
let httpSink: ((call: HttpCall) => void) | null = null;

/**
 * Records every fetch the page makes, so the SDK's own requests to Paywall and Masterpass can be
 * shown under the method that made them. Installed once; the SDK calls the global fetch.
 */
function installFetchRecorder(): void {
  const marker = window as Window & { __paywallFetchRecorder?: true };
  if (marker.__paywallFetchRecorder) return;
  marker.__paywallFetchRecorder = true;
  const original = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    const started = performance.now();
    const call: HttpCall = {
      service: url.hostname.includes('masterpass') ? 'Masterpass' : url.hostname.includes('paywall') ? 'Paywall' : 'Diğer',
      method: (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase(),
      path: url.pathname + url.search,
      requestHeaders: headersOf(init?.headers),
      requestBody: parseBody(init?.body),
    };
    if (call.service !== 'Diğer') httpSink?.(call);
    try {
      const response = await original(input, init);
      call.status = response.status;
      response
        .clone()
        .text()
        .then((text) => {
          call.responseBody = parseBody(text);
          call.ms = Math.round(performance.now() - started);
        })
        .catch(() => undefined);
      return response;
    } catch (error) {
      call.error = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      call.ms = Math.round(performance.now() - started);
      throw error;
    }
  };
}

function headersOf(headers: HeadersInit | undefined): Record<string, string> {
  if (!headers) return {};
  return Object.fromEntries(new Headers(headers).entries());
}

function parseBody(body: unknown): unknown {
  if (typeof body !== 'string') return body ?? undefined;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

/** Query parameter the default return addresses carry, so the page can tell the payer came back from 3D. */
const THREE_D_PARAM = 'threeD';

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const YEARS = Array.from({ length: 15 }, (_, i) => String(new Date().getFullYear() + i));

/**
 * Test page for SDK 2.0. The temp token and the intent ID come from outside (the merchant backend or
 * Postman), as they would from a merchant's own server; the page never holds a Private key, so it
 * cannot commit. The backend commits with the step's commit values (SessionId, MasterpassPaymentId).
 */
@Component({
  selector: 'app-masterpass-v2-test-page',
  standalone: false,
  templateUrl: './masterpass-v2-test-page.component.html',
  styleUrls: ['./masterpass-v2-test-page.component.scss'],
})
export class MasterpassV2TestPageComponent implements OnInit, OnDestroy {
  readonly sdkVersion = window.PaywallSDK?.SDK_VERSION ?? 'UMD yüklenmedi';
  readonly environments: ReadonlyArray<{ value: Environment; label: string }> = [
    { value: 'dev', label: 'Dev' },
    { value: 'test', label: 'Test' },
    { value: 'prod', label: 'Prod' },
  ];
  readonly months = MONTHS;
  readonly years = YEARS;

  // Configuration
  environment: Environment = 'dev';
  language: Language = 'tr';
  tempToken = '';
  sdk: PaywallSdkInstance | null = null;
  busy = false;

  // Account
  account: Account | null = null;
  addCardForm = { card: emptyCard(), alias: '' };
  pendingRemoval: MasterpassCard | null = null;

  // Payment
  intentId = '';
  successUrl = returnUrl('success');
  failUrl = returnUrl('fail');
  products: Product[] = [{ productId: 'P1', productName: 'Test ürün', productAmount: 10 }];
  customer: Customer = { fullName: '', email: '', phone: '' };
  sourceType: 'saved' | 'new' = 'saved';
  savedAlias = '';
  payCard: NewCard = emptyCard();
  saveCard = false;
  saveAlias = '';

  // Recurring
  recurringIntentId = '';
  recurringAlias = '';
  removeAlias = '';
  removeTrackingCode = '';

  // The flow waiting for the page (a code or a 3D redirect)
  activeMethod: MethodKey | null = null;
  step: Step | null = null;
  otpCode = '';
  /** The page closed the code popup; the step is still waiting for its code. */
  otpDismissed = false;

  results: Partial<Record<MethodKey, MethodResult>> = {};
  logs: LogEntry[] = [];
  threeDResult: string | null = null;

  /** Where HTTP requests go now: the latest call's list, which keeps receiving late reports. */
  private currentHttp: HttpCall[] = [];

  constructor(private readonly changes: ChangeDetectorRef) {
    installFetchRecorder();
    httpSink = (call) => this.currentHttp.push(call);
  }

  ngOnInit(): void {
    this.threeDResult = new URLSearchParams(window.location.search).get(THREE_D_PARAM);
  }

  ngOnDestroy(): void {
    httpSink = null;
  }

  get cards(): MasterpassCard[] {
    return this.account?.cards ?? [];
  }

  get otpStep(): OtpStep | null {
    return this.step?.status === 'otp_required' ? this.step : null;
  }

  get threeDUrl(): string | null {
    return this.step?.status === 'redirect_3d' ? this.step.url : null;
  }

  /** Body for Paywall's commit (POST /api/paywall/masterpass/payment/commit), done from the backend. */
  get commitBody(): string | null {
    const step = this.step;
    if (step?.status !== 'ready_to_commit' && step?.status !== 'redirect_3d') return null;
    const { sessionId, masterpassPaymentId } = step.commit;
    return JSON.stringify({ SessionId: sessionId, MasterpassPaymentId: masterpassPaymentId }, null, 2);
  }

  /** The commit values that are not part of the commit body: Paywall's payment ID and codes. */
  get commitExtras(): Pick<CommitParams, 'paymentId' | 'uniqueCode' | 'merchantUniqueCode'> | null {
    const step = this.step;
    if (step?.status !== 'ready_to_commit' && step?.status !== 'redirect_3d') return null;
    const { paymentId, uniqueCode, merchantUniqueCode } = step.commit;
    return { paymentId, uniqueCode, merchantUniqueCode };
  }

  async copyCommitBody(): Promise<void> {
    if (this.commitBody) await navigator.clipboard.writeText(this.commitBody);
  }

  /** The record register completed with; the backend charges (recurring/payment) and deletes with it. */
  get masterpassRecurringId(): string | null {
    const step = this.step;
    if (this.activeMethod !== 'recurringRegister' || step?.status !== 'completed') return null;
    return (step.result as { masterpassRecurringId?: string } | undefined)?.masterpassRecurringId ?? null;
  }

  async copyRecurringId(): Promise<void> {
    if (this.masterpassRecurringId) await navigator.clipboard.writeText(this.masterpassRecurringId);
  }

  get productTotal(): number {
    return this.products.reduce((sum, product) => sum + (Number(product.productAmount) || 0), 0);
  }

  cardLabel(card: MasterpassCard): string {
    const tags = [card.isDefault && 'varsayılan', card.isExpired && 'süresi dolmuş'].filter(Boolean).join(', ');
    return `${card.alias} · ${card.maskedNumber}${card.type ? ` · ${card.type}` : ''}${tags ? ` (${tags})` : ''}`;
  }

  result(method: MethodKey): MethodResult | undefined {
    return this.results[method];
  }

  // ---------------------------------------------------------------------------------------------
  // A) SDK

  async create(): Promise<void> {
    const PaywallSDK = window.PaywallSDK;
    const options = { environment: this.environment, token: this.tempToken.trim(), language: this.language };
    await this.run('create', 'PaywallSDK.create', { ...options, token: maskToken(options.token) }, async () => {
      if (!PaywallSDK) throw new Error('public/sdk altındaki v2 UMD yüklenmedi');
      this.sdk = await PaywallSDK.create(options);
      return { ready: true };
    });
  }

  reset(): void {
    this.sdk = null;
    this.account = null;
    this.step = null;
    this.activeMethod = null;
    this.results = {};
  }

  // ---------------------------------------------------------------------------------------------
  // B) Account and cards

  async getAccount(): Promise<void> {
    await this.run('getAccount', 'masterpass.getAccount()', undefined, async () => {
      this.account = await this.requireSdk().masterpass.getAccount();
      this.pickDefaultCard();
      return this.account;
    });
  }

  link(): Promise<void> {
    return this.startFlow('link', 'masterpass.link()', undefined, () => this.requireSdk().masterpass.link());
  }

  addCard(): Promise<void> {
    const params = { card: this.addCardForm.card, alias: this.addCardForm.alias.trim() };
    return this.startFlow('addCard', 'masterpass.addCard(...)', { ...params, card: maskCard(params.card) }, () =>
      this.requireSdk().masterpass.addCard(params)
    );
  }

  askRemoveCard(card: MasterpassCard): void {
    this.pendingRemoval = card;
  }

  removeCard(): Promise<void> {
    const alias = this.pendingRemoval?.alias ?? '';
    this.pendingRemoval = null;
    return this.startFlow('removeCard', 'masterpass.removeCard(...)', { alias }, () =>
      this.requireSdk().masterpass.removeCard({ alias })
    );
  }

  useForPayment(card: MasterpassCard): void {
    this.sourceType = 'saved';
    this.savedAlias = card.alias;
  }

  // ---------------------------------------------------------------------------------------------
  // C) Payment

  addProduct(): void {
    this.products = [...this.products, { productId: `P${this.products.length + 1}`, productName: '', productAmount: 0 }];
  }

  removeProduct(index: number): void {
    this.products = this.products.filter((_, i) => i !== index);
  }

  pay(): Promise<void> {
    const source: PaymentSource =
      this.sourceType === 'saved'
        ? { type: 'saved', alias: this.savedAlias }
        : {
            type: 'new',
            card: this.payCard,
            ...(this.saveCard && { save: { alias: this.saveAlias.trim() } }),
          };
    const customer = withoutEmpty(this.customer);
    const params = {
      intentId: this.intentId.trim(),
      source,
      successUrl: this.successUrl.trim(),
      failUrl: this.failUrl.trim(),
      products: this.products.map((product) => ({ ...product, productAmount: Number(product.productAmount) })),
      ...(customer && { customer }),
    };
    const logged = source.type === 'new' ? { ...params, source: { ...source, card: maskCard(source.card) } } : params;
    return this.startFlow('pay', 'masterpass.pay(...)', logged, () => this.requireSdk().masterpass.pay(params));
  }

  // ---------------------------------------------------------------------------------------------
  // D) Recurring

  registerRecurring(): Promise<void> {
    const params = { intentId: this.recurringIntentId.trim(), alias: this.recurringAlias };
    return this.startFlow('recurringRegister', 'masterpass.recurring.register(...)', params, () =>
      this.requireSdk().masterpass.recurring.register(params)
    );
  }

  removeRecurring(): Promise<void> {
    // Sent as typed: Masterpass tells the tracking code's letter case apart.
    const params = { alias: this.removeAlias, trackingCode: this.removeTrackingCode };
    return this.startFlow('recurringRemove', 'masterpass.recurring.remove(...)', params, () =>
      this.requireSdk().masterpass.recurring.remove(params)
    );
  }

  // ---------------------------------------------------------------------------------------------
  // The waiting step

  submitOtp(): Promise<void> {
    const step = this.otpStep;
    const method = this.activeMethod;
    if (!step || !method) return Promise.resolve();
    const code = this.otpCode.trim();
    return this.continueFlow(method, 'step.submit(code)', { code: '•'.repeat(code.length) }, () => step.submit(code));
  }

  resendOtp(): Promise<void> {
    const step = this.otpStep;
    const method = this.activeMethod;
    if (!step || !method) return Promise.resolve();
    return this.continueFlow(method, 'step.resend()', undefined, () => step.resend());
  }

  redirect3d(): void {
    if (this.step?.status !== 'redirect_3d' || !this.activeMethod) return;
    this.record(this.activeMethod, 'step.redirect()', { url: this.step.url }, 'Bankanın 3D sayfasına gidiliyor', 'waiting');
    this.step.redirect();
  }

  otpTitle(kind: OtpStep['kind']): string {
    const titles: Record<OtpStep['kind'], string> = {
      BANK: 'Bankanızın gönderdiği kodu girin',
      MASTERPASS: "Masterpass'in gönderdiği kodu girin",
      RTA: 'RTA doğrulama kodunu girin',
      CVV: 'Kartın güvenlik kodunu (CVV) girin',
    };
    return titles[kind];
  }

  otpErrorText(error: NonNullable<OtpStep['lastError']>): string {
    const texts: Record<NonNullable<OtpStep['lastError']>, string> = {
      INVALID_CODE: 'Kod yanlış (INVALID_CODE). Tekrar deneyin.',
      CODE_LOCKED: 'Kod kapandı (CODE_LOCKED). Yeni kod isteyin.',
      TOO_SOON: 'Yeniden gönderme çok erken istendi (TOO_SOON).',
      LIMIT_REACHED: 'Yeniden gönderme hakkı doldu (LIMIT_REACHED).',
    };
    return texts[error];
  }

  statusText(status: Outcome): string {
    return { loading: 'Çalışıyor', success: 'Başarılı', waiting: 'Bekliyor', failed: 'Başarısız' }[status];
  }

  clearThreeDResult(): void {
    this.threeDResult = null;
    window.history.replaceState(null, '', window.location.pathname);
  }

  // ---------------------------------------------------------------------------------------------
  // Logs

  async copyLogs(): Promise<void> {
    await navigator.clipboard.writeText(JSON.stringify(this.logs, null, 2));
  }

  clearLogs(): void {
    this.logs = [];
  }

  json(value: unknown): string {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }

  // ---------------------------------------------------------------------------------------------

  private startFlow(method: MethodKey, title: string, request: unknown, call: () => Promise<Step>): Promise<void> {
    this.activeMethod = method;
    this.step = null;
    return this.continueFlow(method, title, request, call);
  }

  /** Flow functions never throw; whatever they return is the next step. */
  private async continueFlow(method: MethodKey, title: string, request: unknown, call: () => Promise<Step>): Promise<void> {
    this.otpCode = '';
    this.otpDismissed = false;
    await this.run(method, title, request, async () => {
      this.step = await call();
      // An account change makes the card list stale; read it again.
      if (this.step.status === 'completed' && (method === 'link' || method === 'addCard' || method === 'removeCard')) {
        void this.getAccount();
      }
      return this.step;
    });
  }

  private async run(method: MethodKey, title: string, request: unknown, call: () => Promise<unknown>): Promise<void> {
    this.busy = true;
    const result = (this.results[method] ??= { status: 'loading', calls: [], open: true });
    result.status = 'loading';
    const http: HttpCall[] = [];
    this.currentHttp = http;
    try {
      const response = await call();
      this.record(method, title, request, withCause(response), outcomeOf(response), http);
    } catch (error) {
      // Only create and getAccount throw (PaywallSdkError).
      this.record(method, title, request, describeError(error), 'failed', http);
    } finally {
      this.busy = false;
      this.changes.detectChanges();
    }
  }

  private record(
    method: MethodKey,
    title: string,
    request: unknown,
    response: unknown,
    outcome: Call['outcome'],
    http: HttpCall[] = []
  ): void {
    const call: Call = { time: new Date(), title, request, response, outcome, http };
    const result = (this.results[method] ??= { status: outcome, calls: [], open: true });
    result.status = outcome;
    result.calls = [call, ...result.calls];
    this.logs = [Object.assign(call, { method }), ...this.logs];
  }

  private pickDefaultCard(): void {
    const cards = this.cards;
    const current = (alias: string) => cards.some((card) => card.alias === alias);
    const fallback = (cards.find((card) => card.isDefault) ?? cards[0])?.alias ?? '';
    if (!current(this.savedAlias)) this.savedAlias = fallback;
    if (!current(this.recurringAlias)) this.recurringAlias = fallback;
    if (!current(this.removeAlias)) this.removeAlias = fallback;
  }

  private requireSdk(): PaywallSdkInstance {
    if (!this.sdk) throw new Error("Önce SDK'yı başlatın (PaywallSDK.create).");
    return this.sdk;
  }
}

function outcomeOf(response: unknown): Call['outcome'] {
  const status = (response as { status?: unknown } | null)?.status;
  if (status === 'failed') return 'failed';
  if (status === 'otp_required' || status === 'redirect_3d') return 'waiting';
  return 'success';
}

function emptyCard(): NewCard {
  return { number: '', expMonth: '', expYear: '', cvv: '', holderName: '' };
}

function returnUrl(result: 'success' | 'fail'): string {
  return `${window.location.origin}${window.location.pathname}?${THREE_D_PARAM}=${result}`;
}

/** Keeps card numbers and tokens out of the request blocks and the log. */
function maskCard(card: NewCard): NewCard {
  const digits = String(card.number).replace(/\D/g, '');
  return { ...card, number: digits ? `${digits.slice(0, 6)}******${digits.slice(-4)}` : '', cvv: card.cvv ? '***' : '' };
}

function maskToken(token: string): string {
  return token.length > 12 ? `${token.slice(0, 6)}…${token.slice(-4)}` : token;
}

function withoutEmpty(customer: Customer): Customer | undefined {
  const entries = Object.entries(customer).filter(([, value]) => typeof value === 'string' && value.trim());
  return entries.length ? (Object.fromEntries(entries) as Customer) : undefined;
}

function describeError(error: unknown): unknown {
  if (error && typeof error === 'object' && 'code' in error) {
    const { name, code, message, origin, retryable, cause } = error as Record<string, unknown>;
    return { name, code, message, origin, retryable, ...(cause !== undefined && { cause: describeCause(cause) }) };
  }
  return error instanceof Error ? { name: error.name, message: error.message } : error;
}

/**
 * A failed step's cause (what Masterpass or Paywall actually answered) is not enumerable, so it
 * would not show in JSON; the page adds it for debugging.
 */
function withCause(response: unknown): unknown {
  if (!response || typeof response !== 'object') return response;
  const cause = (response as { cause?: unknown }).cause;
  return cause === undefined ? response : { ...response, cause: describeCause(cause) };
}

function describeCause(cause: unknown): unknown {
  return cause instanceof Error ? { name: cause.name, message: cause.message } : cause;
}
