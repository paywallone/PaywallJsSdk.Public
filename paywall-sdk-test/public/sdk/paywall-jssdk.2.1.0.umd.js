(function (global, factory) {
    typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
    typeof define === 'function' && define.amd ? define(['exports'], factory) :
    (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.PaywallSDK = {}));
})(this, (function (exports) { 'use strict';

    const PAYWALL_API_URLS = {
        dev: 'https://dev-payment-api.itspaywall.com',
        test: 'https://test-payment-api.itspaywall.com',
        prod: 'https://payment-api.paywall.com.tr',
    };
    const MASTERPASS_URLS = {
        test: 'https://mp-test-sdk.masterpassturkiye.com',
        uat: 'https://mp-uat-sdk.masterpassturkiye.com',
        prod: 'https://mp-sdk.masterpassturkiye.com',
    };
    function isEnvironment(value) {
        return value === 'dev' || value === 'test' || value === 'prod';
    }
    function paywallApiUrl(environment) {
        return PAYWALL_API_URLS[environment];
    }
    /**
     * The Masterpass session says which Masterpass environment the merchant is set up on; it wins over
     * the SDK environment (same order as 1.x).
     */
    function masterpassUrl(environment, flags) {
        if (flags.isProd === true)
            return MASTERPASS_URLS.prod;
        if (flags.isUat === true)
            return MASTERPASS_URLS.uat;
        if (flags.isTest === true)
            return MASTERPASS_URLS.test;
        return environment === 'prod' ? MASTERPASS_URLS.prod : MASTERPASS_URLS.test;
    }

    /**
     * Messages for the codes the SDK returns: its own, the Masterpass catalog (masterpass/error-catalog.ts,
     * R21), and fallbacks for Paywall/Masterpass errors that arrive without a description.
     */
    const MESSAGES = {
        INVALID_OPTIONS: {
            tr: 'SDK başlatma parametreleri geçersiz.',
            en: 'Invalid SDK options.',
        },
        INVALID_PARAMETER: {
            tr: 'Geçersiz parametre.',
            en: 'Invalid parameter.',
        },
        INVALID_CARD_NUMBER: {
            tr: 'Kart numarası geçersiz.',
            en: 'Card number is invalid.',
        },
        INVALID_EXPIRY_DATE: {
            tr: 'Son kullanma tarihi geçersiz.',
            en: 'Expiry date is invalid.',
        },
        INVALID_CVV: {
            tr: 'Güvenlik kodu geçersiz.',
            en: 'Security code is invalid.',
        },
        INVALID_CARD_HOLDER_NAME: {
            tr: 'Kart üzerindeki isim girilmelidir.',
            en: 'Card holder name is required.',
        },
        INVALID_CARD_ALIAS: {
            tr: 'Kart adı geçersiz. Kart adı boş olamaz ve kart numarası içeremez.',
            en: 'Invalid card alias. It cannot be empty or contain the card number.',
        },
        NETWORK_ERROR: {
            tr: 'Bağlantı hatası. Lütfen tekrar deneyin.',
            en: 'Network error. Please try again.',
        },
        TIMEOUT: {
            tr: 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.',
            en: 'The request timed out. Please try again.',
        },
        INVALID_RESPONSE: {
            tr: 'Sunucudan beklenmeyen bir cevap geldi.',
            en: 'Unexpected response from the server.',
        },
        SESSION_EXPIRED: {
            tr: 'Oturumun süresi doldu. Sayfayı yenileyip tekrar deneyin.',
            en: 'The session has expired. Refresh the page and try again.',
        },
        MASTERPASS_SESSION_MISSING: {
            tr: 'Temp token bir Masterpass oturumu taşımıyor.',
            en: 'The temp token carries no Masterpass session.',
        },
        BROWSER_REQUIRED: {
            tr: 'Masterpass işlemleri yalnızca tarayıcıda çalışır.',
            en: 'Masterpass operations run only in a browser.',
        },
        MARK_FAILED: {
            tr: 'İşlem bildirimi Paywall’a ulaştırılamadı. Lütfen tekrar deneyin.',
            en: 'The notification could not reach Paywall. Please try again.',
        },
        INVALID_3D_URL: {
            tr: '3D doğrulama adresi geçersiz.',
            en: 'The 3D verification address is invalid.',
        },
        UNSUPPORTED_VERIFICATION: {
            tr: 'Bu işlem için istenen doğrulama türü desteklenmiyor.',
            en: 'The verification requested for this operation is not supported.',
        },
        CODE_LOCKED: {
            tr: 'Doğrulama kodu kapandı ve yeni kod istenemiyor. Lütfen işlemi baştan başlatın.',
            en: 'The code is locked and no new code can be requested. Please start again.',
        },
        AUTHENTICATION_FAILED: {
            tr: 'Ödeme doğrulanamadı. Lütfen tekrar deneyin.',
            en: 'The payment could not be authenticated. Please try again.',
        },
        PAYMENT_MISMATCH: {
            tr: 'Ödeme bilgileri doğrulanamadı. Lütfen ödemeyi baştan başlatın.',
            en: 'The payment details could not be verified. Please start the payment again.',
        },
        INTEGRATION_ERROR: {
            tr: 'Ödeme şu anda alınamıyor. Lütfen daha sonra tekrar deneyin.',
            en: 'Payment cannot be taken right now. Please try again later.',
        },
        ACCOUNT_NOT_FOUND: {
            tr: 'Masterpass hesabı bulunamadı.',
            en: 'No Masterpass account was found.',
        },
        ACCOUNT_NOT_LINKED: {
            tr: 'Masterpass hesabınız bu iş yerine bağlı değil.',
            en: 'Your Masterpass account is not linked to this merchant.',
        },
        ACCOUNT_UNAVAILABLE: {
            tr: 'Masterpass hesabınız şu anda kullanılamıyor.',
            en: 'Your Masterpass account cannot be used right now.',
        },
        ACCOUNT_IN_USE: {
            tr: 'Bu kullanıcı başka bir Masterpass hesabına bağlı.',
            en: 'This user is already linked to another Masterpass account.',
        },
        ACCOUNT_LINKED_TO_OTHER_USER: {
            tr: 'Bu telefon numarasının Masterpass hesabı bu sitede başka bir üyeliğe bağlı.',
            en: 'The Masterpass account of this phone number is linked to another membership on this site.',
        },
        PHONE_NUMBER_CHANGED: {
            tr: 'Masterpass hesabınızdaki telefon numarası güncel değil.',
            en: 'The phone number on your Masterpass account is out of date.',
        },
        CARD_NOT_FOUND: {
            tr: 'Kart bulunamadı.',
            en: 'The card was not found.',
        },
        CARD_ALREADY_EXISTS: {
            tr: 'Bu kart hesabınızda zaten kayıtlı.',
            en: 'This card is already saved to your account.',
        },
        CARD_ALIAS_IN_USE: {
            tr: 'Bu kart adı başka bir kartta kullanılıyor. Lütfen başka bir ad girin.',
            en: 'This card alias is used by another card. Please choose another one.',
        },
        MAX_NUMBER_OF_CARDS_REACHED: {
            tr: 'Hesabınız en fazla kart sayısına ulaştı.',
            en: 'Your account has reached the maximum number of cards.',
        },
        CARD_NOT_SUPPORTED: {
            tr: 'Bu kart bu işlem için kullanılamıyor. Lütfen başka bir kart deneyin.',
            en: 'This card cannot be used for this operation. Please try another card.',
        },
        VERIFICATION_FAILED: {
            tr: 'Doğrulama başarısız oldu. Lütfen tekrar deneyin.',
            en: 'Verification failed. Please try again.',
        },
        TOO_MANY_CODE_REQUESTS: {
            tr: 'Kısa sürede çok fazla kod istendi. Lütfen biraz bekleyip tekrar deneyin.',
            en: 'Too many codes were requested. Please wait a moment and try again.',
        },
        BANK_UNAVAILABLE: {
            tr: 'Bankaya şu anda ulaşılamıyor. Lütfen tekrar deneyin.',
            en: 'The bank cannot be reached right now. Please try again.',
        },
        INTENT_NOT_FOUND: {
            tr: 'Ödeme bulunamadı. Lütfen ödemeyi yeniden başlatın.',
            en: 'The payment was not found. Please start the payment again.',
        },
        INTENT_ALREADY_USED: {
            tr: 'Bu ödeme zaten başlatıldı. Lütfen ödemeyi yeniden başlatın.',
            en: 'This payment has already been started. Please start the payment again.',
        },
        INTENT_USER_MISMATCH: {
            tr: 'Ödeme bu kullanıcıya ait değil.',
            en: 'This payment does not belong to this user.',
        },
        INTENT_TYPE_MISMATCH: {
            tr: 'Bu intent bu işlem için kullanılamaz.',
            en: 'This intent cannot be used for this operation.',
        },
        FRAUD_REJECTED: {
            tr: 'Ödeme güvenlik kontrolünden geçmedi.',
            en: 'The payment did not pass the security check.',
        },
        FRAUD_TIMEOUT: {
            tr: 'Ödemenin güvenlik kontrolü tamamlanamadı. Lütfen tekrar deneyin.',
            en: 'The security check of the payment could not be completed. Please try again.',
        },
        RECURRING_ALREADY_EXISTS: {
            tr: 'Bu kartla bu talimat zaten verilmiş.',
            en: 'This recurring order already exists for this card.',
        },
        RECURRING_NOT_FOUND: {
            tr: 'Talimat bulunamadı ya da artık güncellenemiyor.',
            en: 'The recurring order was not found or can no longer be updated.',
        },
        PAYMENT_IN_PROGRESS: {
            tr: 'Bu sipariş için devam eden bir ödeme var. Lütfen siparişin durumunu kontrol edin.',
            en: 'A payment for this order is already in progress. Please check the order status.',
        },
        INTENT_PAID: {
            tr: 'Bu ödeme zaten alındı.',
            en: 'This payment has already been made.',
        },
        PAYWALL_ERROR: {
            tr: 'İşlem şu anda tamamlanamadı. Lütfen tekrar deneyin.',
            en: 'The request could not be completed right now. Please try again.',
        },
        MASTERPASS_ERROR: {
            tr: 'İşlem Masterpass tarafından reddedildi.',
            en: 'Masterpass rejected the request.',
        },
        UNEXPECTED_ERROR: {
            tr: 'Beklenmeyen bir hata oluştu.',
            en: 'An unexpected error occurred.',
        },
    };
    function sdkMessage(code, language) {
        const entry = MESSAGES[code] ?? MESSAGES.UNEXPECTED_ERROR;
        return entry[language];
    }

    /**
     * Codes for which trying again cannot help: the order is paid or being paid, the intent belongs to
     * someone else or is of the other kind, the fraud check rejected the payment, the recurring order
     * exists or is gone, the merchant setup is wrong, or the session is over (a new temp token is needed).
     * Every other failure is retryable. One intent allows one init, so every retry starts with a new
     * intent from the merchant server.
     */
    const NON_RETRYABLE_CODES = new Set([
        'INTENT_PAID',
        'INTENT_USER_MISMATCH',
        'INTENT_TYPE_MISMATCH',
        'PAYMENT_IN_PROGRESS',
        'FRAUD_REJECTED',
        'RECURRING_ALREADY_EXISTS',
        'RECURRING_NOT_FOUND',
        'INTEGRATION_ERROR',
        'SESSION_EXPIRED',
    ]);
    /**
     * Thrown by the data functions (create, getAccount). Flow functions never throw;
     * they turn the same fields into a failed step.
     */
    class PaywallSdkError extends Error {
        constructor(code, message, origin, cause) {
            super(message);
            this.name = 'PaywallSdkError';
            this.code = code;
            this.origin = origin;
            this.retryable = !NON_RETRYABLE_CODES.has(code);
            if (cause !== undefined)
                Object.defineProperty(this, 'cause', { value: cause, configurable: true });
        }
    }
    /** An error the SDK itself raises, with its message from the catalog. */
    function sdkError(code, language, origin = 'SDK', cause) {
        return new PaywallSdkError(code, sdkMessage(code, language), origin, cause);
    }
    /** Wraps anything thrown inside the SDK; programming errors surface as UNEXPECTED_ERROR with their cause. */
    function toSdkError(error, language) {
        if (error instanceof PaywallSdkError)
            return error;
        return sdkError('UNEXPECTED_ERROR', language, 'SDK', error);
    }

    class PaywallHttp {
        constructor(baseUrl, timeoutMs, language) {
            this.baseUrl = baseUrl;
            this.timeoutMs = timeoutMs;
            this.language = language;
        }
        /**
         * Transport failures throw; a Paywall answer, successful or not, is returned for the caller to judge.
         * HTTP 401 means the temp token is no longer accepted.
         */
        async send(request) {
            const url = new URL(request.path, this.baseUrl);
            for (const [key, value] of Object.entries(request.query ?? {}))
                url.searchParams.set(key, value);
            // The timeout covers the body too: a server that sends headers and then stalls must not hang the page.
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), this.timeoutMs);
            let json;
            let httpStatus;
            try {
                const response = await fetch(url.toString(), {
                    method: request.method,
                    headers: {
                        Accept: 'application/json',
                        ...(request.body !== undefined && { 'Content-Type': 'application/json' }),
                        ...request.headers,
                    },
                    ...(request.body !== undefined && { body: JSON.stringify(request.body) }),
                    signal: controller.signal,
                });
                if (response.status === 401)
                    throw sdkError('SESSION_EXPIRED', this.language, 'PAYWALL');
                httpStatus = response.status;
                json = await response.json();
            }
            catch (error) {
                if (error instanceof PaywallSdkError)
                    throw error;
                if (controller.signal.aborted)
                    throw sdkError('TIMEOUT', this.language);
                if (error instanceof SyntaxError)
                    throw sdkError('INVALID_RESPONSE', this.language, 'PAYWALL');
                throw sdkError('NETWORK_ERROR', this.language);
            }
            finally {
                clearTimeout(timer);
            }
            const envelope = readEnvelope(json);
            if (!envelope)
                throw sdkError('INVALID_RESPONSE', this.language, 'PAYWALL');
            return { ...envelope, httpStatus };
        }
    }
    function readEnvelope(json) {
        if (!json || typeof json !== 'object')
            return null;
        const raw = json;
        const result = raw.Result ?? raw.result;
        if (typeof result !== 'boolean')
            return null;
        const errorCode = raw.ErrorCode ?? raw.errorCode;
        const message = raw.Message ?? raw.message;
        return {
            result,
            errorCode: errorCode === undefined || errorCode === null ? undefined : String(errorCode),
            message: typeof message === 'string' && message.trim() ? message : undefined,
            body: (raw.Body ?? raw.body),
        };
    }
    /**
     * Paywall's error codes (numbers, from the backend) that the page acts on. Any other Paywall error
     * becomes PAYWALL_ERROR with the SDK's message (R21): Paywall's codes are internal and its messages
     * are written for developers, not for the payer.
     */
    const PAYWALL_ERROR_CODES = new Map([
        // Not found, used or expired: every attempt needs a new intent.
        ['100', 'INTENT_NOT_FOUND'],
        // Recurring init: another init took the intent at the same moment.
        ['102', 'INTENT_ALREADY_USED'],
        // Payment init: a payment was already opened with the intent.
        ['104', 'INTENT_ALREADY_USED'],
        ['107', 'INTENT_USER_MISMATCH'],
        // A payment intent given to recurring, or a recurring intent to payment.
        ['108', 'INTENT_TYPE_MISMATCH'],
        ['98', 'PAYMENT_IN_PROGRESS'],
        ['99', 'PAYMENT_IN_PROGRESS'],
        ['66', 'INTEGRATION_ERROR'],
    ]);
    /** codes: the service's own codes on top of PAYWALL_ERROR_CODES (the same number can mean another thing elsewhere). */
    function paywallError(envelope, language, codes = PAYWALL_ERROR_CODES) {
        const original = envelope.errorCode && envelope.errorCode !== '0' ? envelope.errorCode : undefined;
        const detail = Object.freeze({
            code: original,
            message: envelope.message,
            httpStatus: envelope.httpStatus,
        });
        const code = (original === undefined ? undefined : codes.get(original)) ?? 'PAYWALL_ERROR';
        return sdkError(code, language, 'PAYWALL', detail);
    }

    /**
     * Session expiry date helpers.
     *
     * Paywall/Masterpass SessionExpiryDate genelde timezone'suz İstanbul saati gelir:
     *   "2026-08-31T13:54:28"
     * Bazen offset'li de gelebilir:
     *   "2026-09-01T13:39:27.9870283+03:00"
     *
     * Karşılaştırma her zaman UTC epoch (ms) üzerinden yapılır.
     * Date.now() zaten UTC epoch'tur; API tarihi timezone'suzsa İstanbul (UTC+3) kabul edilir.
     */
    /** Turkey / Istanbul fixed offset (UTC+3, DST yok). */
    const ISTANBUL_OFFSET = '+03:00';
    /**
     * Date-time string'inde açık timezone (Z veya ±HH:MM / ±HHMM) var mı?
     */
    function hasExplicitTimezone(dateTime) {
        return /([zZ]|[+-]\d{2}:\d{2}|[+-]\d{4})$/.test(dateTime);
    }
    /**
     * Session / token expiry string'ini UTC epoch (ms) olarak parse eder.
     * Timezone yoksa İstanbul (UTC+3) kabul edilir.
     *
     * @returns number - UTC timestamp ms, parse edilemezse NaN
     */
    function parseExpiryToUtcMs(dateTime) {
        const trimmed = (dateTime ?? '').trim();
        if (!trimmed) {
            return NaN;
        }
        // Fractional seconds > 3 digit bazı engine'lerde Invalid Date verebilir → 3'e kısalt
        // örn: 2026-09-01T13:39:27.9870283+03:00
        const normalized = trimmed.replace(/(\.\d{3})\d+(?=(Z|[+-]\d{2}:?\d{2})?$)/i, '$1');
        const withTimezone = hasExplicitTimezone(normalized)
            ? normalized
            : `${normalized}${ISTANBUL_OFFSET}`;
        return new Date(withTimezone).getTime();
    }
    /**
     * Expiry geçmiş mi? (UTC epoch karşılaştırması)
     * Parse edilemeyen tarih → expired kabul edilir.
     */
    function isExpiryPassedUtc(dateTime) {
        const expiryUtcMs = parseExpiryToUtcMs(dateTime);
        if (Number.isNaN(expiryUtcMs)) {
            return true;
        }
        return Date.now() >= expiryUtcMs;
    }

    /**
     * What the temp token resolves to. Account data (phone, user id) comes from here, never from the
     * page (PRD 4.9, R11). Held per SDK instance.
     */
    class Session {
        constructor(language, 
        /** The verified temp token; Paywall calls are authorised with it. */
        token, tokenExpiresAt, sessionId, sessionExpiresAt, 
        /** Masterpass session token (about 15 minutes); account operations use it. */
        masterpassToken, merchantId, terminalGroupId, userId, userPhone, masterpassEndpoint) {
            this.language = language;
            this.token = token;
            this.tokenExpiresAt = tokenExpiresAt;
            this.sessionExpiresAt = sessionExpiresAt;
            this.masterpassToken = masterpassToken;
            this.merchantId = merchantId;
            this.terminalGroupId = terminalGroupId;
            this.userId = userId;
            this.userPhone = userPhone;
            this.masterpassEndpoint = masterpassEndpoint;
            /** The payer's saved cards from the last getAccount; paying with one needs its BIN and mask. */
            this.savedCards = new Map();
            /** Whether savedCards holds a list read since the last change; an empty list is a list too. */
            this.cardsRead = false;
            this.sessionId = sessionId;
        }
        static fromVerify(body, environment, language) {
            const token = body.Token?.trim();
            if (!token)
                throw sdkError('INVALID_RESPONSE', language, 'PAYWALL');
            const mp = body.Masterpass;
            if (!mp?.SessionId || !mp.MasterpassToken || !mp.MasterpassMerchantId || !mp.UserId || !mp.UserPhone) {
                throw sdkError('MASTERPASS_SESSION_MISSING', language, 'PAYWALL');
            }
            return new Session(language, token, body.ExpiryDateTime, mp.SessionId, mp.SessionExpiryDate, mp.MasterpassToken, mp.MasterpassMerchantId, mp.MasterpassTerminalGroupId || undefined, mp.UserId, mp.UserPhone, masterpassUrl(environment, { isProd: mp.IsProd, isUat: mp.IsUat, isTest: mp.IsTest }));
        }
        rememberCards(cards) {
            this.savedCards = new Map(cards.map((card) => [card.alias, card]));
            this.cardsRead = true;
        }
        get knowsCards() {
            return this.cardsRead;
        }
        savedCard(alias) {
            return this.savedCards.get(alias);
        }
        /** After a card is added, removed or the account linked; the next lookup reads the list again. */
        forgetCards() {
            this.savedCards.clear();
            this.cardsRead = false;
        }
        /** Whether a saved card has this alias, letter case aside (Masterpass may not tell them apart). */
        hasCardAlias(alias) {
            const wanted = alias.toLocaleLowerCase('tr-TR');
            for (const saved of this.savedCards.keys()) {
                if (saved.toLocaleLowerCase('tr-TR') === wanted)
                    return true;
            }
            return false;
        }
        /** Headers that authorise a Paywall call with the temp token (1.x sends both). */
        get paywallAuth() {
            return { token: this.token, Authorization: `Bearer ${this.token}` };
        }
        /**
         * Payment needs only the temp token: Paywall checks and renews the Masterpass session and hands
         * out a fresh Masterpass token. Account operations use the session's own Masterpass token, which
         * expires with the session (PRD 5.12).
         */
        assertActive(scope) {
            const expired = (this.tokenExpiresAt !== undefined && isExpiryPassedUtc(this.tokenExpiresAt)) ||
                (scope === 'account' && this.sessionExpiresAt !== undefined && isExpiryPassedUtc(this.sessionExpiresAt));
            if (expired)
                throw sdkError('SESSION_EXPIRED', this.language);
        }
    }

    function installMasterpassSdk(fetch) {
    !function n(o,i,a){function s(e,t){if(!i[e]){if(!o[e]){var r="function"==typeof require&&require;if(!t&&r)return r(e,true);if(c)return c(e,true);throw (t=new Error("Cannot find module '"+e+"'")).code="MODULE_NOT_FOUND",t}r=i[e]={exports:{}},o[e][0].call(r.exports,function(t){return s(o[e][1][t]||t)},r,r.exports,n,o,i,a);}return i[e].exports}for(var c="function"==typeof require&&require,t=0;t<a.length;t++)s(a[t]);return s}({1:[function(t,e,r){function o(t){return (o="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(t){return typeof t}:function(t){return t&&"function"==typeof Symbol&&t.constructor===Symbol&&t!==Symbol.prototype?"symbol":typeof t})(t)}function i(t,e){for(var r=0;r<e.length;r++){var n=e[r];n.enumerable=n.enumerable||false,n.configurable=true,"value"in n&&(n.writable=true),Object.defineProperty(t,function(t){t=function(t,e){if("object"!==o(t)||null===t)return t;var r=t[Symbol.toPrimitive];if(void 0===r)return ("string"===e?String:Number)(t);r=r.call(t,e);if("object"!==o(r))return r;throw new TypeError("@@toPrimitive must return a primitive value.")}(t,"string");return "symbol"===o(t)?t:String(t)}(n.key),n);}}Object.defineProperty(r,"__esModule",{value:true}),r.default=void 0;r.default=function(){function t(){if(!(this instanceof t))throw new TypeError("Cannot call a class as a function")}var e,r;return e=t,(r=[{key:"encrypt",value:function(t){return T.encrypt(t)}}])&&i(e.prototype,r),Object.defineProperty(e,"prototype",{writable:false}),t}();function m(t,e,r){null!=t&&("number"==typeof t?this.fromNumber(t,e,r):null==e&&"string"!=typeof t?this.fromString(t,256):this.fromString(t,e));}function g(){return new m(null)}r="Microsoft Internet Explorer"==navigator.appName?(m.prototype.am=function(t,e,r,n,o,i){for(var a=32767&e,s=e>>15;0<=--i;){var c=32767&this[t],u=this[t++]>>15,l=s*c+u*a;o=((c=a*c+((32767&l)<<15)+r[n]+(1073741823&o))>>>30)+(l>>>15)+s*u+(o>>>30),r[n++]=1073741823&c;}return o},30):"Netscape"!=navigator.appName?(m.prototype.am=function(t,e,r,n,o,i){for(;0<=--i;){var a=e*this[t++]+r[n]+o;o=Math.floor(a/67108864),r[n++]=67108863&a;}return o},26):(m.prototype.am=function(t,e,r,n,o,i){for(var a=16383&e,s=e>>14;0<=--i;){var c=16383&this[t],u=this[t++]>>14,l=s*c+u*a;o=((c=a*c+((16383&l)<<14)+r[n]+o)>>28)+(l>>14)+s*u,r[n++]=268435455&c;}return o},28),m.prototype.DB=r,m.prototype.DM=(1<<r)-1,m.prototype.DV=1<<r;m.prototype.FV=Math.pow(2,52),m.prototype.F1=52-r,m.prototype.F2=2*r-52;for(var n="0123456789abcdefghijklmnopqrstuvwxyz",c=new Array,a="0".charCodeAt(0),s=0;s<=9;++s)c[a++]=s;for(a="a".charCodeAt(0),s=10;s<36;++s)c[a++]=s;for(a="A".charCodeAt(0),s=10;s<36;++s)c[a++]=s;function u(t){return n.charAt(t)}function l(t){var e=g();return e.fromInt(t),e}function b(t){var e,r=1;return 0!=(e=t>>>16)&&(t=e,r+=16),0!=(e=t>>8)&&(t=e,r+=8),0!=(e=t>>4)&&(t=e,r+=4),0!=(e=t>>2)&&(t=e,r+=2),0!=(e=t>>1)&&(t=e,r+=1),r}function h(t){this.m=t;}function f(t){this.m=t,this.mp=t.invDigit(),this.mpl=32767&this.mp,this.mph=this.mp>>15,this.um=(1<<t.DB-15)-1,this.mt2=2*t.t;}function p(){this.i=0,this.j=0,this.S=new Array;}h.prototype.convert=function(t){return t.s<0||0<=t.compareTo(this.m)?t.mod(this.m):t},h.prototype.revert=function(t){return t},h.prototype.reduce=function(t){t.divRemTo(this.m,null,t);},h.prototype.mulTo=function(t,e,r){t.multiplyTo(e,r),this.reduce(r);},h.prototype.sqrTo=function(t,e){t.squareTo(e),this.reduce(e);},f.prototype.convert=function(t){var e=g();return t.abs().dlShiftTo(this.m.t,e),e.divRemTo(this.m,null,e),t.s<0&&0<e.compareTo(m.ZERO)&&this.m.subTo(e,e),e},f.prototype.revert=function(t){var e=g();return t.copyTo(e),this.reduce(e),e},f.prototype.reduce=function(t){for(;t.t<=this.mt2;)t[t.t++]=0;for(var e=0;e<this.m.t;++e){var r=32767&t[e],n=r*this.mpl+((r*this.mph+(t[e]>>15)*this.mpl&this.um)<<15)&t.DM;for(t[r=e+this.m.t]+=this.m.am(0,n,t,e,0,this.m.t);t[r]>=t.DV;)t[r]-=t.DV,t[++r]++;}t.clamp(),t.drShiftTo(this.m.t,t),0<=t.compareTo(this.m)&&t.subTo(this.m,t);},f.prototype.mulTo=function(t,e,r){t.multiplyTo(e,r),this.reduce(r);},f.prototype.sqrTo=function(t,e){t.squareTo(e),this.reduce(e);},m.prototype.copyTo=function(t){for(var e=this.t-1;0<=e;--e)t[e]=this[e];t.t=this.t,t.s=this.s;},m.prototype.fromInt=function(t){this.t=1,this.s=t<0?-1:0,0<t?this[0]=t:t<-1?this[0]=t+this.DV:this.t=0;},m.prototype.fromString=function(t,e){var r;if(16==e)r=4;else if(8==e)r=3;else if(256==e)r=8;else if(2==e)r=1;else if(32==e)r=5;else {if(4!=e)return void this.fromRadix(t,e);r=2;}this.t=0,this.s=0;for(var n,o=t.length,i=false,a=0;0<=--o;){var s=8==r?255&t[o]:(s=o,null==(n=c[(n=t).charCodeAt(s)])?-1:n);s<0?"-"==t.charAt(o)&&(i=true):(i=false,0==a?this[this.t++]=s:a+r>this.DB?(this[this.t-1]|=(s&(1<<this.DB-a)-1)<<a,this[this.t++]=s>>this.DB-a):this[this.t-1]|=s<<a,(a+=r)>=this.DB&&(a-=this.DB));}8==r&&0!=(128&t[0])&&(this.s=-1,0<a)&&(this[this.t-1]|=(1<<this.DB-a)-1<<a),this.clamp(),i&&m.ZERO.subTo(this,this);},m.prototype.clamp=function(){for(var t=this.s&this.DM;0<this.t&&this[this.t-1]==t;)--this.t;},m.prototype.dlShiftTo=function(t,e){for(var r=this.t-1;0<=r;--r)e[r+t]=this[r];for(r=t-1;0<=r;--r)e[r]=0;e.t=this.t+t,e.s=this.s;},m.prototype.drShiftTo=function(t,e){for(var r=t;r<this.t;++r)e[r-t]=this[r];e.t=Math.max(this.t-t,0),e.s=this.s;},m.prototype.lShiftTo=function(t,e){for(var r=t%this.DB,n=this.DB-r,o=(1<<n)-1,i=Math.floor(t/this.DB),a=this.s<<r&this.DM,s=this.t-1;0<=s;--s)e[s+i+1]=this[s]>>n|a,a=(this[s]&o)<<r;for(s=i-1;0<=s;--s)e[s]=0;e[i]=a,e.t=this.t+i+1,e.s=this.s,e.clamp();},m.prototype.rShiftTo=function(t,e){e.s=this.s;var r=Math.floor(t/this.DB);if(r>=this.t)e.t=0;else {var n=t%this.DB,o=this.DB-n,i=(1<<n)-1;e[0]=this[r]>>n;for(var a=r+1;a<this.t;++a)e[a-r-1]|=(this[a]&i)<<o,e[a-r]=this[a]>>n;0<n&&(e[this.t-r-1]|=(this.s&i)<<o),e.t=this.t-r,e.clamp();}},m.prototype.subTo=function(t,e){for(var r=0,n=0,o=Math.min(t.t,this.t);r<o;)n+=this[r]-t[r],e[r++]=n&this.DM,n>>=this.DB;if(t.t<this.t){for(n-=t.s;r<this.t;)n+=this[r],e[r++]=n&this.DM,n>>=this.DB;n+=this.s;}else {for(n+=this.s;r<t.t;)n-=t[r],e[r++]=n&this.DM,n>>=this.DB;n-=t.s;}e.s=n<0?-1:0,n<-1?e[r++]=this.DV+n:0<n&&(e[r++]=n),e.t=r,e.clamp();},m.prototype.multiplyTo=function(t,e){var r=this.abs(),n=t.abs(),o=r.t;for(e.t=o+n.t;0<=--o;)e[o]=0;for(o=0;o<n.t;++o)e[o+r.t]=r.am(0,n[o],e,o,0,r.t);e.s=0,e.clamp(),this.s!=t.s&&m.ZERO.subTo(e,e);},m.prototype.squareTo=function(t){for(var e=this.abs(),r=t.t=2*e.t;0<=--r;)t[r]=0;for(r=0;r<e.t-1;++r){var n=e.am(r,e[r],t,2*r,0,1);(t[r+e.t]+=e.am(r+1,2*e[r],t,2*r+1,n,e.t-r-1))>=e.DV&&(t[r+e.t]-=e.DV,t[r+e.t+1]=1);}0<t.t&&(t[t.t-1]+=e.am(r,e[r],t,2*r,0,1)),t.s=0,t.clamp();},m.prototype.divRemTo=function(t,e,r){var n=t.abs();if(!(n.t<=0)){var o=this.abs();if(o.t<n.t)null!=e&&e.fromInt(0),null!=r&&this.copyTo(r);else {null==r&&(r=g());var i=g(),a=this.s,t=t.s,s=this.DB-b(n[n.t-1]),c=(0<s?(n.lShiftTo(s,i),o.lShiftTo(s,r)):(n.copyTo(i),o.copyTo(r)),i.t),u=i[c-1];if(0!=u){var n=u*(1<<this.F1)+(1<c?i[c-2]>>this.F2:0),l=this.FV/n,h=(1<<this.F1)/n,f=1<<this.F2,p=r.t,d=p-c,v=null==e?g():e;for(i.dlShiftTo(d,v),0<=r.compareTo(v)&&(r[r.t++]=1,r.subTo(v,r)),m.ONE.dlShiftTo(c,v),v.subTo(i,i);i.t<c;)i[i.t++]=0;for(;0<=--d;){var y=r[--p]==u?this.DM:Math.floor(r[p]*l+(r[p-1]+f)*h);if((r[p]+=i.am(0,y,r,d,0,c))<y)for(i.dlShiftTo(d,v),r.subTo(v,r);r[p]<--y;)r.subTo(v,r);}null!=e&&(r.drShiftTo(c,e),a!=t)&&m.ZERO.subTo(e,e),r.t=c,r.clamp(),0<s&&r.rShiftTo(s,r),a<0&&m.ZERO.subTo(r,r);}}}},m.prototype.invDigit=function(){var t,e;return this.t<1||0==(1&(t=this[0]))?0:0<(e=(e=(e=(e=(e=3&t)*(2-(15&t)*e)&15)*(2-(255&t)*e)&255)*(2-((65535&t)*e&65535))&65535)*(2-t*e%this.DV)%this.DV)?this.DV-e:-e},m.prototype.isEven=function(){return 0==(0<this.t?1&this[0]:this.s)},m.prototype.exp=function(t,e){if(4294967295<t||t<1)return m.ONE;var r,n=g(),o=g(),i=e.convert(this),a=b(t)-1;for(i.copyTo(n);0<=--a;)e.sqrTo(n,o),0<(t&1<<a)?e.mulTo(o,i,n):(r=n,n=o,o=r);return e.revert(n)},m.prototype.toString=function(t){if(this.s<0)return "-"+this.negate().toString(t);var e;if(16==t)e=4;else if(8==t)e=3;else if(2==t)e=1;else if(32==t)e=5;else {if(4!=t)return this.toRadix(t);e=2;}var r,n=(1<<e)-1,o=false,i="",a=this.t,s=this.DB-a*this.DB%e;if(0<a--)for(s<this.DB&&0<(r=this[a]>>s)&&(o=true,i=u(r));0<=a;)s<e?(r=(this[a]&(1<<s)-1)<<e-s,r|=this[--a]>>(s+=this.DB-e)):(r=this[a]>>(s-=e)&n,s<=0&&(s+=this.DB,--a)),(o=0<r?true:o)&&(i+=u(r));return o?i:"0"},m.prototype.negate=function(){var t=g();return m.ZERO.subTo(this,t),t},m.prototype.abs=function(){return this.s<0?this.negate():this},m.prototype.compareTo=function(t){var e=this.s-t.s;if(0!=e)return e;var r=this.t;if(0!=(e=r-t.t))return this.s<0?-e:e;for(;0<=--r;)if(0!=(e=this[r]-t[r]))return e;return 0},m.prototype.bitLength=function(){return this.t<=0?0:this.DB*(this.t-1)+b(this[this.t-1]^this.s&this.DM)},m.prototype.mod=function(t){var e=g();return this.abs().divRemTo(t,null,e),this.s<0&&0<e.compareTo(m.ZERO)&&t.subTo(e,e),e},m.prototype.modPowInt=function(t,e){return e=new(t<256||e.isEven()?h:f)(e),this.exp(t,e)},m.ZERO=l(0),m.ONE=l(1),p.prototype.init=function(t){for(var e,r,n=0;n<256;++n)this.S[n]=n;for(n=e=0;n<256;++n)e=e+this.S[n]+t[n%t.length]&255,r=this.S[n],this.S[n]=this.S[e],this.S[e]=r;this.i=0,this.j=0;},p.prototype.next=function(){var t;return this.i=this.i+1&255,this.j=this.j+this.S[this.i]&255,t=this.S[this.i],this.S[this.i]=this.S[this.j],this.S[this.j]=t,this.S[t+this.S[this.i]&255]};var d,v=256;function y(){var t;t=(new Date).getTime(),w[D++]^=255&t,w[D++]^=t>>8&255,w[D++]^=t>>16&255,w[D++]^=t>>24&255,v<=D&&(D-=v);}if(null==w){var w=new Array,D=0;if(window.crypto&&window.crypto.getRandomValues){var S=new Uint8Array(32);for(window.crypto.getRandomValues(S),j=0;j<32;++j)w[D++]=S[j];}if("Netscape"==navigator.appName&&navigator.appVersion<"5"&&window.crypto)for(var E=window.crypto.random(32),j=0;j<E.length;++j)w[D++]=255&E.charCodeAt(j);for(;D<v;)j=Math.floor(65536*Math.random()),w[D++]=j>>>8,w[D++]=255&j;D=0,y();}function P(){if(null==d){for(y(),(d=new p).init(w),D=0;D<w.length;++D)w[D]=0;D=0;}return d.next()}function x(){}function O(){this.n=null,this.e=0,this.d=null,this.p=null,this.q=null,this.dmp1=null,this.dmq1=null,this.coeff=null;}x.prototype.nextBytes=function(t){for(var e=0;e<t.length;++e)t[e]=P();},O.prototype.doPublic=function(t){return t.modPowInt(this.e,this.n)},O.prototype.setPublic=function(t,e){null!=t&&null!=e&&0<t.length&&0<e.length?(this.n=new m(t,16),this.e=parseInt(e,16)):alert("Invalid RSA public key");},O.prototype.encrypt=function(t){return null==(t=function(t,e){if(e<t.length+11)return alert("Message too long for RSA"),null;for(var r=new Array,n=t.length-1;0<=n&&0<e;){var o=t.charCodeAt(n--);o<128?r[--e]=o:127<o&&o<2048?(r[--e]=63&o|128,r[--e]=o>>6|192):(r[--e]=63&o|128,r[--e]=o>>6&63|128,r[--e]=o>>12|224);}r[--e]=0;for(var i=new x,a=new Array;2<e;){for(a[0]=0;0==a[0];)i.nextBytes(a);r[--e]=a[0];}return r[--e]=2,r[--e]=0,new m(r)}(t,this.n.bitLength()+7>>3))||null==(t=this.doPublic(t))?null:0==(1&(t=t.toString(16)).length)?t:"0"+t};var T=new O;T.setPublic("F619C53A37BAB059C583DA9AC4E2920FFC9D57E00885E82F7A0863DEAC43CE06374E45A1417DAC907C6CAC0AF1DDF1D7152192FED7A1D9255C97BC27E420E0742B95ED3C53C62995F42CB6EEDB7B1FBDD3E4F4A4AA935650DA81E763CA7074690032F6A6AF72802CC50394C2AFA5C9450A990E6F969A38571C8BC9E381125D2BEEC348AF919D7374FF10DC3E0B4367566CE929AD6EA323A475A677EB41C20B42D44E82E8A53DD52334D927394FCADF09","03");},{}],2:[function(t,e,r){Object.defineProperty(r,"__esModule",{value:true}),r.Masterpass=void 0;var n=t("./utils/request.js"),o=t("./services/verifyService.js"),i=t("./services/accountService.js"),a=t("./services/paymentService.js"),t=t("./services/creditService.js");r.Masterpass=window.Masterpass={setEndpoint:n.Rest.setEndpoint,setToken:n.Rest.setToken,setApiVersion:n.Rest.setApiVersion,setLanguage:n.Rest.setLanguage,setMerchantId:n.Rest.setMerchantId,accountService:i.AccountService,verifyService:o.VerifyService,paymentService:a.PaymentService,creditService:t.CreditService};},{"./services/accountService.js":3,"./services/creditService.js":4,"./services/paymentService.js":5,"./services/verifyService.js":6,"./utils/request.js":7}],3:[function(t,e,r){Object.defineProperty(r,"__esModule",{value:true}),r.AccountService=void 0;var n,o=t("../utils/request.js"),i=(n=t("../libs/rsa.js"))&&n.__esModule?n:{default:n},a=t("../utils/utils.js");var s={endpoint:"/account"},c="/api/Account",u="/api/Card",l="/api/RecurringOrder";r.AccountService={setEndpoint:function(t){s.endpoint=t;},addUserId:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","currentUserId","newUserId"]),o.Rest.post(s.endpoint+c+"/AddUserId",t,e);},forgotPassword:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","lastSixDigitsOfCard","userId","authenticationMethod"]),o.Rest.post(s.endpoint+c+"/ForgotPassword",t,e);},linkToMerchant:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","userId"]),o.Rest.put(s.endpoint+c+"/LinkToMerchant",t,e);},updateUserId:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","currentUserId","newUserId"]),o.Rest.patch(s.endpoint+c+"/UserId",t,e);},updateUserMsisdn:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","userId","newMsisdn"]),o.Rest.patch(s.endpoint+c+"/Msisdn",t,e);},accountAccess:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","accountKeyType","userId"]),o.Rest.get(s.endpoint+u,t,e);},addCard:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0,r=t.cardNumber.replace(/\s/g,"");if(!a.Utils.validateCard(r))throw new Error("Kart numarası geçerli değil!");var n=new i.default;t.cardNumber=n.encrypt(r),t.cvv=n.encrypt(t.cvv.replace(/\s/g,"")),t.deviceFingerPrint="",t=a.Utils.operationParameters(t,["accountKey","accountKeyType","userId","requestReferenceNumber","cardNumber","expiryDate","accountAliasName","cardHolderName","cvv","deviceFingerPrint","additionalParams"]),o.Rest.post(s.endpoint+u,t,e);},removeCard:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","cardAlias"]),o.Rest.del(s.endpoint+u,t,e);},completeRegistration:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;(t=a.Utils.operationParameters(t,["accountKey","userId","accountAliasName","isMsisdnValidatedByMerchant"])).token=FlowDirectable.token,o.Rest.post(s.endpoint+"/api/PurchaseAndRegister",t,e);},recurringOrder:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","authenticationMethod","amountLimit","requestReferenceNumber","cardAlias","productId","expiryDate"]),o.Rest.post(s.endpoint+l,t,e);},recurringOrderUpdate:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","amountLimit","requestReferenceNumber","cardAlias","productId","expiryDate"]),o.Rest.put(s.endpoint+l,t,e);},recurringOrderDelete:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","authenticationMethod","authenticationMethod","amountLimit","requestReferenceNumber","cardAlias","productId"]),o.Rest.del(s.endpoint+l,t,e);}};},{"../libs/rsa.js":1,"../utils/request.js":7,"../utils/utils.js":8}],4:[function(t,e,r){Object.defineProperty(r,"__esModule",{value:true}),r.CreditService=void 0;var n,o=t("../utils/request.js"),i=(n=t("../libs/rsa.js"))&&n.__esModule?n:{default:n},a=t("../utils/utils.js");var s={endpoint:"/credit-bff"};r.CreditService={setEndpoint:function(t){s.endpoint=t;},loanGetUrl:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0,r=new i.default;t.cvc=r.encrypt(t.cvc.replace(/\s/g,"")),t.deviceFingerPrint="",t=a.Utils.operationParameters(t,["accountKey","userId","requestReferenceNo","amount","isMsisdnValidatedByMerchant","currencyCode","orderNo","terminalGroupId","cvc","acquirerIcaNumber","loanIssuerIcaNumber","accessToken","campaingCode","basket"]),o.Rest.post(s.endpoint+"/api/Loan/geturl",t,e);},overdraftQuery:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0,r=o.FlowDirectable.uri;o.Rest.get(s.endpoint+r,t,e);}};},{"../libs/rsa.js":1,"../utils/request.js":7,"../utils/utils.js":8}],5:[function(t,e,r){Object.defineProperty(r,"__esModule",{value:true}),r.PaymentService=void 0;var n,o=t("../utils/request.js"),i=(n=t("../libs/rsa.js"))&&n.__esModule?n:{default:n},a=t("../utils/utils.js");var s={endpoint:"/payment"};r.PaymentService={setEndpoint:function(t){s.endpoint=t;},payment:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0;t=a.Utils.operationParameters(t,["accountKey","authenticationMethod","amount","requestReferenceNo","cardAlias","cvc","orderNo","installmentCount","acquirerIcaNumber","terminalGroupId","currencyCode","paymentType","secure3DModel","subMerchant","rewardList","orderDetails","orderProductsDetails","buyerDetails","billDetails","deliveryDetails","otherDetails","mokaSubDealerDetails","terminal","customParameters","additionalParams"]),o.Rest.post(s.endpoint+"/api/Payment/request",t,e);},directPayment:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0,r=t.cardNumber.replace(/\s/g,"");if(!a.Utils.validateCard(r))throw new Error("Kart numarası geçerli değil!");var n=new i.default;t.cardNumber=n.encrypt(r),t.cvc=n.encrypt(t.cvc.replace(/\s/g,"")),t.deviceFingerPrint="",t=a.Utils.operationParameters(t,["accountKey","authenticationMethod","requestReferenceNo","cardNumber","cardHolderName","expiryDate","cvc","cardAlias","amount","orderNo","terminalGroupId","currencyCode","paymentType","acquirerIcaNumber","installmentCount","subMerchant","rewardList","orderDetails","buyerDetails","otherDetails","secure3DModel","mokaSubDealerDetails","deviceFingerPrint","orderProductsDetails","billDetails","deliveryDetails","terminal","customParameters","additionalParams"]),o.Rest.post(s.endpoint+"/api/DirectPayment/request",t,e);},registerAndPurchase:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0,r=t.cardNumber.replace(/\s/g,"");if(!a.Utils.validateCard(r))throw new Error("Kart numarası geçerli değil!");var n=new i.default;t.cardNumber=n.encrypt(r),t.cvc=n.encrypt(t.cvc.replace(/\s/g,"")),t.deviceFingerPrint="",t=a.Utils.operationParameters(t,["accountKey","accountKeyType","merchantUserId","authenticationMethod","requestReferenceNo","orderNo","acquirerIcaNumber","installmentCount","cardAlias","cardNumber","expiryDate","cvc","cardHolderName","amount","deviceFingerPrint","terminalGroupId","currencyCode","paymentType","subMerchant","rewardList","orderDetails","orderProductsDetails","buyerDetails","billDetails","deliveryDetails","otherDetails","secure3DModel","terminal","isMsisdnValidatedByMerchant","mokaSubDealerDetails","customParameters","additionalParams"]),o.Rest.post(s.endpoint+"/api/RegisterAndPurchase",t,e);}};},{"../libs/rsa.js":1,"../utils/request.js":7,"../utils/utils.js":8}],6:[function(t,e,r){Object.defineProperty(r,"__esModule",{value:true}),r.VerifyService=void 0;var o=t("../utils/request.js");function T(t){return (T="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(t){return typeof t}:function(t){return t&&"function"==typeof Symbol&&t.constructor===Symbol&&t!==Symbol.prototype?"symbol":typeof t})(t)}function A(){A=function(){return a};var c,a={},t=Object.prototype,u=t.hasOwnProperty,l=Object.defineProperty||function(t,e,r){t[e]=r.value;},e="function"==typeof Symbol?Symbol:{},n=e.iterator||"@@iterator",r=e.asyncIterator||"@@asyncIterator",o=e.toStringTag||"@@toStringTag";function i(t,e,r){return Object.defineProperty(t,e,{value:r,enumerable:true,configurable:true,writable:true}),t[e]}try{i({},"");}catch(c){i=function(t,e,r){return t[e]=r};}function s(t,e,r,n){var o,i,a,s,e=e&&e.prototype instanceof m?e:m,e=Object.create(e.prototype),n=new x(n||[]);return l(e,"_invoke",{value:(o=t,i=r,a=n,s=f,function(t,e){if(s===d)throw new Error("Generator is already running");if(s===v){if("throw"===t)throw e;return {value:c,done:true}}for(a.method=t,a.arg=e;;){var r=a.delegate;if(r){r=function t(e,r){var n=r.method,o=e.iterator[n];if(o===c)return r.delegate=null,"throw"===n&&e.iterator.return&&(r.method="return",r.arg=c,t(e,r),"throw"===r.method)||"return"!==n&&(r.method="throw",r.arg=new TypeError("The iterator does not provide a '"+n+"' method")),y;n=h(o,e.iterator,r.arg);if("throw"===n.type)return r.method="throw",r.arg=n.arg,r.delegate=null,y;o=n.arg;return o?o.done?(r[e.resultName]=o.value,r.next=e.nextLoc,"return"!==r.method&&(r.method="next",r.arg=c),r.delegate=null,y):o:(r.method="throw",r.arg=new TypeError("iterator result is not an object"),r.delegate=null,y)}(r,a);if(r){if(r===y)continue;return r}}if("next"===a.method)a.sent=a._sent=a.arg;else if("throw"===a.method){if(s===f)throw s=v,a.arg;a.dispatchException(a.arg);}else "return"===a.method&&a.abrupt("return",a.arg);s=d;r=h(o,i,a);if("normal"===r.type){if(s=a.done?v:p,r.arg===y)continue;return {value:r.arg,done:a.done}}"throw"===r.type&&(s=v,a.method="throw",a.arg=r.arg);}})}),e}function h(t,e,r){try{return {type:"normal",arg:t.call(e,r)}}catch(t){return {type:"throw",arg:t}}}a.wrap=s;var f="suspendedStart",p="suspendedYield",d="executing",v="completed",y={};function m(){}function g(){}function b(){}var e={},w=(i(e,n,function(){return this}),Object.getPrototypeOf),w=w&&w(w(O([]))),D=(w&&w!==t&&u.call(w,n)&&(e=w),b.prototype=m.prototype=Object.create(e));function S(t){["next","throw","return"].forEach(function(e){i(t,e,function(t){return this._invoke(e,t)});});}function E(a,s){var e;l(this,"_invoke",{value:function(r,n){function t(){return new s(function(t,e){!function e(t,r,n,o){var i,t=h(a[t],a,r);if("throw"!==t.type)return (r=(i=t.arg).value)&&"object"==T(r)&&u.call(r,"__await")?s.resolve(r.__await).then(function(t){e("next",t,n,o);},function(t){e("throw",t,n,o);}):s.resolve(r).then(function(t){i.value=t,n(i);},function(t){return e("throw",t,n,o)});o(t.arg);}(r,n,t,e);})}return e=e?e.then(t,t):t()}});}function j(t){var e={tryLoc:t[0]};1 in t&&(e.catchLoc=t[1]),2 in t&&(e.finallyLoc=t[2],e.afterLoc=t[3]),this.tryEntries.push(e);}function P(t){var e=t.completion||{};e.type="normal",delete e.arg,t.completion=e;}function x(t){this.tryEntries=[{tryLoc:"root"}],t.forEach(j,this),this.reset(true);}function O(e){if(e||""===e){var r,t=e[n];if(t)return t.call(e);if("function"==typeof e.next)return e;if(!isNaN(e.length))return r=-1,(t=function t(){for(;++r<e.length;)if(u.call(e,r))return t.value=e[r],t.done=false,t;return t.value=c,t.done=true,t}).next=t}throw new TypeError(T(e)+" is not iterable")}return l(D,"constructor",{value:g.prototype=b,configurable:true}),l(b,"constructor",{value:g,configurable:true}),g.displayName=i(b,o,"GeneratorFunction"),a.isGeneratorFunction=function(t){t="function"==typeof t&&t.constructor;return !!t&&(t===g||"GeneratorFunction"===(t.displayName||t.name))},a.mark=function(t){return Object.setPrototypeOf?Object.setPrototypeOf(t,b):(t.__proto__=b,i(t,o,"GeneratorFunction")),t.prototype=Object.create(D),t},a.awrap=function(t){return {__await:t}},S(E.prototype),i(E.prototype,r,function(){return this}),a.AsyncIterator=E,a.async=function(t,e,r,n,o){ void 0===o&&(o=Promise);var i=new E(s(t,e,r,n),o);return a.isGeneratorFunction(e)?i:i.next().then(function(t){return t.done?t.value:i.next()})},S(D),i(D,o,"Generator"),i(D,n,function(){return this}),i(D,"toString",function(){return "[object Generator]"}),a.keys=function(t){var e,r=Object(t),n=[];for(e in r)n.push(e);return n.reverse(),function t(){for(;n.length;){var e=n.pop();if(e in r)return t.value=e,t.done=false,t}return t.done=true,t}},a.values=O,x.prototype={constructor:x,reset:function(t){if(this.prev=0,this.next=0,this.sent=this._sent=c,this.done=false,this.delegate=null,this.method="next",this.arg=c,this.tryEntries.forEach(P),!t)for(var e in this)"t"===e.charAt(0)&&u.call(this,e)&&!isNaN(+e.slice(1))&&(this[e]=c);},stop:function(){this.done=true;var t=this.tryEntries[0].completion;if("throw"===t.type)throw t.arg;return this.rval},dispatchException:function(r){if(this.done)throw r;var n=this;function t(t,e){return i.type="throw",i.arg=r,n.next=t,e&&(n.method="next",n.arg=c),!!e}for(var e=this.tryEntries.length-1;0<=e;--e){var o=this.tryEntries[e],i=o.completion;if("root"===o.tryLoc)return t("end");if(o.tryLoc<=this.prev){var a=u.call(o,"catchLoc"),s=u.call(o,"finallyLoc");if(a&&s){if(this.prev<o.catchLoc)return t(o.catchLoc,true);if(this.prev<o.finallyLoc)return t(o.finallyLoc)}else if(a){if(this.prev<o.catchLoc)return t(o.catchLoc,true)}else {if(!s)throw new Error("try statement without catch or finally");if(this.prev<o.finallyLoc)return t(o.finallyLoc)}}}},abrupt:function(t,e){for(var r=this.tryEntries.length-1;0<=r;--r){var n=this.tryEntries[r];if(n.tryLoc<=this.prev&&u.call(n,"finallyLoc")&&this.prev<n.finallyLoc){var o=n;break}}var i=(o=o&&("break"===t||"continue"===t)&&o.tryLoc<=e&&e<=o.finallyLoc?null:o)?o.completion:{};return i.type=t,i.arg=e,o?(this.method="next",this.next=o.finallyLoc,y):this.complete(i)},complete:function(t,e){if("throw"===t.type)throw t.arg;return "break"===t.type||"continue"===t.type?this.next=t.arg:"return"===t.type?(this.rval=this.arg=t.arg,this.method="return",this.next="end"):"normal"===t.type&&e&&(this.next=e),y},finish:function(t){for(var e=this.tryEntries.length-1;0<=e;--e){var r=this.tryEntries[e];if(r.finallyLoc===t)return this.complete(r.completion,r.afterLoc),P(r),y}},catch:function(t){for(var e=this.tryEntries.length-1;0<=e;--e){var r,n,o=this.tryEntries[e];if(o.tryLoc===t)return "throw"===(r=o.completion).type&&(n=r.arg,P(o)),n}throw new Error("illegal catch attempt")},delegateYield:function(t,e,r){return this.delegate={iterator:O(t),resultName:e,nextLoc:r},"next"===this.method&&(this.arg=c),y}},a}function c(t,e,r,n,o,i,a){try{var s=t[i](a),c=s.value;}catch(t){return void r(t)}s.done?e(c):Promise.resolve(c).then(n,o);}var i={endpoint:"/user-authorization"},a="/api/Otp";r.VerifyService={setEndpoint:function(t){i.endpoint=t;},verifyOtp:function(){var t=0<arguments.length&&void 0!==arguments[0]?arguments[0]:{},e=1<arguments.length?arguments[1]:void 0,r=o.FlowDirectable.uri;t.token=o.FlowDirectable.token,o.Rest.post(r,t,e);},resendOtp:function(){return n.apply(this,arguments)}};function n(){var s;return s=A().mark(function t(){var e,r,n=arguments;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:e=0<n.length&&void 0!==n[0]?n[0]:{},r=1<n.length?n[1]:void 0,o.Rest.post(i.endpoint+a+"/resend",e,r);case 3:case "end":return t.stop()}},t)}),(n=function(){var t=this,a=arguments;return new Promise(function(e,r){var n=s.apply(t,a);function o(t){c(n,e,r,o,i,"next",t);}function i(t){c(n,e,r,o,i,"throw",t);}o(void 0);})}).apply(this,arguments)}},{"../utils/request.js":7}],7:[function(t,e,r){function T(t){return (T="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(t){return typeof t}:function(t){return t&&"function"==typeof Symbol&&t.constructor===Symbol&&t!==Symbol.prototype?"symbol":typeof t})(t)}function A(){A=function(){return a};var c,a={},t=Object.prototype,u=t.hasOwnProperty,l=Object.defineProperty||function(t,e,r){t[e]=r.value;},e="function"==typeof Symbol?Symbol:{},n=e.iterator||"@@iterator",r=e.asyncIterator||"@@asyncIterator",o=e.toStringTag||"@@toStringTag";function i(t,e,r){return Object.defineProperty(t,e,{value:r,enumerable:true,configurable:true,writable:true}),t[e]}try{i({},"");}catch(c){i=function(t,e,r){return t[e]=r};}function s(t,e,r,n){var o,i,a,s,e=e&&e.prototype instanceof m?e:m,e=Object.create(e.prototype),n=new x(n||[]);return l(e,"_invoke",{value:(o=t,i=r,a=n,s=f,function(t,e){if(s===d)throw new Error("Generator is already running");if(s===v){if("throw"===t)throw e;return {value:c,done:true}}for(a.method=t,a.arg=e;;){var r=a.delegate;if(r){r=function t(e,r){var n=r.method,o=e.iterator[n];if(o===c)return r.delegate=null,"throw"===n&&e.iterator.return&&(r.method="return",r.arg=c,t(e,r),"throw"===r.method)||"return"!==n&&(r.method="throw",r.arg=new TypeError("The iterator does not provide a '"+n+"' method")),y;n=h(o,e.iterator,r.arg);if("throw"===n.type)return r.method="throw",r.arg=n.arg,r.delegate=null,y;o=n.arg;return o?o.done?(r[e.resultName]=o.value,r.next=e.nextLoc,"return"!==r.method&&(r.method="next",r.arg=c),r.delegate=null,y):o:(r.method="throw",r.arg=new TypeError("iterator result is not an object"),r.delegate=null,y)}(r,a);if(r){if(r===y)continue;return r}}if("next"===a.method)a.sent=a._sent=a.arg;else if("throw"===a.method){if(s===f)throw s=v,a.arg;a.dispatchException(a.arg);}else "return"===a.method&&a.abrupt("return",a.arg);s=d;r=h(o,i,a);if("normal"===r.type){if(s=a.done?v:p,r.arg===y)continue;return {value:r.arg,done:a.done}}"throw"===r.type&&(s=v,a.method="throw",a.arg=r.arg);}})}),e}function h(t,e,r){try{return {type:"normal",arg:t.call(e,r)}}catch(t){return {type:"throw",arg:t}}}a.wrap=s;var f="suspendedStart",p="suspendedYield",d="executing",v="completed",y={};function m(){}function g(){}function b(){}var e={},w=(i(e,n,function(){return this}),Object.getPrototypeOf),w=w&&w(w(O([]))),D=(w&&w!==t&&u.call(w,n)&&(e=w),b.prototype=m.prototype=Object.create(e));function S(t){["next","throw","return"].forEach(function(e){i(t,e,function(t){return this._invoke(e,t)});});}function E(a,s){var e;l(this,"_invoke",{value:function(r,n){function t(){return new s(function(t,e){!function e(t,r,n,o){var i,t=h(a[t],a,r);if("throw"!==t.type)return (r=(i=t.arg).value)&&"object"==T(r)&&u.call(r,"__await")?s.resolve(r.__await).then(function(t){e("next",t,n,o);},function(t){e("throw",t,n,o);}):s.resolve(r).then(function(t){i.value=t,n(i);},function(t){return e("throw",t,n,o)});o(t.arg);}(r,n,t,e);})}return e=e?e.then(t,t):t()}});}function j(t){var e={tryLoc:t[0]};1 in t&&(e.catchLoc=t[1]),2 in t&&(e.finallyLoc=t[2],e.afterLoc=t[3]),this.tryEntries.push(e);}function P(t){var e=t.completion||{};e.type="normal",delete e.arg,t.completion=e;}function x(t){this.tryEntries=[{tryLoc:"root"}],t.forEach(j,this),this.reset(true);}function O(e){if(e||""===e){var r,t=e[n];if(t)return t.call(e);if("function"==typeof e.next)return e;if(!isNaN(e.length))return r=-1,(t=function t(){for(;++r<e.length;)if(u.call(e,r))return t.value=e[r],t.done=false,t;return t.value=c,t.done=true,t}).next=t}throw new TypeError(T(e)+" is not iterable")}return l(D,"constructor",{value:g.prototype=b,configurable:true}),l(b,"constructor",{value:g,configurable:true}),g.displayName=i(b,o,"GeneratorFunction"),a.isGeneratorFunction=function(t){t="function"==typeof t&&t.constructor;return !!t&&(t===g||"GeneratorFunction"===(t.displayName||t.name))},a.mark=function(t){return Object.setPrototypeOf?Object.setPrototypeOf(t,b):(t.__proto__=b,i(t,o,"GeneratorFunction")),t.prototype=Object.create(D),t},a.awrap=function(t){return {__await:t}},S(E.prototype),i(E.prototype,r,function(){return this}),a.AsyncIterator=E,a.async=function(t,e,r,n,o){ void 0===o&&(o=Promise);var i=new E(s(t,e,r,n),o);return a.isGeneratorFunction(e)?i:i.next().then(function(t){return t.done?t.value:i.next()})},S(D),i(D,o,"Generator"),i(D,n,function(){return this}),i(D,"toString",function(){return "[object Generator]"}),a.keys=function(t){var e,r=Object(t),n=[];for(e in r)n.push(e);return n.reverse(),function t(){for(;n.length;){var e=n.pop();if(e in r)return t.value=e,t.done=false,t}return t.done=true,t}},a.values=O,x.prototype={constructor:x,reset:function(t){if(this.prev=0,this.next=0,this.sent=this._sent=c,this.done=false,this.delegate=null,this.method="next",this.arg=c,this.tryEntries.forEach(P),!t)for(var e in this)"t"===e.charAt(0)&&u.call(this,e)&&!isNaN(+e.slice(1))&&(this[e]=c);},stop:function(){this.done=true;var t=this.tryEntries[0].completion;if("throw"===t.type)throw t.arg;return this.rval},dispatchException:function(r){if(this.done)throw r;var n=this;function t(t,e){return i.type="throw",i.arg=r,n.next=t,e&&(n.method="next",n.arg=c),!!e}for(var e=this.tryEntries.length-1;0<=e;--e){var o=this.tryEntries[e],i=o.completion;if("root"===o.tryLoc)return t("end");if(o.tryLoc<=this.prev){var a=u.call(o,"catchLoc"),s=u.call(o,"finallyLoc");if(a&&s){if(this.prev<o.catchLoc)return t(o.catchLoc,true);if(this.prev<o.finallyLoc)return t(o.finallyLoc)}else if(a){if(this.prev<o.catchLoc)return t(o.catchLoc,true)}else {if(!s)throw new Error("try statement without catch or finally");if(this.prev<o.finallyLoc)return t(o.finallyLoc)}}}},abrupt:function(t,e){for(var r=this.tryEntries.length-1;0<=r;--r){var n=this.tryEntries[r];if(n.tryLoc<=this.prev&&u.call(n,"finallyLoc")&&this.prev<n.finallyLoc){var o=n;break}}var i=(o=o&&("break"===t||"continue"===t)&&o.tryLoc<=e&&e<=o.finallyLoc?null:o)?o.completion:{};return i.type=t,i.arg=e,o?(this.method="next",this.next=o.finallyLoc,y):this.complete(i)},complete:function(t,e){if("throw"===t.type)throw t.arg;return "break"===t.type||"continue"===t.type?this.next=t.arg:"return"===t.type?(this.rval=this.arg=t.arg,this.method="return",this.next="end"):"normal"===t.type&&e&&(this.next=e),y},finish:function(t){for(var e=this.tryEntries.length-1;0<=e;--e){var r=this.tryEntries[e];if(r.finallyLoc===t)return this.complete(r.completion,r.afterLoc),P(r),y}},catch:function(t){for(var e=this.tryEntries.length-1;0<=e;--e){var r,n,o=this.tryEntries[e];if(o.tryLoc===t)return "throw"===(r=o.completion).type&&(n=r.arg,P(o)),n}throw new Error("illegal catch attempt")},delegateYield:function(t,e,r){return this.delegate={iterator:O(t),resultName:e,nextLoc:r},"next"===this.method&&(this.arg=c),y}},a}function i(e,t){var r,n=Object.keys(e);return Object.getOwnPropertySymbols&&(r=Object.getOwnPropertySymbols(e),t&&(r=r.filter(function(t){return Object.getOwnPropertyDescriptor(e,t).enumerable})),n.push.apply(n,r)),n}function a(n){for(var t=1;t<arguments.length;t++){var o=null!=arguments[t]?arguments[t]:{};t%2?i(Object(o),true).forEach(function(t){var e,r;e=n,r=o[t=t],(t=function(t){t=function(t,e){if("object"!==T(t)||null===t)return t;var r=t[Symbol.toPrimitive];if(void 0===r)return ("string"===e?String:Number)(t);r=r.call(t,e);if("object"!==T(r))return r;throw new TypeError("@@toPrimitive must return a primitive value.")}(t,"string");return "symbol"===T(t)?t:String(t)}(t))in e?Object.defineProperty(e,t,{value:r,enumerable:true,configurable:true,writable:true}):e[t]=r;}):Object.getOwnPropertyDescriptors?Object.defineProperties(n,Object.getOwnPropertyDescriptors(o)):i(Object(o)).forEach(function(t){Object.defineProperty(n,t,Object.getOwnPropertyDescriptor(o,t));});}return n}function c(t,e,r,n,o,i,a){try{var s=t[i](a),c=s.value;}catch(t){return void r(t)}s.done?e(c):Promise.resolve(c).then(n,o);}function o(s){return function(){var t=this,a=arguments;return new Promise(function(e,r){var n=s.apply(t,a);function o(t){c(n,e,r,o,i,"next",t);}function i(t){c(n,e,r,o,i,"throw",t);}o(void 0);})}}Object.defineProperty(r,"__esModule",{value:true}),r.Rest=r.FlowDirectable=void 0;var s={"Content-Type":"application/json","x-channel":"SYS","x-source-channel":"Web",Accept:"application/json"},u={endpoint:""},l={merchantId:"",sdkVersion:"1.0.4",sourceChannel:"Web"},h=r.FlowDirectable=window.FlowDirectable={uri:"",token:"",url3d:"",url3dSuccess:"",url3dFail:""};r.Rest={setToken:function(t){var e;t=null!=(e=null==(e=t.split(" "))?void 0:e[1])?e:t,s.Authorization="Bearer "+t;},setEndpoint:function(t){u.endpoint=t;},setApiVersion:function(t){s["x-api-version"]=null!=t?t:l.sdkVersion;},setLanguage:function(t){s["x-language"]=null!=t?t:"en-US";},setMerchantId:function(t){l.merchantId=t;},post:function(t,e,r){return n.apply(this,arguments)},put:function(t,e,r){return d.apply(this,arguments)},patch:function(t,e,r){return v.apply(this,arguments)},del:function(t,e,r){return p.apply(this,arguments)},get:function(t,e,r){return y.apply(this,arguments)}};function f(t,e){h.uri=t.get("content-location")||"",h.token=(null==e?void 0:e.token)||"",h.url3d=(null==e?void 0:e.url3d)||"",h.url3dSuccess=(null==e?void 0:e.url3dSuccess)||"",h.url3dFail=(null==e?void 0:e.url3dFail)||"";}function n(){return (n=o(A().mark(function t(e,r,n){var o;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return o=a(a({},r),l),o={method:"POST",headers:s,body:JSON.stringify(o)},t.next=4,m(u.endpoint+e,o,n);case 4:case "end":return t.stop()}},t)}))).apply(this,arguments)}function p(){return (p=o(A().mark(function t(e,r,n){var o;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return o=a(a({},r),l),o={method:"DELETE",headers:s,body:JSON.stringify(o)},t.next=4,m(u.endpoint+e,o,n);case 4:case "end":return t.stop()}},t)}))).apply(this,arguments)}function d(){return (d=o(A().mark(function t(e,r,n){var o;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return o=a(a({},r),l),o={method:"PUT",headers:s,body:JSON.stringify(o)},t.next=4,m(u.endpoint+e,o,n);case 4:case "end":return t.stop()}},t)}))).apply(this,arguments)}function v(){return (v=o(A().mark(function t(e,r,n){var o;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return o=a(a({},r),l),o={method:"PATCH",headers:s,body:JSON.stringify(o)},t.next=4,m(u.endpoint+e,o,n);case 4:case "end":return t.stop()}},t)}))).apply(this,arguments)}function y(){return (y=o(A().mark(function t(e,r,n){var o,i;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return o=a(a({},r),l),i={method:"GET",headers:s},t.next=4,m(u.endpoint+e+"?"+new URLSearchParams(o),i,n);case 4:case "end":return t.stop()}},t)}))).apply(this,arguments)}function m(){return g.apply(this,arguments)}function g(){return (g=o(A().mark(function t(i,e,r){var a,n;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return n=a="",t.next=4,fetch(i,e).then(function(){var e=o(A().mark(function t(e){var r,n,o;return A().wrap(function(t){for(;;)switch(t.prev=t.next){case 0:return t.next=2,e.json();case 2:return r=t.sent,a=r.statusCode,e.ok?(n=-1!==i.toLowerCase().indexOf("verify"),o=-1!==i.toLowerCase().indexOf("directpayment/request"),202==r.statusCode?(f(e.headers,r.result),r.token=h.token,r.url3d=h.url3d,r.responseCode=r.result.responseCode):200==r.statusCode&&(n||o)&&f(e.headers,r.result)):(console.error(r.exception),r.responseCode=null==(n=r.exception)?void 0:n.code,r.exception.validationErrors?(o=r.exception.validationErrors.map(function(t){return t.message}),r.description=o.join(", ")):r.description=r.exception.message),t.abrupt("return",r);case 6:case "end":return t.stop()}},t)}));return function(t){return e.apply(this,arguments)}}());case 4:n=t.sent,r&&r(a,n);case 6:case "end":return t.stop()}},t)}))).apply(this,arguments)}},{}],8:[function(t,e,r){Object.defineProperty(r,"__esModule",{value:true}),r.Utils=void 0;r.Utils=window.Utils={formDataToClassObject:function(t,e){var r,n=Object.fromEntries(t.entries()),o=Object.getOwnPropertyNames(new e),i={};for(r in n)o.includes(r)&&(i[r]=n[r]);t=new e;return Object.assign(t,i),t},formDataToJson:function(t){t=new FormData(t);return Object.fromEntries(t.entries())},dataToClassObject:function(t,e){var r,n=Object.getOwnPropertyNames(new e),o={};for(r in t)n.includes(r)&&(o[r]=t[r]);e=new e;return Object.assign(e,o),e},decodeJwt:function(t){var e=(t="Bearer "+(t=null!=(e=null==(e=t.split(" "))?void 0:e[1])?e:t)).split(".")[1].replace(/-/g,"+").replace(/_/g,"/"),t=decodeURIComponent(window.atob(e).split("").map(function(t){return "%"+("00"+t.charCodeAt(0).toString(16)).slice(-2)}).join(""));return JSON.parse(t)},validateCard:function(t){for(var e=t.length,r=1,n=0,o=e-1;0<=o;o--){var i=parseInt(t.charAt(o),10);n+=(r^=1)?2*i%10+Math.floor(2*i/10):i;}return n%10==0},operationParameters:function(t,e){for(var r=0,n=Object.keys(t);r<n.length;r++){var o=n[r];e.includes(o)||delete t[o];}return t}};},{}]},{},[2]);
    }

    /** Globals the Masterpass bundle writes when it runs. */
    const VENDOR_GLOBALS = ['Masterpass', 'FlowDirectable', 'Utils'];
    let loaded = null;
    /**
     * Runs the bundled Masterpass SDK on first use and returns it.
     *
     * The bundle never runs at import time, so the package can be imported during SSR. The globals it writes are
     * restored right after it runs: the page keeps its own window.Masterpass and window.Utils, and the Masterpass
     * token and flow state do not stay reachable from window.
     *
     * The bundle sends its requests through `fetchImpl`. It is fixed by the first call, since the bundle runs once.
     *
     * @throws Error outside a browser, or if the bundle did not install.
     */
    function loadMasterpass(fetchImpl = (input, init) => fetch(input, init)) {
        if (loaded) {
            return loaded;
        }
        if (typeof window === 'undefined') {
            throw new Error('Masterpass requires a browser environment.');
        }
        const globals = window;
        const previous = VENDOR_GLOBALS.map((name) => ({ name, existed: name in globals, value: globals[name] }));
        try {
            installMasterpassSdk(fetchImpl);
            const sdk = globals.Masterpass;
            const flow = globals.FlowDirectable;
            if (!sdk || !flow) {
                throw new Error('Masterpass SDK did not install.');
            }
            loaded = { sdk, flow };
            return loaded;
        }
        finally {
            for (const { name, existed, value } of previous) {
                if (existed) {
                    globals[name] = value;
                }
                else {
                    delete globals[name];
                }
            }
        }
    }

    /**
     * The vendored SDK keeps its headers and flow state in module-level variables, so two calls must
     * never overlap, even from two SDK instances. Every call goes through this queue.
     */
    let queue = Promise.resolve();
    function exclusive(task) {
        const run = queue.then(task, task);
        queue = run.catch(() => undefined);
        return run;
    }
    let currentRequest = null;
    /** sdkVersion the vendored bundle puts in every body (src/assets/masterpass). */
    const VENDOR_SDK_VERSION = '1.0.4';
    function never() {
        return new Promise(() => undefined);
    }
    /**
     * The fetch the vendored SDK runs with. On its own the bundle has no timeout and calls back only for
     * an answer it can read: after a network error, a non-JSON body, a 202 without result or an error
     * without exception, the call would hang until our timeout with an unhandled rejection in the
     * console. Here such a call ends at once, a timed-out request is aborted, and the bundle never sees
     * an answer after its call has ended, so a late answer cannot overwrite the shared flow state.
     */
    async function vendorFetch(input, init) {
        const request = currentRequest;
        if (!request)
            return never();
        let response;
        let body;
        try {
            response = await fetch(input, { ...init, signal: request.signal });
            body = await response.json();
        }
        catch (error) {
            request.fail(error instanceof SyntaxError ? 'INVALID_RESPONSE' : 'NETWORK_ERROR');
            return never();
        }
        if (request.signal.aborted)
            return never();
        const answer = body;
        if (!answer || typeof answer !== 'object' || (response.ok && answer.statusCode === 202 && !answer.result)) {
            request.fail('INVALID_RESPONSE');
            return never();
        }
        // The bundle reads exception.message on every error answer and throws when it is missing.
        const readable = response.ok || answer.exception
            ? answer
            : { ...answer, statusCode: answer.statusCode ?? response.status, exception: { code: 'MASTERPASS_ERROR' } };
        return { ok: response.ok, status: response.status, headers: response.headers, json: async () => readable };
    }
    class MasterpassGateway {
        constructor(endpoint, merchantId, language, timeoutMs) {
            this.endpoint = endpoint;
            this.merchantId = merchantId;
            this.language = language;
            this.timeoutMs = timeoutMs;
        }
        /**
         * Runs a vendored SDK service. Configures the shared SDK for this instance first, resolves with
         * the outcome, and rejects only when there is no answer (timeout) or the call throws.
         */
        call(pick, params, options) {
            return exclusive(() => new Promise((resolve, reject) => {
                let sdk;
                let flow;
                try {
                    ({ sdk, flow } = loadMasterpass(vendorFetch));
                }
                catch (error) {
                    reject(sdkError('BROWSER_REQUIRED', this.language, 'SDK', error));
                    return;
                }
                sdk.setEndpoint(this.endpoint);
                sdk.setToken(options.token);
                sdk.setMerchantId(this.merchantId);
                sdk.setLanguage(this.language === 'en' ? 'en-US' : 'tr-TR');
                setFlow(flow, options.flow);
                let settled = false;
                const controller = new AbortController();
                const request = {
                    signal: controller.signal,
                    fail: (code) => fail(sdkError(code, this.language, code === 'INVALID_RESPONSE' ? 'MASTERPASS' : 'SDK')),
                };
                const finish = () => {
                    settled = true;
                    clearTimeout(timer);
                    if (currentRequest === request)
                        currentRequest = null;
                    setFlow(flow);
                };
                const fail = (error) => {
                    if (settled)
                        return;
                    finish();
                    reject(error);
                };
                const timer = setTimeout(() => {
                    controller.abort();
                    fail(sdkError('TIMEOUT', this.language));
                }, this.timeoutMs);
                currentRequest = request;
                try {
                    pick(sdk)(params, (statusCode, body) => {
                        if (settled)
                            return;
                        const snapshot = { uri: flow.uri, token: flow.token };
                        finish();
                        resolve(toOutcome(statusCode, body, snapshot));
                    });
                }
                catch (error) {
                    // Thrown synchronously, e.g. the Luhn check; card input is validated before this point.
                    fail(sdkError('UNEXPECTED_ERROR', this.language, 'SDK', error));
                }
            }));
        }
        /**
         * Sends a body to a Masterpass service unchanged, the way the vendored SDK would send it. For
         * RecurringOrder, whose vendored function keeps only the fields on its list and drops expireDate.
         * Shares the queue with call(), so it never overlaps a vendored call.
         */
        send(path, body, options) {
            return exclusive(async () => {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), this.timeoutMs);
                let response;
                let answer;
                try {
                    response = await fetch(this.endpoint + path, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'x-channel': 'SYS',
                            'x-source-channel': 'Web',
                            'x-language': this.language === 'en' ? 'en-US' : 'tr-TR',
                            Authorization: `Bearer ${options.token}`,
                        },
                        body: JSON.stringify({ ...body, sdkVersion: VENDOR_SDK_VERSION, sourceChannel: 'Web' }),
                        signal: controller.signal,
                    });
                    answer = (await response.json());
                }
                catch (error) {
                    if (controller.signal.aborted)
                        throw sdkError('TIMEOUT', this.language);
                    if (error instanceof SyntaxError)
                        throw sdkError('INVALID_RESPONSE', this.language, 'MASTERPASS');
                    throw sdkError('NETWORK_ERROR', this.language);
                }
                finally {
                    clearTimeout(timer);
                }
                // The same answers vendorFetch refuses are refused here.
                if (!answer || typeof answer !== 'object' || (response.ok && answer.statusCode === 202 && !answer.result)) {
                    throw sdkError('INVALID_RESPONSE', this.language, 'MASTERPASS');
                }
                // As the vendored REST layer: a 202 carries the next verification in content-location and result.token.
                const flow = response.ok && answer.statusCode === 202
                    ? { uri: response.headers.get('content-location') ?? '', token: answer.result?.token ?? '' }
                    : { uri: '', token: '' };
                const readable = response.ok || answer.exception ? answer : { ...answer, exception: { code: 'MASTERPASS_ERROR' } };
                return toOutcome(answer.statusCode ?? response.status, readable, flow);
            });
        }
    }
    function setFlow(flow, snapshot) {
        flow.uri = snapshot?.uri ?? '';
        flow.token = snapshot?.token ?? '';
        flow.url3d = '';
        flow.url3dSuccess = '';
        flow.url3dFail = '';
    }
    function toOutcome(statusCode, body, flow) {
        const httpStatus = statusCode ?? body?.statusCode;
        const result = body?.result ?? undefined;
        const exception = body?.exception ?? undefined;
        const errorCode = exception?.code || undefined;
        const ok = (httpStatus === 200 || httpStatus === 202) && !exception;
        const responseCode = result?.responseCode ?? (ok ? body?.responseCode : undefined);
        const message = nonEmpty(result?.description) ?? nonEmpty(body?.description) ?? nonEmpty(exception?.message);
        return {
            httpStatus,
            ok,
            responseCode,
            errorCode,
            message,
            result,
            flow: { uri: safePath(flow.uri), token: flow.token },
            raw: body === undefined ? undefined : JSON.stringify(body),
        };
    }
    /**
     * verifyOtp appends the verify address to the Masterpass endpoint as plain text, so anything but a
     * path (".evil.example/x", "@host") would send the code and the token to another host.
     */
    function safePath(uri) {
        return /^\/(?![/\\])/.test(uri) ? uri : '';
    }
    function nonEmpty(value) {
        return typeof value === 'string' && value.trim() ? value : undefined;
    }

    function checkCard(card, language) {
        if (!card || typeof card !== 'object')
            throw sdkError('INVALID_PARAMETER', language);
        const number = String(card.number ?? '').replace(/[\s-]/g, '');
        // The vendored SDK throws on a Luhn failure; catch it here with a proper error.
        if (!/^\d{13,19}$/.test(number) || !passesLuhn(number))
            throw sdkError('INVALID_CARD_NUMBER', language);
        const expiry = toYYMM(card.expMonth, card.expYear);
        if (!expiry)
            throw sdkError('INVALID_EXPIRY_DATE', language);
        const cvv = String(card.cvv ?? '').trim();
        if (!/^\d{3,4}$/.test(cvv))
            throw sdkError('INVALID_CVV', language);
        const holderName = String(card.holderName ?? '').trim();
        if (!holderName)
            throw sdkError('INVALID_CARD_HOLDER_NAME', language);
        // Paywall takes the first eight digits as the BIN, whatever the card's length.
        const bin = number.slice(0, 8);
        return { number, expiry, cvv, holderName, bin, masked: maskCard(number.slice(0, 6), number.slice(-4)) };
    }
    /**
     * Paywall's masked card number: the first six digits and the last ones, 16 characters (CardMasked
     * allows 16). Masterpass shows the last two digits only for some cards (15-digit Amex).
     */
    function maskCard(firstSix, lastDigits) {
        return `${firstSix}${'*'.repeat(16 - firstSix.length - lastDigits.length)}${lastDigits}`;
    }
    function checkAlias(alias, language) {
        const trimmed = typeof alias === 'string' ? alias.trim() : '';
        if (!trimmed)
            throw sdkError('INVALID_CARD_ALIAS', language);
        return trimmed;
    }
    function toYYMM(month, year) {
        const m = Number(String(month ?? '').trim());
        const yearText = String(year ?? '').trim();
        if (!Number.isInteger(m) || m < 1 || m > 12 || !/^(\d{2}|\d{4})$/.test(yearText))
            return null;
        const fullYear = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText);
        const now = new Date();
        if (fullYear < now.getFullYear() || (fullYear === now.getFullYear() && m < now.getMonth() + 1))
            return null;
        return `${String(fullYear % 100).padStart(2, '0')}${String(m).padStart(2, '0')}`;
    }
    function passesLuhn(number) {
        let sum = 0;
        for (let i = 0; i < number.length; i++) {
            let digit = Number(number[number.length - 1 - i]);
            if (i % 2 === 1) {
                digit *= 2;
                if (digit > 9)
                    digit -= 9;
            }
            sum += digit;
        }
        return sum % 10 === 0;
    }
    /** Masterpass wants a unique numeric reference per account request (1.x took it from the merchant). */
    function requestReferenceNumber() {
        const digits = new Uint8Array(18);
        crypto.getRandomValues(digits);
        return Array.from(digits, (d, i) => (i === 0 ? (d % 9) + 1 : d % 10)).join('');
    }

    /**
     * PRD R21: Masterpass's error codes narrowed to the codes a merchant page branches on. Each SDK code
     * lists the Masterpass codes it stands for; any other code, including the bank's own rejections,
     * becomes MASTERPASS_ERROR with Masterpass's description.
     */
    const GROUPS = {
        SESSION_EXPIRED: ['TOKEN_HAS_EXPIRED'],
        // The Masterpass token has made its three requests (PRD 4.3). SESSION_EXPIRED when the token is the
        // session's; see masterpassError.
        AUTHENTICATION_FAILED: ['AUTHENTICATION_FAILED'],
        // The token carries the intent's payment details; a different value in the request means it was changed.
        PAYMENT_MISMATCH: [
            'INVALID_AMOUNT_IN_TOKEN',
            'INVALID_ORDER_NO_IN_TOKEN',
            'INVALID_CURRENCY_CODE_IN_TOKEN',
            'INVALID_CREDIT_BASKET_IN_TOKEN',
            'INVALID_CAMPAING_CODE_IN_TOKEN',
            // Not in Masterpass's code list; named by the PRD (4.3) for a changed installment or payment type.
            'INVALID_INSTALLMENT_COUNT_IN_TOKEN',
            'INVALID_PAYMENT_TYPE_IN_TOKEN',
        ],
        // Merchant or Paywall setup; nothing the payer can fix.
        INTEGRATION_ERROR: [
            'INVALID_ACCOUNT_KEY_IN_TOKEN',
            'INVALID_MERCHANT_ID_IN_TOKEN',
            'INVALID_USER_ID_IN_TOKEN',
            'INVALID_MSISDN_VALIDATED_PARAM_IN_TOKEN',
            'INVALID_AUTHENTICATION_METHOD_IN_TOKEN',
            'INVALID_SECURE_3D_MODEL_IN_TOKEN',
            'INVALID_BANK_ICA_IN_TOKEN',
            'INVALID_TERMINAL_INFO_IN_TOKEN',
            'INVALID_FIELD_TYPE',
            'INVALID_IP_ADDRESS',
            'CLIENT_IS_NOT_AUTHENTICATED',
            'MERCHANT_NOT_FOUND',
            'MERCHANT_ID_MISMATCH',
            'MERCHANT_DOES_NOT_HAVE_ACCESS',
            'CURRENT_USER_ID_IS_REQUIRED',
            'CURRENT_USER_ID_NOT_FOUND',
            'TERMINAL_NOT_FOUND',
            'SECURE_3D_SUPPORTING_VPOS_NOT_FOUND',
            'NO_ALTERNATE_TERMINAL',
            'ICA_NUMBER_NOT_FOUND_IN_TERMINAL_GROUP',
            'ACQUIRER_DOES_NOT_SUPPORTED_3D_MODEL',
            'ACQUIRER_DOES_NOT_SUPPORTED_3D_PAY_MODEL',
            'VPOS_INTEGRATION_SERVICE_NOT_AVAILABLE',
            'REQUEST_CONTAINS_INVALID_SECURITY_TYPE',
            'INVALID_URI_FORMAT',
            'ORDER_LENGTH_MISMATCH',
            'ORDER_PRODUCT_DETAILS_EMPTY',
            'AUTHENTICATION_METHOD_NOT_FOUND',
            'NOT_IMPLEMENTED_ERROR',
            'CAN_NOT_DECRYPT_PASSWORD',
            'INVALID_MONEY_SEND_TYPE',
            'OCT_NOT_DEFINED_FOR_MONEY_SEND',
        ],
        ACCOUNT_NOT_FOUND: ['ACCOUNT_NOT_FOUND', 'USER_NOT_FOUND'],
        ACCOUNT_NOT_LINKED: ['ACCOUNT_NOT_LINKED_TO_MERCHANT'],
        ACCOUNT_UNAVAILABLE: [
            'ACCOUNT_IS_BLOCKED',
            'ACCOUNT_IS_REMOVED',
            'ACCOUNT_IS_REMOVED_DUE_TO_OTP_FAILED_FOR_ALL_CARDS',
            'FRAUD_DETECTED_DUE_TO_REPETITIVE_DELETION',
            'ONLY_MASTERPASS_ACCOUNTS_CAN_USE_THIS_SERVICE',
        ],
        ACCOUNT_IN_USE: ['MERCHANT_USER_ID_ALREADY_IN_USE'],
        // link() reads the account first: the code reaches the page only when this payer is not the one linked.
        ACCOUNT_LINKED_TO_OTHER_USER: ['ACCOUNT_IS_ALREADY_LINKED_TO_THIS_MERCHANT'],
        PHONE_NUMBER_CHANGED: ['MSISDN_HAS_BEEN_CHANGED'],
        CARD_NOT_FOUND: ['CARD_NOT_FOUND', 'OLD_CARD_NOT_FOUND', 'RECIPIENT_CARD_NOT_FOUND', 'ACCOUNT_DOES_NOT_HAVE_ANY_RECIPIENT_CARD'],
        CARD_ALREADY_EXISTS: ['CARD_ALREADY_EXISTS', 'NEW_CARD_ALREADY_EXISTS'],
        CARD_ALIAS_IN_USE: ['CARD_ALIAS_ALREADY_IN_USE'],
        INVALID_CARD_ALIAS: ['CARD_ALIAS_CANNOT_CONTAIN_CARD_NUMBER'],
        MAX_NUMBER_OF_CARDS_REACHED: ['MAX_NUMBER_OF_CARDS_REACHED'],
        INVALID_CARD_NUMBER: ['CARD_NUMBER_IS_NOT_VALID', 'CAN_NOT_DECRYPT_CARDNUMBER', 'CARDNUMBER_RESOLVED_TO_NULL', 'BIN_NUMBER_NOT_FOUND'],
        INVALID_CVV: ['CVC_CANNOT_BE_DECRYPTED'],
        CARD_NOT_SUPPORTED: [
            'NOT_SUPPORTED_CARD_AUTHORITY',
            'ISSUER_ICA_NUMBER_NOT_FOUND',
            'CARD_TYPE_IS_NOT_SUPPORTED',
            'NO_PERMISSON_FOR_THIS_BIN',
            'MAX_NUMBER_OF_ACCOUNTS_REACHED',
            'BANK_DOES_NOT_SUPPORT_OTP',
            'BANK_DOES_NOT_SUPPORT_OTP_VALIDATION',
            'BANK_DOES_NOT_SUPPORT_3D',
            'CARD_DOES_NOT_3DS_ENROLLED',
            'BANK_IS_BLOCKED',
            'RECURRING_PAYMENTS_NOT_SUPPORTED_BY_ISSUER',
        ],
        // Paywall's delete does not reach Masterpass: the old order must be removed with recurring.remove first.
        RECURRING_ALREADY_EXISTS: ['RECURRING_PAYMENT_ORDER_ALREADY_EXISTS'],
        // recurring.remove takes these as done; elsewhere they mean the order is gone.
        RECURRING_NOT_FOUND: ['RECURRING_PAYMENT_ORDER_NOT_FOUND', 'RECURRING_ORDER_NOT_FOUND'],
        // OTP_IS_NOT_VALID reaches here only outside a submit; a wrong code during submit is lastError INVALID_CODE.
        VERIFICATION_FAILED: ['PAYMENT_IS_NOT_VERIFIED', 'ERR_3D_AUTHENTICATION', 'INVALID_RTA', 'OTP_IS_NOT_VALID'],
        CODE_LOCKED: ['TOKEN_ALREADY_USED'],
        // Outside a resend; during a resend these are lastError TOO_SOON and LIMIT_REACHED.
        TOO_MANY_CODE_REQUESTS: [
            'ERROR_CALLED_OTP_SERVICE_ONE_MORE_TIME_BEFORE_TIMEOUT_EXPIRED',
            'ERR_YOU_CAN_NOT_CALL_OTP_SERVICE_ONE_MORE_TIME',
        ],
        BANK_UNAVAILABLE: ['VPOS_TIMEOUT_ERROR', 'VPOS_CONNECTION_ERROR', 'CREDIT_CONNECTION_ERROR', 'CONNECTION_ERROR'],
    };
    /** A Map, so a code such as "toString" cannot match an inherited property. */
    const CATALOG = new Map(Object.entries(GROUPS).flatMap(([code, masterpassCodes]) => masterpassCodes.map((mp) => [mp, code])));
    /** The SDK code for a Masterpass code; undefined when the catalog does not know it (MASTERPASS_ERROR). */
    function catalogCode(masterpassCode) {
        return masterpassCode === undefined ? undefined : CATALOG.get(masterpassCode);
    }

    /**
     * Turns Masterpass answers into steps (PRD 4.9, R13) and drives verification: submit, resend,
     * chained verifications. What happens when verification finishes is up to each operation
     * (FlowHandlers); everything else is the same for pay, link, addCard and recurring.
     */
    /** Masterpass accepts three resends per verification; the fourth is refused for good (PRD 4.9). */
    const MAX_RESENDS = 3;
    /** A Map, so a response code such as "toString" cannot match an inherited property. */
    const OTP_KINDS = new Map([
        ['5001', 'BANK'],
        ['5008', 'MASTERPASS'],
        ['5000', 'RTA'],
        ['5013', 'CVV'],
    ]);
    /** RTA and CVV codes cannot be resent (PRD 4.9, N10). */
    const RESENDABLE_KINDS = new Set(['BANK', 'MASTERPASS']);
    const MASTERPASS_CODES = {
        wrongCode: 'OTP_IS_NOT_VALID',
        /** After three wrong codes Masterpass locks the code and answers this even for the right one. */
        locked: 'TOKEN_ALREADY_USED',
        resendTooSoon: 'ERROR_CALLED_OTP_SERVICE_ONE_MORE_TIME_BEFORE_TIMEOUT_EXPIRED',
        resendLimit: 'ERR_YOU_CAN_NOT_CALL_OTP_SERVICE_ONE_MORE_TIME',
    };
    /** Calls that ended without a Masterpass answer: the attempt is over just as if Masterpass had refused. */
    const NO_ANSWER_CODES = new Set(['NETWORK_ERROR', 'TIMEOUT', 'INVALID_RESPONSE']);
    /** Reads a Masterpass answer and returns the step it means. */
    async function continueFlow(flow, outcome, via) {
        const { ctx, handlers } = flow;
        if (outcome.ok) {
            const code = outcome.responseCode;
            // RecurringOrder/verify answers a correct code with isVerified instead of a response code.
            if (code === '0000' || (code === undefined && outcome.result?.isVerified === true)) {
                return handlers.verified(outcome, via);
            }
            const kind = code === undefined ? undefined : OTP_KINDS.get(code);
            if (kind) {
                // Without the verify address there is no way to submit the code.
                if (!outcome.flow.uri)
                    return reject(flow, sdkError('INVALID_RESPONSE', ctx.language, 'MASTERPASS'), outcome, via);
                handlers.codeRequested?.(outcome, via);
                return otpStep(flow, { kind, flow: outcome.flow, resends: 0 }, null);
            }
            if (code === '5010') {
                if (!handlers.threeD) {
                    return reject(flow, sdkError('UNSUPPORTED_VERIFICATION', ctx.language, 'MASTERPASS'), outcome, via);
                }
                const url = outcome.result?.url3d;
                if (!url)
                    return reject(flow, sdkError('INVALID_RESPONSE', ctx.language, 'MASTERPASS'), outcome, via);
                return handlers.threeD(outcome, url);
            }
        }
        return reject(flow, masterpassError(outcome, ctx, flow.attemptToken), outcome, via);
    }
    /**
     * Runs a Masterpass call and returns the step its answer means (by default continueFlow). A call
     * that gets no answer ends the flow as a rejection, so the operation can report it.
     */
    async function callMasterpass(flow, via, call, next = (outcome) => continueFlow(flow, outcome, via)) {
        let outcome;
        try {
            outcome = await call();
        }
        catch (error) {
            if (error instanceof PaywallSdkError && NO_ANSWER_CODES.has(error.code))
                return reject(flow, error, null, via);
            throw error;
        }
        return next(outcome);
    }
    /** Ends the flow with a failure, letting the operation report it first. */
    async function reject(flow, error, outcome, via) {
        if (flow.handlers.rejected) {
            try {
                await flow.handlers.rejected(error, outcome, via);
            }
            catch {
                // Side effects of a failure never change the failure.
            }
        }
        return failed(error);
    }
    function otpStep(flow, verification, lastError) {
        const resendable = RESENDABLE_KINDS.has(verification.kind);
        const step = {
            status: 'otp_required',
            success: true,
            kind: verification.kind,
            canResend: canResend(verification),
            remainingResends: resendable ? MAX_RESENDS - verification.resends : 0,
            lastError,
            submit: (code) => submit(flow, verification, code),
            resend: () => resend(flow, verification),
        };
        return singleUse(step, flow.ctx);
    }
    async function submit(flow, verification, code) {
        const otpCode = typeof code === 'string' ? code.trim() : String(code ?? '').trim();
        if (!otpCode)
            return otpStep(flow, verification, 'INVALID_CODE');
        // TODO(masterpass): for kind CVV (5013) it is not confirmed that the security code goes through
        // verifyOtp as otpCode, nor whether it must be encrypted like in directPayment.
        return callMasterpass(flow, verification, () => flow.ctx.gateway.call((sdk) => sdk.verifyService.verifyOtp, { otpCode }, {
            token: flow.token,
            flow: verification.flow,
        }), async (outcome) => {
            const rejection = rejectionCode(outcome);
            if (rejection === MASTERPASS_CODES.wrongCode || outcome.responseCode === MASTERPASS_CODES.wrongCode) {
                return otpStep(flow, verification, 'INVALID_CODE');
            }
            if (rejection === MASTERPASS_CODES.locked) {
                if (canResend(verification))
                    return otpStep(flow, verification, 'CODE_LOCKED');
                // Paywall is told Masterpass's own code (TOKEN_ALREADY_USED), as for any other rejection.
                const error = sdkError('CODE_LOCKED', flow.ctx.language, 'MASTERPASS', masterpassDetail(outcome));
                return reject(flow, error, outcome, verification);
            }
            return continueFlow(flow, outcome, verification);
        });
    }
    async function resend(flow, verification) {
        if (!canResend(verification))
            return otpStep(flow, verification, 'LIMIT_REACHED');
        // resendOtp sends its params unchanged, so the verification token goes in the body.
        const outcome = await flow.ctx.gateway.call((sdk) => sdk.verifyService.resendOtp, { token: verification.flow.token }, { token: flow.token, flow: verification.flow });
        const rejection = rejectionCode(outcome);
        if (rejection === MASTERPASS_CODES.resendTooSoon)
            return otpStep(flow, verification, 'TOO_SOON');
        if (rejection === MASTERPASS_CODES.resendLimit) {
            return otpStep(flow, { ...verification, resends: MAX_RESENDS }, 'LIMIT_REACHED');
        }
        if (!outcome.ok)
            return reject(flow, masterpassError(outcome, flow.ctx, flow.attemptToken), outcome, verification);
        // Masterpass keeps the transaction token on resend; take a new one if it ever sends one (R13).
        return otpStep(flow, {
            kind: verification.kind,
            resends: verification.resends + 1,
            flow: {
                uri: outcome.flow.uri || verification.flow.uri,
                token: outcome.result?.token || outcome.flow.token || verification.flow.token,
            },
        }, null);
    }
    /** The Masterpass code of a rejected call. */
    function rejectionCode(outcome) {
        return outcome.errorCode ?? (outcome.ok ? undefined : outcome.responseCode);
    }
    function canResend(verification) {
        return RESENDABLE_KINDS.has(verification.kind) && verification.resends < MAX_RESENDS;
    }
    /**
     * A rejected Masterpass call as an error with a catalog code (R21); 401 means the Masterpass token is
     * no longer valid. A code the catalog does not know, such as a bank's rejection, becomes
     * MASTERPASS_ERROR with Masterpass's description, which names the reason.
     *
     * AUTHENTICATION_FAILED means the token has made its three requests (PRD 1.2, 4.3). With a token of
     * its own, a new attempt fixes it and the code stays retryable; with the session's token only a new
     * temp token does, so it becomes SESSION_EXPIRED.
     */
    function masterpassError(outcome, ctx, attemptToken = false) {
        const original = outcome.errorCode ?? outcome.responseCode;
        const detail = masterpassDetail(outcome);
        let code = outcome.httpStatus === 401 ? 'SESSION_EXPIRED' : catalogCode(original);
        if (code === 'AUTHENTICATION_FAILED' && !attemptToken)
            code = 'SESSION_EXPIRED';
        if (code)
            return sdkError(code, ctx.language, 'MASTERPASS', detail);
        const message = outcome.message ?? sdkMessage('MASTERPASS_ERROR', ctx.language);
        return new PaywallSdkError('MASTERPASS_ERROR', message, 'MASTERPASS', detail);
    }
    function masterpassDetail(outcome) {
        const code = outcome.errorCode ?? outcome.responseCode;
        return code === undefined ? undefined : Object.freeze({ code, message: outcome.message, httpStatus: outcome.httpStatus });
    }
    /**
     * The code and message to report to Paywall: Masterpass's own when Masterpass rejected the call,
     * NETWORK_ERROR when it did not answer in time (PRD 4.4).
     */
    function reportedError(error) {
        if (error.code === 'TIMEOUT')
            return { code: 'NETWORK_ERROR', message: error.message };
        const detail = error.origin === 'MASTERPASS' ? error.cause : undefined;
        if (typeof detail?.code !== 'string')
            return { code: error.code, message: error.message };
        return { code: detail.code, message: detail.message ?? error.message };
    }
    /**
     * A step leads to exactly one next step. Only the first submit or resend runs; any later call
     * returns that same next step, so a double click can never show a failure while the first call
     * succeeds. Any error inside becomes a failed step (PRD R11).
     */
    function singleUse(step, ctx) {
        let next;
        const guard = (fn) => (...args) => {
            next ?? (next = fn(...args).catch((error) => failed(toSdkError(error, ctx.language))));
            return next;
        };
        return Object.freeze({ ...step, submit: guard(step.submit), resend: guard(step.resend) });
    }
    /** Typed as any step so flows can return it directly. */
    function failed(error) {
        const step = {
            status: 'failed',
            success: false,
            code: error.code,
            message: error.message,
            origin: error.origin,
            retryable: error.retryable,
        };
        if (error.cause !== undefined)
            Object.defineProperty(step, 'cause', { value: error.cause });
        return Object.freeze(step);
    }
    function readyToCommit(commit) {
        const step = Object.freeze({ status: 'ready_to_commit', success: true, commit: Object.freeze({ ...commit }) });
        return step;
    }
    function completed(result) {
        const step = Object.freeze({ status: 'completed', success: true, result });
        return step;
    }
    function redirect3d(url, commit) {
        const step = Object.freeze({
            status: 'redirect_3d',
            success: true,
            url,
            commit: Object.freeze({ ...commit }),
            redirect: () => window.location.assign(url),
        });
        return step;
    }
    /** Runs a flow function so that it never throws (PRD R11): any error becomes a failed step. */
    async function runFlow(ctx, body) {
        try {
            return await body();
        }
        catch (error) {
            return failed(toSdkError(error, ctx.language));
        }
    }

    /** Account operations work on the payer from the temp token's session (PRD R11). */
    function accountKey(ctx) {
        return { accountKey: ctx.session.userPhone };
    }
    /** Also keeps the cards on the session, where pay finds a saved card's BIN and mask. */
    async function getAccount(ctx) {
        const account = await readAccount(ctx);
        ctx.session.rememberCards(account.cards);
        return account;
    }
    async function readAccount(ctx) {
        ctx.session.assertActive('account');
        const outcome = await ctx.gateway.call((sdk) => sdk.accountService.accountAccess, { ...accountKey(ctx), accountKeyType: 'Msisdn', userId: ctx.session.userId }, { token: ctx.session.masterpassToken });
        if (outcome.ok) {
            const info = outcome.result?.accountInformation;
            // TODO(masterpass): 1.x only knew linked accounts on 200; confirm what 200 carries otherwise.
            if (info?.isAccountLinked !== true)
                return { state: 'NOT_LINKED', cards: [] };
            return { state: 'LINKED', cards: readCards(outcome.result?.cards) };
        }
        if (outcome.errorCode === 'ACCOUNT_NOT_LINKED_TO_MERCHANT')
            return { state: 'NOT_LINKED', cards: [] };
        if (outcome.errorCode === 'USER_NOT_FOUND' || outcome.errorCode === 'ACCOUNT_NOT_FOUND') {
            return { state: 'NO_ACCOUNT', cards: [] };
        }
        throw masterpassError(outcome, ctx);
    }
    /** Link answers that may mean the link is already in place. */
    const ALREADY_LINKED = new Set([
        'ACCOUNT_IS_ALREADY_LINKED_TO_THIS_MERCHANT',
        'MERCHANT_USER_ID_ALREADY_IN_USE',
    ]);
    function link(ctx) {
        return runFlow(ctx, async () => {
            ctx.session.assertActive('account');
            const flow = {
                ctx,
                token: ctx.session.masterpassToken,
                handlers: {
                    verified: async () => {
                        ctx.session.forgetCards();
                        return completed(undefined);
                    },
                },
            };
            const outcome = await ctx.gateway.call((sdk) => sdk.accountService.linkToMerchant, accountKey(ctx), {
                token: flow.token,
            });
            if (ALREADY_LINKED.has(outcome.errorCode ?? '')) {
                // Masterpass gives these also when the phone or the user ID is linked to someone else on this
                // merchant (test report Y4); only the account read tells whether this payer's link is in place.
                const account = await getAccount(ctx);
                if (account.state === 'LINKED')
                    return completed(undefined);
                return failed(masterpassError(outcome, ctx));
            }
            return continueFlow(flow, outcome, null);
        });
    }
    function addCard(ctx, params) {
        return runFlow(ctx, async () => {
            const card = checkCard(params?.card, ctx.language);
            const alias = checkAlias(params?.alias, ctx.language);
            ctx.session.assertActive('account');
            await checkAliasFree(ctx, alias);
            // The returned steps live as long as the page keeps them; they hold the masked number, never the card.
            const maskedNumber = card.masked;
            // TODO(backend): R11 wants a Masterpass token without the 3D method for addCard; until Paywall
            // issues one, the session token is used and a Force3D session fails with ORDER_PRODUCT_CODE_NOT_VALID.
            const flow = {
                ctx,
                token: ctx.session.masterpassToken,
                handlers: {
                    verified: async (outcome) => {
                        ctx.session.forgetCards();
                        return completed({ alias: nonEmpty(outcome.result?.cardAlias) ?? alias, maskedNumber });
                    },
                },
            };
            const outcome = await ctx.gateway.call((sdk) => sdk.accountService.addCard, {
                ...accountKey(ctx),
                accountKeyType: 'Msisdn',
                userId: ctx.session.userId,
                requestReferenceNumber: requestReferenceNumber(),
                cardNumber: card.number,
                expiryDate: card.expiry,
                accountAliasName: alias,
                cardHolderName: card.holderName,
                cvv: card.cvv,
            }, { token: flow.token });
            return continueFlow(flow, outcome, null);
        });
    }
    /**
     * Masterpass saves a card under a taken alias by quietly renaming it, and paying by the alias then
     * charges the other card (test report Y1). The card list is read first when the session has none.
     */
    async function checkAliasFree(ctx, alias) {
        if (!ctx.session.knowsCards)
            await getAccount(ctx);
        if (ctx.session.hasCardAlias(alias))
            throw sdkError('CARD_ALIAS_IN_USE', ctx.language);
    }
    function removeCard(ctx, params) {
        return runFlow(ctx, async () => {
            const alias = checkAlias(params?.alias, ctx.language);
            ctx.session.assertActive('account');
            const outcome = await ctx.gateway.call((sdk) => sdk.accountService.removeCard, { ...accountKey(ctx), cardAlias: alias }, { token: ctx.session.masterpassToken });
            if (!outcome.ok)
                return failed(masterpassError(outcome, ctx));
            ctx.session.forgetCards();
            return completed(undefined);
        });
    }
    /**
     * TODO(masterpass): field names follow the Masterpass card list as far as 1.x knew it (1.x passed the
     * raw objects through); check them against a real accountAccess answer.
     */
    function readCards(raw) {
        if (!Array.isArray(raw))
            return [];
        const cards = [];
        for (const item of raw) {
            if (!item || typeof item !== 'object')
                continue;
            const card = item;
            const alias = nonEmpty(card.cardAlias);
            if (!alias)
                continue;
            const maskedNumber = nonEmpty(card.maskedCardNumber) ?? nonEmpty(card.maskedPan) ?? '';
            cards.push({
                alias,
                maskedNumber,
                bin: nonEmpty(card.cardBin) ?? nonEmpty(card.bin) ?? (/^\d+/.exec(maskedNumber)?.[0] ?? ''),
                type: nonEmpty(card.cardType) ?? '',
                isDefault: card.isDefaultCard === true || card.isDefault === true,
                isExpired: card.isExpired === true || card.isCardExpired === true,
            });
        }
        return cards;
    }

    /** Waits before the 2nd and 3rd attempt. */
    const NOTIFY_RETRY_DELAYS_MS = [500, 1500];
    /** Failures where Paywall may not have seen the request; anything else is Paywall's answer. */
    const TRANSIENT_CODES = new Set(['NETWORK_ERROR', 'TIMEOUT', 'INVALID_RESPONSE']);
    /** PRD 4.4: a network error or a 5xx is retried; any other rejection is Paywall's final answer. */
    function isTransient(error) {
        if (!(error instanceof PaywallSdkError))
            return false;
        if (TRANSIENT_CODES.has(error.code))
            return true;
        const status = error.cause?.httpStatus;
        return error.origin === 'PAYWALL' && typeof status === 'number' && status >= 500;
    }
    /**
     * A notification Paywall must receive before the step can finish (PRD R14): retried while it may
     * not have arrived, then MARK_FAILED. A rejection from Paywall is returned as it is.
     */
    async function notifyPaywall(send, language) {
        for (let attempt = 0;; attempt++) {
            try {
                await send();
                return;
            }
            catch (error) {
                if (!isTransient(error))
                    throw error;
                const delay = NOTIFY_RETRY_DELAYS_MS[attempt];
                if (delay === undefined)
                    throw sdkError('MARK_FAILED', language);
                await new Promise((resolve) => setTimeout(resolve, delay));
            }
        }
    }

    /**
     * Every Paywall service the SDK calls, with its request and response shape.
     *
     * verify is the 1.x service, unchanged. Payment init and mark follow the backend's contracts
     * (2026-11-30); what the contracts leave open is marked TODO(backend). Recurring init and mark follow
     * the backend's recurring document (2026-12-24).
     */
    const PATHS = {
        verify: '/api/paywall/temptoken/sdk/verify',
        paymentInit: '/api/paywall/masterpass/v2/by/sdk/payment/init',
        // The backend serves mark without v2 in the path.
        paymentMark: '/api/paywall/masterpass/by/sdk/payment/mark',
        recurringInit: '/api/paywall/masterpass/v2/by/sdk/recurring/init',
        recurringMark: '/api/paywall/masterpass/v2/by/sdk/recurring/mark',
    };
    async function verifyTempToken(http, tempToken, language) {
        const envelope = await http.send({
            method: 'GET',
            path: PATHS.verify,
            headers: { token: tempToken, includeMasterpassSession: 'true' },
        });
        return bodyOrThrow(envelope, language);
    }
    // ---------------------------------------------------------------------------------------------
    // payment init (PRD R3)
    /** 1.x PaymentType values, used by mark. */
    const PaymentType = { NonSecure: 1, ThreeD: 2, Otp: 3, Unknown: 4 };
    /** 1.x PaymentStatus values, used by mark. */
    const MarkStatus = { Started: 1, Unsuccessful: 2, Verified: 3 };
    /** ChannelId of the web SDK (1 Web, 2 Android, 3 iOS). */
    const WEB_CHANNEL_ID = 1;
    /**
     * In init, 4 means the order code was already used that day (MerchantUniqueCodeAlreadyExist). Init
     * also runs the fraud check: 89 is a rejection, 96 a timeout that blocked the payment.
     */
    const INIT_ERROR_CODES = new Map([
        ...PAYWALL_ERROR_CODES,
        ['4', 'INTENT_PAID'],
        ['89', 'FRAUD_REJECTED'],
        ['96', 'FRAUD_TIMEOUT'],
    ]);
    async function initPayment(http, auth, request, language) {
        const envelope = await http.send({
            method: 'POST',
            path: PATHS.paymentInit,
            headers: auth,
            body: request,
        });
        const body = bodyOrThrow(envelope, language, { codes: INIT_ERROR_CODES });
        const masterpass = body.Masterpass;
        const requestBody = masterpass?.MasterpassRequestBody;
        const masterpassToken = stripBearer(masterpass?.MasterpassToken);
        const masterpassPaymentId = masterpass?.Paywall?.MasterpassPaymentId;
        const paymentId = masterpass?.Paywall?.PaymentId;
        const uniqueCode = text$1(masterpass?.Paywall?.UniqueCode);
        const merchantUniqueCode = text$1(masterpass?.Paywall?.MerchantUniqueKey);
        if (!requestBody ||
            typeof requestBody !== 'object' ||
            !masterpassToken ||
            !masterpassPaymentId ||
            !Number.isSafeInteger(paymentId) ||
            !uniqueCode ||
            !merchantUniqueCode) {
            throw sdkError('INVALID_RESPONSE', language, 'PAYWALL');
        }
        return {
            sessionId: body.Session?.SessionRenewed === true ? body.Session.SessionId : undefined,
            masterpassPaymentId,
            paymentId: paymentId,
            uniqueCode,
            merchantUniqueCode,
            returnQueryString: masterpass?.Paywall?.MasterpassReturnQueryString,
            requestBody,
            masterpassToken,
        };
    }
    /** The backend's length limits on mark; longer values are cut rather than rejected. */
    const MARK_LIMITS = { ErrorCode: 100, ErrorMessage: 500, Response: 2500, CardMasked: 16 };
    async function markPayment(http, auth, request, language) {
        const body = { ...request };
        for (const [field, limit] of Object.entries(MARK_LIMITS)) {
            const value = body[field];
            if (value !== undefined && value.length > limit)
                body[field] = value.slice(0, limit);
        }
        const envelope = await http.send({ method: 'POST', path: PATHS.paymentMark, headers: auth, body });
        bodyOrThrow(envelope, language, { allowEmptyBody: true });
    }
    /** Recurring codes; 109 is also mark's answer for a record that is not Started or older than an hour. */
    const RECURRING_ERROR_CODES = new Map([
        ...PAYWALL_ERROR_CODES,
        ['109', 'RECURRING_NOT_FOUND'],
        ['114', 'INTEGRATION_ERROR'],
        ['115', 'INVALID_CARD_ALIAS'],
        // A Successful order with the same tracking code, phone and card, even an expired one.
        ['117', 'RECURRING_ALREADY_EXISTS'],
    ]);
    async function initRecurring(http, auth, request, language) {
        const envelope = await http.send({
            method: 'POST',
            path: PATHS.recurringInit,
            headers: auth,
            body: request,
        });
        const body = bodyOrThrow(envelope, language, { codes: RECURRING_ERROR_CODES });
        const masterpass = body.Masterpass;
        const requestBody = masterpass?.MasterpassRequestBody;
        const masterpassToken = stripBearer(masterpass?.MasterpassToken);
        const masterpassRecurringId = text$1(masterpass?.MasterpassRecurringId);
        if (!requestBody || typeof requestBody !== 'object' || !masterpassToken || !masterpassRecurringId) {
            throw sdkError('INVALID_RESPONSE', language, 'PAYWALL');
        }
        return {
            sessionId: body.Session?.SessionRenewed === true ? body.Session.SessionId : undefined,
            masterpassRecurringId,
            requestBody,
            masterpassToken,
        };
    }
    // ---------------------------------------------------------------------------------------------
    // recurring mark
    /** What the SDK reports; Paywall decides the record's status (1 Started, 4 Cancelled are its own). */
    const RecurringStatus = { Successful: 2, Unsuccessful: 3 };
    async function markRecurring(http, auth, request, language) {
        const body = { ...request };
        for (const field of ['ErrorCode', 'ErrorMessage', 'Response']) {
            const value = body[field];
            const limit = MARK_LIMITS[field];
            if (value !== undefined && value.length > limit)
                body[field] = value.slice(0, limit);
        }
        const envelope = await http.send({ method: 'POST', path: PATHS.recurringMark, headers: auth, body });
        bodyOrThrow(envelope, language, { allowEmptyBody: true, codes: RECURRING_ERROR_CODES });
    }
    // ---------------------------------------------------------------------------------------------
    function bodyOrThrow(envelope, language, options = {}) {
        if (!envelope.result)
            throw paywallError(envelope, language, options.codes);
        if (envelope.body === undefined || envelope.body === null) {
            if (options.allowEmptyBody)
                return envelope.body;
            throw sdkError('INVALID_RESPONSE', language, 'PAYWALL');
        }
        return envelope.body;
    }
    /** PRD 4.4: Masterpass token/generate answers with a "Bearer " prefix that must not be sent twice. */
    function stripBearer(token) {
        const trimmed = token?.trim();
        if (!trimmed)
            return undefined;
        return trimmed.replace(/^Bearer\s+/i, '');
    }
    function text$1(value) {
        return typeof value === 'string' && value.trim() ? value.trim() : undefined;
    }

    /**
     * The order details payment init carries next to the intent: return addresses, products and the
     * customer, checked here so a bad value fails before any call and in Paywall's shape.
     * The amount is not among them; Paywall takes it from the intent and checks the products against it.
     */
    function readOrder(params, language) {
        const successUrl = httpUrl(params.successUrl);
        const failUrl = httpUrl(params.failUrl);
        if (!successUrl || !failUrl)
            throw sdkError('INVALID_PARAMETER', language);
        if (!Array.isArray(params.products) || params.products.length === 0)
            throw sdkError('INVALID_PARAMETER', language);
        const products = params.products.map((product) => readProduct(product, language));
        const customer = readCustomer(params.customer);
        return {
            PaymentDetail: {
                MerchantSuccessBackUrl: successUrl,
                MerchantFailBackUrl: failUrl,
                ChannelId: WEB_CHANNEL_ID,
            },
            ...(customer && { Customer: customer }),
            Products: products,
        };
    }
    function readProduct(product, language) {
        if (!product || typeof product !== 'object')
            throw sdkError('INVALID_PARAMETER', language);
        const productId = text(product.productId);
        const productName = text(product.productName);
        if (!productId || !productName || !isAmount(product.productAmount))
            throw sdkError('INVALID_PARAMETER', language);
        return pick({
            ProductId: productId,
            ProductName: productName,
            ProductAmount: product.productAmount,
            ProductCategory: text(product.productCategory),
            ProductDescription: text(product.productDescription),
        });
    }
    function readCustomer(customer) {
        if (!customer || typeof customer !== 'object')
            return undefined;
        const fields = pick({
            FullName: text(customer.fullName),
            Phone: text(customer.phone),
            Email: text(customer.email),
            Country: text(customer.country),
            City: text(customer.city),
            Address: text(customer.address),
            IdentityNumber: text(customer.identityNumber),
            TaxNumber: text(customer.taxNumber),
        });
        return Object.keys(fields).length > 0 ? fields : undefined;
    }
    /** An absolute http or https address; Paywall sends the payer there after 3D. */
    function httpUrl(value) {
        if (typeof value !== 'string')
            return undefined;
        const address = value.trim();
        try {
            const { protocol } = new URL(address);
            return protocol === 'https:' || protocol === 'http:' ? address : undefined;
        }
        catch {
            return undefined;
        }
    }
    function isAmount(value) {
        return typeof value === 'number' && Number.isFinite(value) && value > 0;
    }
    function text(value) {
        return typeof value === 'string' && value.trim() ? value.trim() : undefined;
    }
    /** Drops the fields left undefined, so Paywall applies its own defaults. */
    function pick(fields) {
        return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
    }

    /**
     * Paywall's MasterpassRequestBody carries placeholders where the card fields go; Paywall never sees
     * the card (1.x contract). A field is replaced only when its whole value is the placeholder.
     *
     * Card number, CVV and expiry are never filled in through placeholders. They go only into the
     * top-level fields set below, which the vendored SDK encrypts; a placeholder for them anywhere else
     * (customParameters, orderDetails, ...) would send them to Masterpass in plain text.
     */
    const PLACEHOLDERS = {
        holderName: '%CARD_HOLDER_NAME_REPLACE%',
        alias: '%CARD_ALIAS_REPLACE%',
    };
    /** The body for the Masterpass payment service, built from Paywall's body; amounts are never touched (R12). */
    function buildPaymentPayload(requestBody, input, session) {
        const payload = JSON.parse(JSON.stringify(requestBody));
        const { card, alias } = input;
        replacePlaceholders(payload, {
            ...(card && { [PLACEHOLDERS.holderName]: card.holderName }),
            ...(alias && { [PLACEHOLDERS.alias]: alias }),
        });
        // The vendored services read cvc (and directPayment/registerAndPurchase encrypt it). A saved card
        // is paid without CVV.
        payload.cvc = card?.cvv ?? '';
        if (input.service === 'payment') {
            payload.cardAlias = alias;
        }
        else if (card) {
            payload.cardNumber = card.number;
            payload.expiryDate = card.expiry;
            payload.cardHolderName = card.holderName;
            if (input.service === 'directPayment') {
                delete payload.cardAlias;
            }
            else {
                payload.cardAlias = alias;
                // 1.x filled these from the merchant; v2 takes them from the session when Paywall leaves them out.
                payload.accountKey ?? (payload.accountKey = session.userPhone);
                payload.accountKeyType ?? (payload.accountKeyType = 'Msisdn');
                payload.merchantUserId ?? (payload.merchantUserId = session.userId);
                payload.isMsisdnValidatedByMerchant ?? (payload.isMsisdnValidatedByMerchant = true);
            }
        }
        if (session.terminalGroupId)
            payload.terminalGroupId ?? (payload.terminalGroupId = session.terminalGroupId);
        return payload;
    }
    function replacePlaceholders(node, replacements) {
        if (!node || typeof node !== 'object')
            return;
        const entries = Array.isArray(node) ? node.entries() : Object.entries(node);
        for (const [key, value] of entries) {
            if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(replacements, value)) {
                node[key] = replacements[value];
            }
            else if (value && typeof value === 'object') {
                replacePlaceholders(value, replacements);
            }
        }
    }

    /** Helpers for the payment flow's reports to Paywall (PRD 4.4): an attempt's reports go out one after another. */
    /** Sends an attempt's reports one after another: each starts once the previous one is answered. */
    function reportQueue() {
        let queue = Promise.resolve();
        return (send) => {
            const run = queue.then(send, send);
            queue = run.catch(() => undefined);
            return run;
        };
    }
    /** The answer's own token first; after a code, the verification's token if the answer has none. */
    function transactionToken(outcome, via) {
        return outcome.result?.token || outcome.flow.token || via?.flow.token || undefined;
    }
    function waitAtMost(task, ms) {
        let timer;
        const timeout = new Promise((resolve) => {
            timer = setTimeout(resolve, ms);
        });
        return Promise.race([task, timeout]).then(() => clearTimeout(timer));
    }

    /** PRD 4.4: on 3D the SDK waits at most this long for its mark before redirecting, and does not retry it. */
    const THREE_D_MARK_WAIT_MS = 2000;
    /** Mark's MasterpassOrderId may not be empty; 1.x sent this when Masterpass returned no reference. */
    const NO_ORDER_ID = '-';
    /**
     * PRD 4.2 steps 9-13: Paywall builds the Masterpass request from the intent and the order details,
     * the SDK sends it with the card, runs the verifications and reports the transaction token. The last
     * step is ready_to_commit; the merchant server commits.
     */
    function pay(ctx, params) {
        return runFlow(ctx, async () => {
            const { intentId, source } = readParams(params, ctx.language);
            const order = readOrder(params, ctx.language);
            ctx.session.assertActive('payment');
            if (source.type === 'new' && source.payload.alias)
                await checkSaveAlias(ctx, source.payload.alias);
            const { card, payload } = source.type === 'saved' ? await savedCardChoice(ctx, source.alias, order.Customer?.FullName) : source;
            const init = await initPayment(ctx.paywall, ctx.session.paywallAuth, { SessionId: ctx.session.sessionId, MasterpassIntentId: intentId, Card: card, ...order }, ctx.language);
            if (init.sessionId)
                ctx.session.sessionId = init.sessionId;
            const flow = {
                ctx,
                token: init.masterpassToken,
                attemptToken: true,
                handlers: paymentHandlers(ctx, init),
            };
            return callMasterpass(flow, null, () => ctx.gateway.call((sdk) => sdk.paymentService[payload.service], buildPaymentPayload(init.requestBody, payload, ctx.session), { token: init.masterpassToken }));
        });
    }
    function readParams(params, language) {
        const intentId = typeof params?.intentId === 'string' ? params.intentId.trim() : '';
        if (!intentId)
            throw sdkError('INVALID_PARAMETER', language);
        const source = params.source;
        if (source?.type === 'saved') {
            return { intentId, source: { type: 'saved', alias: checkAlias(source.alias, language) } };
        }
        if (source?.type === 'new') {
            const card = checkCard(source.card, language);
            const paywallCard = {
                IsSavedCard: false,
                CardBin: card.bin,
                CardMasked: card.masked,
                OwnerName: card.holderName,
            };
            if (source.save === undefined) {
                return { intentId, source: { type: 'new', card: paywallCard, payload: { service: 'directPayment', card } } };
            }
            // PRD 4.10 'before': Masterpass saves the card when the payment completes. The backend does not
            // support saving after the payment ('after'), so that method is not offered.
            const alias = checkAlias(source.save?.alias, language);
            return {
                intentId,
                source: {
                    type: 'new',
                    card: paywallCard,
                    payload: { service: 'registerAndPurchase', card, alias },
                },
            };
        }
        throw sdkError('INVALID_PARAMETER', language);
    }
    /**
     * The card to save must not take a saved card's alias (see checkAliasFree). The list is read with the
     * session's own token; when that read fails the payment, which has its own token, goes on unchecked.
     */
    async function checkSaveAlias(ctx, alias) {
        if (!ctx.session.knowsCards)
            await getAccount(ctx).catch(() => undefined);
        if (ctx.session.hasCardAlias(alias))
            throw sdkError('CARD_ALIAS_IN_USE', ctx.language);
    }
    async function savedCardChoice(ctx, alias, customerName) {
        const { cardBin, cardMasked } = await savedCardDigits(ctx, alias);
        return {
            card: {
                IsSavedCard: true,
                CardBin: cardBin,
                CardMasked: cardMasked,
                // TODO(backend): Masterpass's card list has no holder name; the customer's name, else the alias (1.x).
                OwnerName: customerName ?? alias,
            },
            payload: { service: 'payment', alias },
        };
    }
    /**
     * Paywall needs a saved card's BIN and mask (pay and recurring). They come from the card list
     * getAccount read; when the page has not read it (or the card was added since), it is read once here.
     */
    async function savedCardDigits(ctx, alias) {
        let card = ctx.session.savedCard(alias);
        if (!card) {
            await getAccount(ctx);
            card = ctx.session.savedCard(alias);
        }
        if (!card)
            throw sdkError('CARD_NOT_FOUND', ctx.language);
        const masked = card.maskedNumber.replace(/\s/g, '');
        // Paywall wants eight BIN digits: the longer of the list's BIN and the mask's leading digits gives
        // them; fewer go only when Masterpass gives no more.
        const binDigits = [card.bin, masked]
            .map((text) => /^\d*/.exec(text)?.[0] ?? '')
            .reduce((longer, digits) => (digits.length > longer.length ? digits : longer))
            .slice(0, 8);
        const firstSix = binDigits.length >= 6 ? binDigits.slice(0, 6) : undefined;
        // Masterpass masks a 15-digit Amex as 374427*******03: two digits at the end, not four.
        const lastDigits = /\d{2,4}$/.exec(masked)?.[0];
        if (!firstSix || !lastDigits)
            throw sdkError('INVALID_RESPONSE', ctx.language, 'MASTERPASS');
        return { cardBin: binDigits, cardMasked: maskCard(firstSix, lastDigits) };
    }
    /**
     * PRD 4.4 mark table. An attempt's marks go out one after another, each after the previous one's
     * answer. Only the verified mark holds the step back until Paywall confirms it; the started mark of
     * the first code and the failure mark do not, and the 3D mark is waited for at most
     * THREE_D_MARK_WAIT_MS.
     */
    function paymentHandlers(ctx, init) {
        const enqueue = reportQueue();
        /** Paywall's commit takes these; the session ID is read after init, which may have renewed it. */
        const commit = {
            sessionId: ctx.session.sessionId,
            masterpassPaymentId: init.masterpassPaymentId,
            paymentId: init.paymentId,
            uniqueCode: init.uniqueCode,
            merchantUniqueCode: init.merchantUniqueCode,
        };
        let started = false;
        /** A mark of this attempt, with what Masterpass answered (if it did). */
        const send = (outcome, request) => () => markPayment(ctx.paywall, ctx.session.paywallAuth, {
            MasterpassPaymentId: init.masterpassPaymentId,
            MasterpassOrderId: nonEmpty(outcome?.result?.retrievalReferenceNumber) ?? NO_ORDER_ID,
            ...request,
            ...(outcome?.raw && { Response: outcome.raw }),
        }, ctx.language);
        /** Every attempt that ends without success is reported; the report does not hold the step back. */
        const reportFailure = (error, outcome, via, type = via ? PaymentType.Otp : PaymentType.Unknown, threeDAddress) => {
            const reported = reportedError(error);
            const token = outcome ? transactionToken(outcome, via) : undefined;
            enqueue(send(outcome, {
                PaymentType: type,
                PaymentStatus: MarkStatus.Unsuccessful,
                ErrorCode: reported.code,
                ErrorMessage: reported.message,
                ...(threeDAddress && { ThreeDAddress: threeDAddress }),
                ...(token && { MasterpassPaymentToken: token }),
            })).catch(() => undefined);
        };
        return {
            async verified(outcome, via) {
                const token = transactionToken(outcome, via);
                if (!token) {
                    // Paywall cannot be told "verified" without the token, which commit needs (PRD 4.4).
                    const error = sdkError('INVALID_RESPONSE', ctx.language, 'MASTERPASS');
                    reportFailure(error, outcome, via);
                    return failed(error);
                }
                // R14: ready_to_commit only after Paywall confirms it has the token.
                await enqueue(() => notifyPaywall(send(outcome, {
                    PaymentType: via ? PaymentType.Otp : PaymentType.NonSecure,
                    PaymentStatus: MarkStatus.Verified,
                    MasterpassPaymentToken: token,
                }), ctx.language));
                return readyToCommit(commit);
            },
            codeRequested(outcome) {
                // Only the attempt's first code is reported; later codes, resends and wrong codes are not.
                if (started)
                    return;
                started = true;
                const token = transactionToken(outcome, null);
                enqueue(send(outcome, {
                    PaymentType: PaymentType.Otp,
                    PaymentStatus: MarkStatus.Started,
                    ...(token && { MasterpassPaymentToken: token }),
                })).catch(() => undefined);
            },
            async threeD(outcome, url) {
                // Paywall's return parameter goes on the 3D address so the bank sends the payer back to it (1.x).
                const address = withQuery(url, init.returnQueryString);
                if (!isHttpsUrl(address)) {
                    // Never sent to the payer (a javascript: address would run on the page); the attempt ends here.
                    const error = sdkError('INVALID_3D_URL', ctx.language, 'MASTERPASS');
                    reportFailure(error, outcome, null, PaymentType.ThreeD, url);
                    return failed(error);
                }
                // The token also reaches Paywall with the 3D return, so a lost mark does not stop the redirect.
                const token = transactionToken(outcome, null);
                const sent = enqueue(send(outcome, {
                    PaymentType: PaymentType.ThreeD,
                    PaymentStatus: MarkStatus.Started,
                    ThreeDAddress: url,
                    ...(token && { MasterpassPaymentToken: token }),
                })).catch(() => undefined);
                await waitAtMost(sent, THREE_D_MARK_WAIT_MS);
                return redirect3d(address, commit);
            },
            async rejected(error, outcome, via) {
                reportFailure(error, outcome, via);
            },
        };
    }
    function withQuery(url, query) {
        const params = query?.replace(/^[?&]/, '');
        if (!params)
            return url;
        return `${url}${url.includes('?') ? '&' : '?'}${params}`;
    }
    function isHttpsUrl(value) {
        try {
            return new URL(value).protocol === 'https:';
        }
        catch {
            return false;
        }
    }

    const RECURRING_ORDER_PATH = '/account/api/RecurringOrder';
    /** Delete answers that mean the order is not at Masterpass, which is what remove is for. */
    const ORDER_GONE = new Set(['RECURRING_PAYMENT_ORDER_NOT_FOUND', 'RECURRING_ORDER_NOT_FOUND']);
    /**
     * Recurring init opens the record from the intent and gives the RecurringOrder body; the SDK sends it
     * to Masterpass as it is, runs the bank's code and reports the result with mark.
     */
    function registerRecurring(ctx, params) {
        return runFlow(ctx, async () => {
            const intentId = typeof params?.intentId === 'string' ? params.intentId.trim() : '';
            if (!intentId)
                throw sdkError('INVALID_PARAMETER', ctx.language);
            const alias = checkAlias(params.alias, ctx.language);
            ctx.session.assertActive('payment');
            const { cardMasked } = await savedCardDigits(ctx, alias);
            const init = await initRecurring(ctx.paywall, ctx.session.paywallAuth, { SessionId: ctx.session.sessionId, MasterpassIntentId: intentId, CardAlias: alias, CardMasked: cardMasked }, ctx.language);
            if (init.sessionId)
                ctx.session.sessionId = init.sessionId;
            // Masterpass asks for the bank's code here; 3D is not part of a recurring order.
            const flow = {
                ctx,
                token: init.masterpassToken,
                attemptToken: true,
                handlers: recurringHandlers(ctx, init.masterpassRecurringId),
            };
            return callMasterpass(flow, null, () => ctx.gateway.send(RECURRING_ORDER_PATH, init.requestBody, { token: init.masterpassToken }));
        });
    }
    /** Mark carries only the outcome: Successful when the code is verified, Unsuccessful on any failure. */
    function recurringHandlers(ctx, masterpassRecurringId) {
        const send = (outcome, request) => () => markRecurring(ctx.paywall, ctx.session.paywallAuth, { MasterpassRecurringId: masterpassRecurringId, ...request, ...(outcome?.raw && { Response: outcome.raw }) }, ctx.language);
        return {
            async verified(outcome) {
                // completed only after Paywall confirms: a record left Started can be neither charged nor deleted.
                await notifyPaywall(send(outcome, { Status: RecurringStatus.Successful }), ctx.language);
                return completed({ masterpassRecurringId });
            },
            async rejected(error, outcome) {
                // The failure report does not hold the step back.
                const reported = reportedError(error);
                send(outcome, {
                    Status: RecurringStatus.Unsuccessful,
                    ErrorCode: reported.code,
                    ErrorMessage: reported.message,
                })().catch(() => undefined);
            },
        };
    }
    /**
     * Masterpass deletes a recurring order only through its SDK. Paywall is not told: the merchant
     * server deletes Paywall's record with recurring/delete.
     */
    function removeRecurring(ctx, params) {
        return runFlow(ctx, async () => {
            const alias = checkAlias(params?.alias, ctx.language);
            // Sent as given: Masterpass's productId tells letter case apart.
            const trackingCode = typeof params?.trackingCode === 'string' ? params.trackingCode : '';
            if (!trackingCode.trim())
                throw sdkError('INVALID_PARAMETER', ctx.language);
            ctx.session.assertActive('account');
            const flow = {
                ctx,
                token: ctx.session.masterpassToken,
                handlers: { verified: async () => completed(undefined) },
            };
            const outcome = await ctx.gateway.call((sdk) => sdk.accountService.recurringOrderDelete, {
                accountKey: ctx.session.userPhone,
                cardAlias: alias,
                productId: trackingCode,
                requestReferenceNumber: requestReferenceNumber(),
            }, { token: flow.token });
            if (!outcome.ok) {
                if (ORDER_GONE.has(outcome.errorCode ?? ''))
                    return completed(undefined);
                return failed(masterpassError(outcome, ctx));
            }
            // A code Masterpass asks for before deleting goes through the usual verification.
            if (outcome.responseCode !== undefined && outcome.responseCode !== '0000')
                return continueFlow(flow, outcome, null);
            return completed(undefined);
        });
    }

    function createMasterpassApi(ctx) {
        /** Data functions throw, and only PaywallSdkError (PRD R11). */
        const data = async (read) => {
            try {
                return await read();
            }
            catch (error) {
                throw toSdkError(error, ctx.language);
            }
        };
        return Object.freeze({
            getAccount: () => data(() => getAccount(ctx)),
            link: () => link(ctx),
            addCard: (params) => addCard(ctx, params),
            removeCard: (params) => removeCard(ctx, params),
            pay: (params) => pay(ctx, params),
            recurring: Object.freeze({
                register: (params) => registerRecurring(ctx, params),
                remove: (params) => removeRecurring(ctx, params),
            }),
        });
    }

    const PAYWALL_TIMEOUT_MS = 20000;
    /** Masterpass calls can wait on the bank. */
    const MASTERPASS_TIMEOUT_MS = 30000;
    /**
     * Verifies the temp token and returns a ready SDK (PRD R11). Each instance keeps its own session;
     * a new temp token means a new instance. Throws PaywallSdkError.
     */
    async function create(options) {
        const language = options?.language === 'en' ? 'en' : 'tr';
        try {
            if (!options ||
                !isEnvironment(options.environment) ||
                typeof options.token !== 'string' ||
                !options.token.trim() ||
                (options.language !== undefined && options.language !== 'tr' && options.language !== 'en')) {
                throw sdkError('INVALID_OPTIONS', language);
            }
            const paywall = new PaywallHttp(paywallApiUrl(options.environment), PAYWALL_TIMEOUT_MS, language);
            const verified = await verifyTempToken(paywall, options.token.trim(), language);
            const session = Session.fromVerify(verified, options.environment, language);
            const gateway = new MasterpassGateway(session.masterpassEndpoint, session.merchantId, language, MASTERPASS_TIMEOUT_MS);
            return Object.freeze({ masterpass: createMasterpassApi({ session, paywall, gateway, language }) });
        }
        catch (error) {
            throw toSdkError(error, language);
        }
    }

    /**
     * Paywall JS SDK 2.0: Masterpass with intent and server-side commit (PRD "Masterpass Web SDK 2.0").
     * The public API is described in PRD 4.9; the merchant integration in PRD 5.
     */
    const PaywallSDK = Object.freeze({ create });
    /** Kept in sync with package.json; a test checks it. */
    const SDK_VERSION = '2.1.0';

    exports.PaywallSDK = PaywallSDK;
    exports.PaywallSdkError = PaywallSdkError;
    exports.SDK_VERSION = SDK_VERSION;
    exports.create = create;

}));
//# sourceMappingURL=paywall-jssdk.2.1.0.umd.js.map
