# Paywall JavaScript SDK

Paywall JavaScript SDK'nın üye işyerlerine dağıtılan dosyası, dokümanı ve test aracı. SDK, ödeme sayfanıza Masterpass ile ödeme, kart yönetimi, ön provizyon ve talimatlı ödeme (recurring) eklemek için kullanılan tarayıcı SDK'sıdır.

**Sürüm:** `2.1.0`

| Klasör | İçerik |
|---|---|
| [`public-sdk/`](public-sdk/) | SDK'nın sayfaya `<script>` ile eklenen dosyası (`paywall-jssdk.2.1.0.umd.js`) ve source map'i. Bu dosyayı kendi sunucunuzdan yayınlarsınız; ayrıntılar aşağıdaki [Kurulum](#kurulum) bölümünde. 1.x'in son sürümü (`paywall-jssdk.1.0.11.umd.js`) de aynı klasördedir |
| [`paywall-sdk-test/`](paywall-sdk-test/) | SDK'yı gerçek Paywall ve Masterpass test ortamlarında denemek için Angular test aracı. Her çağrıda verilen parametreleri, SDK'nın döndüğü adımı ve SDK'nın attığı HTTP isteklerini gösterir. Kurulum ve kullanım: [`paywall-sdk-test/README.md`](paywall-sdk-test/README.md) |

## Hızlı başlangıç

```html
<script src="/js/paywall-jssdk.2.1.0.umd.js"></script>
<script type="module">
  const sdk = await window.PaywallSDK.create({ environment: 'prod', token: tempToken });
  const account = await sdk.masterpass.getAccount();
</script>
```

Test aracını çalıştırmak için:

```bash
cd paywall-sdk-test
npm install
npm start   # http://localhost:4200/sdk-test
```

1.x entegrasyonları (`window.PaywallJsSdk`) çalışmaya devam eder; geçiş zorunlu değildir. Geçiş tablosu aşağıdaki [1.x sürümünden geçiş](#1x-sürümünden-geçiş) bölümündedir.

Bu sayfanın geri kalanı SDK'nın tam dokümanıdır.

---

# Paywall JavaScript SDK 2.0 — Masterpass

Ödeme sayfanıza Masterpass ile ödeme, kart yönetimi, ön provizyon ve talimatlı ödeme (recurring) eklemek için kullanılan tarayıcı SDK'sı. SDK'nın `<script>` ile kullanılan dosyası (`paywall-jssdk.2.1.0.umd.js`) `public-sdk/` klasöründedir.

2.0'da tutar, taksit ve sipariş kodu tarayıcıdan gelmez. Sunucunuz ödeme anında Paywall'da bir **intent** açar. Tarayıcıdaki SDK yalnızca kartı seçtirir ve doğrulamayı (SMS kodu, 3D) yaptırır. Doğrulama bitince SDK size commit için gereken değerleri verir; parayı sunucunuz bu değerlerle verdiği **commit** emriyle çeker. Tarayıcıyı kurcalayan biri tutarı değiştiremez; siparişiniz yalnızca sunucunuzun aldığı commit cevabıyla onaylanır.

> Paywall servislerinin alan ayrıntıları [developer.paywall.one](https://developer.paywall.one) servis sayfalarındadır.

## İçindekiler

- [Nasıl çalışır](#nasıl-çalışır)
- [Ön koşullar](#ön-koşullar)
- [Kurulum](#kurulum)
- [Adım 1: Temp token alın (sunucu)](#adım-1-temp-token-alın-sunucu)
- [Adım 2: SDK'yı başlatın ve hesap durumunu okuyun](#adım-2-sdkyı-başlatın-ve-hesap-durumunu-okuyun)
- [Adım 3: Intent açın (sunucu)](#adım-3-intent-açın-sunucu)
- [Adım 4: Ödemeyi başlatın ve adımları yönetin](#adım-4-ödemeyi-başlatın-ve-adımları-yönetin)
- [Adım 5: Commit edin (sunucu)](#adım-5-commit-edin-sunucu)
- [3D'li ödeme](#3dli-ödeme)
- [Hesap ve kart işlemleri](#hesap-ve-kart-işlemleri)
- [Yeni kartı kaydederek ödeme](#yeni-kartı-kaydederek-ödeme)
- [Ön provizyonlu ödeme](#ön-provizyonlu-ödeme)
- [Talimatlı ödeme](#talimatlı-ödeme)
- [API referansı](#api-referansı)
- [Hatalar](#hatalar)
- [Hata ve kenar durumları](#hata-ve-kenar-durumları)
- [1.x sürümünden geçiş](#1x-sürümünden-geçiş)
- [Yayın öncesi kontrol listesi](#yayın-öncesi-kontrol-listesi)

## Nasıl çalışır

| # | Nerede | Ne olur |
|---|---|---|
| 1 | Sunucu | Sayfa açılırken Paywall'dan temp token alırsınız |
| 2 | Tarayıcı | SDK temp token ile başlar, ödeyicinin Masterpass hesabını ve kartlarını okur |
| 3 | Sunucu | Ödeyici "Öde"ye basınca tutarı kendi kaydınızdan okuyup intent açarsınız |
| 4 | Tarayıcı | `pay()` ödemeyi başlatır; SDK gerekirse kod ister ya da 3D'ye yönlendirir. Doğrulama bitince adım `ready_to_commit` olur |
| 5 | Sunucu | SDK'nın verdiği `sessionId` ve `masterpassPaymentId` ile commit edersiniz. Para bu çağrıyla çekilir; ödemeyi siparişe karşı doğrulayıp onaylarsınız |

Yazmanız gereken parçalar:

| Parça | Nerede | Ne yapar |
|---|---|---|
| Ödeme sayfası | Tarayıcı | SDK'yı başlatır, kartları gösterir, `pay` çağırır, dönen adıma göre ekranı yönetir |
| Temp token | Sunucu | Sayfa açılırken `temptoken/sdk` çağırır, token'ı sayfaya verir |
| Intent uç noktası | Sunucu | "Öde"ye basılınca tutarı kendi kaydından okur, intent açar |
| Onay uç noktası | Sunucu | Commit eder, siparişi onaylar |
| 3D dönüş adresi | Sunucu | Onay uç noktasıyla aynı fonksiyonu çağırır |

Masterpass'e ve Paywall'un SDK servislerine giden çağrıları SDK yapar. Kart bilgisi yalnızca Masterpass'e gider; sunucunuza ve Paywall'a uğramaz.

## Ön koşullar

- **Masterpass ödeme geçidi:** Üye işyerinizde tanımlı olmalıdır. APM tarafında Masterpass bağlantısı olması yetmez.
- **Anahtarlar:** Temp token Public anahtarla; intent ve commit Private anahtarla çağrılır. Private anahtarı tarayıcıya vermeyin. Başlıklar için [yetkilendirme dokümanına](https://developer.paywall.one/client-side-servisler/2.-yetkilendirme-sdk) bakın.
- **Ödeyici bilgisi:** Ödeyicinin sizdeki tekil kimliği (`UserId`) ve doğrulanmış telefon numarası (`UserPhone`).
- **Dönüş adresi:** 3D doğrulamasından sonra ödeyicinin döneceği bir sayfa.

## Kurulum

`public-sdk/` klasöründeki `paywall-jssdk.2.1.0.umd.js` dosyası SDK'nın tarayıcıda doğrudan kullanılan halidir. Masterpass SDK'sı dosyanın içindedir; ayrıca bir dosya yüklemezsiniz. Dosya sayfaya `window.PaywallSDK` nesnesini ekler.

1. `paywall-jssdk.2.1.0.umd.js` dosyasını indirin ve **kendi sunucunuzdan** yayınlayın. Ödeme sayfasındaki script kart bilgisine erişir; dosyanın sizin kontrolünüzde olması gerekir.
2. Ödeme sayfanıza ekleyin:

```html
<script src="/js/paywall-jssdk.2.1.0.umd.js"></script>
<script type="module">
  const { PaywallSDK } = window;
  const sdk = await PaywallSDK.create({ environment: 'prod', token: tempToken });
  // ...
</script>
```

- **Sabit sürüm:** Dosya adındaki sürümü koruyun. Yeni sürüme geçerken dosyayı ve sayfadaki adı birlikte değiştirin.
- **`integrity` (SRI):** Dosyayı bir CDN'den ya da başka bir alan adından yüklüyorsanız `integrity` ekleyin. Tarayıcı hash tutmazsa script'i çalıştırmaz. Hash'i dosyadan üretin:

```bash
openssl dgst -sha384 -binary paywall-jssdk.2.1.0.umd.js | openssl base64 -A
```

```html
<script src="https://cdn.example.com/paywall-jssdk.2.1.0.umd.js"
        integrity="sha384-ÜRETTİĞİNİZ_HASH" crossorigin="anonymous"></script>
```

- **Örnekler:** Bu dokümandaki tarayıcı örnekleri `await` kullanır. Kodunuzu `<script type="module">` içinde ya da bir `async` fonksiyonda çalıştırın.
- **TypeScript ve npm:** Build sistemi kullanıyorsanız aynı SDK'yı npm paketi olarak kurabilirsiniz (`npm install @paywallone/js-sdk`); tipler pakete dahildir.

### Ortamlar

| `environment` | Paywall API | Masterpass |
|---|---|---|
| `prod` | `https://payment-api.paywall.com.tr` | Canlı |
| `test` | `https://test-payment-api.itspaywall.com` | Test |
| `dev` | `https://dev-payment-api.itspaywall.com` | Test |

Sunucu çağrılarınızda da aynı ortamın Paywall adresini kullanın. Temp token'daki Masterpass oturumu farklı bir Masterpass ortamı belirtiyorsa SDK onu kullanır.

### İçerik Güvenliği Politikası (CSP)

Sayfanızda CSP varsa SDK'nın çağırdığı adreslere `connect-src` ile izin verin:

| Ortam | Paywall | Masterpass |
|---|---|---|
| `prod` | `https://payment-api.paywall.com.tr` | `https://mp-sdk.masterpassturkiye.com` |
| `test` | `https://test-payment-api.itspaywall.com` | `https://mp-test-sdk.masterpassturkiye.com` |
| `dev` | `https://dev-payment-api.itspaywall.com` | `https://mp-test-sdk.masterpassturkiye.com` |

Masterpass oturumunuz UAT ortamındaysa `https://mp-uat-sdk.masterpassturkiye.com` adresine de izin verin. SDK `eval` kullanmaz; `'unsafe-eval'` gerekmez.

```
Content-Security-Policy: script-src 'self'; connect-src 'self' https://payment-api.paywall.com.tr https://mp-sdk.masterpassturkiye.com
```

SDK dosyasını başka bir alan adından yüklüyorsanız o adresi `script-src` listesine ekleyin.

## Adım 1: Temp token alın (sunucu)

Sayfa açılırken sunucunuz Paywall'dan bir temp token alır. Bu, 1.x'teki servisin aynısıdır.

**İstek:** `POST /api/paywall/temptoken/sdk` — Public anahtar

```json
{
  "ClientCardSave": true,
  "ThreeDSession": false,
  "ClientSdk": true,
  "ScopeBased": false,
  "Scope": 0,
  "ExpiryMin": 1440,
  "IncludeMasterpassSession": true,
  "MasterpassSession": {
    "ReferenceCode": "b0a6c1f4-3f0e-4a3b-9f0d-0a7c2f1d5e11",
    "UserId": "uye-12345",
    "UserPhone": "905xxxxxxxxx",
    "Force3D": false,
    "PhoneVerifiedByMerchant": true
  }
}
```

**Cevap:**

```json
{
  "ErrorCode": 0,
  "Result": true,
  "Body": {
    "Token": "eyJhbGciOi...",
    "ExpiryDateTime": "2026-11-06T19:00:00",
    "Masterpass": {
      "SessionId": "e90d151a-3174-453d-8c77-90429fbf5621"
    }
  }
}
```

- `Body.Token`'ı sayfaya verin. Başka bir alanı sayfaya taşımanız gerekmez; SDK oturum bilgisini bu token ile kendisi okur.
- `Body.Masterpass.SessionId`'yi sunucunuzda saklayın. Ödeme ve talimat intent'leri bu oturumla açılır ([Adım 3](#adım-3-intent-açın-sunucu)).
- `UserPhone`, ödeyicinin Masterpass hesabını bulmak için kullanılır. `UserId` ve `UserPhone` SDK fonksiyonlarına parametre olarak verilmez; her zaman bu oturumdan okunur.
- `Force3D: true` gönderirseniz bu oturumdaki bütün ödemeler 3D ile doğrulanır. Ödeme bazında değiştirilemez.
- `IncludeMasterpassSession: true` zorunludur. Masterpass oturumu olmayan token ile SDK başlamaz (`MASTERPASS_SESSION_MISSING`).

## Adım 2: SDK'yı başlatın ve hesap durumunu okuyun

```js
const { PaywallSDK } = window;

const sdk = await PaywallSDK.create({ environment: 'prod', token: tempToken });
const account = await sdk.masterpass.getAccount();
```

`create` temp token'ı doğrular ve SDK'yı tek çağrıda hazır hale getirir. Yeni bir temp token aldığınızda `create` ile yeni bir örnek oluşturun.

`getAccount()` cevabı:

```json
{
  "state": "LINKED",
  "cards": [
    {
      "alias": "Maaş kartım",
      "maskedNumber": "540061******1616",
      "bin": "540061",
      "type": "Credit",
      "isDefault": true,
      "isExpired": false
    }
  ]
}
```

| `state` | Anlamı | Sayfada ne gösterilir |
|---|---|---|
| `NO_ACCOUNT` | Ödeyicinin Masterpass hesabı yok | Yeni kart formu. Ödeyici isterse kartını kaydederek öder; hesap o anda oluşur |
| `NOT_LINKED` | Hesabı var ama bu üye işyerine bağlı değil | "Masterpass kartlarımı kullan" seçeneği. [`link()`](#hesabı-bağlama-link) çağrılır |
| `LINKED` | Hesap bağlı | `account.cards` listesi. Ödeyici kart seçer, kart ekleyebilir ya da silebilir |

`cards` yalnızca `LINKED` durumda doludur.

## Adım 3: Intent açın (sunucu)

Ödeyici "Öde"ye basınca sayfa sunucunuza yalnızca siparişi ve seçilen taksiti söyler. Tutarı sunucunuz kendi kaydından okur ve Paywall'da intent açar.

**İstek:** `POST /api/paywall/masterpass/v2/intent` — Private anahtar

```json
{
  "SessionId": "e90d151a-3174-453d-8c77-90429fbf5621",
  "HalfPayment": false,
  "PaymentDetail": {
    "Amount": 1000.0,
    "MerchantUniqueCode": "siparis-123",
    "TrackingCode": "takip-123",
    "CurrencyId": 1,
    "Installment": 1
  },
  "UserPhone": "905xxxxxxxxx"
}
```

| Alan | Zorunlu | Anlamı |
|---|---|---|
| `SessionId` | Evet | Temp token cevabındaki `Body.Masterpass.SessionId` ([Adım 1](#adım-1-temp-token-alın-sunucu)) |
| `PaymentDetail.Amount` | Evet | Çekilecek tutar, sıfırdan büyük |
| `PaymentDetail.MerchantUniqueCode` | Evet | Sipariş kodu, en fazla 250 karakter. Sorgulama, iptal, iade ve provizyon işlemleri sonradan bu kodla yapılır |
| `PaymentDetail.TrackingCode` | Hayır | Takip kodu, en fazla 250 karakter |
| `PaymentDetail.CurrencyId`, `Installment` | Evet | Para birimi ve taksit sayısı |
| `HalfPayment` | Hayır | `true` ise ödeme ön provizyon olarak alınır; bu durumda `Installment` 1 olmalıdır. Varsayılan `false` |
| `UserPhone` | Evet | Ödeyicinin telefonu, en fazla 15 karakter. Temp token alırken verdiğiniz `MasterpassSession.UserPhone` ile aynı olmalıdır; değilse `pay` `INTENT_USER_MISMATCH` ile `failed` döner |

**Cevap:**

```json
{
  "ErrorCode": 0,
  "Result": true,
  "Body": {
    "MasterpassIntentId": "0f0e8a52-6f6f-4c0e-9b56-5d1c2a7e9d11",
    "ExpiryDateTime": "2026-11-05T19:15:00"
  }
}
```

**Hata cevabı** (örneğin sipariş kodu daha önce kullanıldıysa):

```json
{
  "ErrorCode": 4,
  "Result": false,
  "Message": "Merchant Unique Code Already Exist",
  "Body": { "MasterpassIntentId": "00000000-0000-0000-0000-000000000000", "ExpiryDateTime": "0001-01-01T00:00:00" }
}
```

Hata cevabında da `Body` doludur. Sonuca `Body`'ye bakarak değil, yalnızca `Result`'a bakarak karar verin.

Örnek sunucu kodu (Node.js). Dönüş adreslerini ve ürün listesini de sunucunuz hazırlar ve sayfaya intent ID ile birlikte verir; sayfa bunları kendisi oluşturmaz:

```js
app.post('/orders/:id/intent', async (req, res) => {
  const order = await orders.get(req.params.id);
  const installment = allowedInstallment(order, req.body.installment); // taksiti sunucuda doğrulayın
  const r = await paywall.post('/api/paywall/masterpass/v2/intent', {
    SessionId: req.session.masterpassSessionId, // temp token alırken saklanan Body.Masterpass.SessionId
    HalfPayment: false,
    PaymentDetail: {
      Amount: order.total,
      MerchantUniqueCode: order.code,
      CurrencyId: 1,
      Installment: installment,
    },
    UserPhone: order.customerPhone,
  }, PRIVATE_KEYS);
  if (!r.Result) return res.status(400).json({ message: r.Message });
  await orders.update(order.id, { intentId: r.Body.MasterpassIntentId });
  res.json({
    intentId: r.Body.MasterpassIntentId,
    successUrl: `${SITE}/orders/${order.id}/return`,
    failUrl: `${SITE}/orders/${order.id}/return`,
    products: order.items.map((item) => ({
      productId: item.sku, productName: item.name, productAmount: item.total,
    })),
  });
});
```

- **Tutar:** Tarayıcıdan gelen tutarı kullanmayın. Taksit tarayıcıdan gelir, ama sunucuda doğrulanmalıdır.
- **Intent ID'yi siparişin yanına yazın:** Hangi denemenin hangi intent ile yapıldığını izlersiniz. Commit ise intent ID ile değil, SDK'nın verdiği değerlerle yapılır ([Adım 5](#adım-5-commit-edin-sunucu)).
- **Zamanlama:** Intent'i "Öde"ye basılınca açın, sayfa açılırken değil. Intent 15 dakika geçerlidir.
- **Her deneme yeni intent:** Bir intent ile yalnızca bir kez ödeme başlatılabilir. Ödeyici yeniden denerse (başarısız deneme, süresi dolan intent, değişen sepet ya da taksit) sunucunuz yeni intent açar. Adım 4'teki örnek bunu zaten yapar: "Öde"ye her basışta önce intent açılır.
- **Sipariş kodu:** Aynı `MerchantUniqueCode` ile yeni intent açtığınızda o kodun açık intent'i iptal edilir ve yenisi açılır. Aynı gün o kodla intent'siz (1.x) bir ödeme ya da başarılı veya bloke edilmiş bir 2.0 ödemesi varsa intent açılmaz (`ErrorCode: 4`, `Merchant Unique Code Already Exist`).

## Adım 4: Ödemeyi başlatın ve adımları yönetin

```js
async function onPayClick(source) {
  // Intent ID, dönüş adresleri ve ürünler sunucunuzdan gelir (Adım 3)
  const { intentId, successUrl, failUrl, products } = await post(`/orders/${orderId}/intent`, { installment });
  let step = await sdk.masterpass.pay({ intentId, source, successUrl, failUrl, products });

  while (step.status === 'otp_required') {
    const input = await askCode(step); // ödeyici kodu girer ya da "tekrar gönder" der
    step = input.resend ? await step.resend() : await step.submit(input.code);
  }

  if (!step.success) return showError(step.message, step.retryable);
  if (step.status === 'redirect_3d') {
    // Sayfa bankaya gidince kaybolur: commit değerlerini önce sunucunuza kaydedin
    await post(`/orders/${orderId}/commit-params`, step.commit);
    return step.redirect();
  }
  if (step.status === 'ready_to_commit') return showResult(await post(`/orders/${orderId}/confirm`, step.commit));
}
```

`pay` tutar, taksit ve sipariş kodu almaz; bunlar intent'ten gelir. Ödeme başlatılırken Paywall'a gidecek sipariş bilgilerini ise `pay` taşır:

| Parametre | Zorunlu | Anlamı |
|---|---|---|
| `intentId` | Evet | Sunucunuzun açtığı intent'in ID'si |
| `source` | Evet | Ödemenin yapılacağı kart (aşağıda) |
| `successUrl`, `failUrl` | Evet | 3D sonrası ödeyicinin döneceği adresler; `http` ya da `https` ile başlayan tam adres |
| `products` | Evet | En az bir ürün: `productId`, `productName`, `productAmount` (0'dan büyük); isteğe bağlı `productCategory`, `productDescription`. Tutarların toplamı intent tutarına eşit olmalıdır, yoksa Paywall ödemeyi başlatmaz |
| `customer` | Hayır | `fullName`, `phone`, `email`, `country`, `city`, `address`, `identityNumber`, `taxNumber`. Gönderilmeyen alanları Paywall `-` ile doldurur; telefon gönderilmezse Paywall rastgele bir numara üretir |

`customer.identityNumber` ya dolu (ödeyicinin kimlik numarası) ya da `null` gönderilmelidir. `-`, `0` gibi yer tutucu değerler göndermeyin: Masterpass kartı kaydetmeden yapılan ödemede kimlik numarasının en az 5 karakter olmasını ister ve yer tutucuyla gelen ödemeyi reddeder.

Bu bilgileri sayfada oluşturmayın; sunucunuzdan alın. Sayfadaki koda ödeyici müdahale edebilir: tutar intent'te sabit olduğu için değişmez, ama dönüş adresi ya da ürün ve müşteri bilgileri değişebilir. SDK bu değerleri doğrular (adres biçimi, ürünlerin dolu olması); geçersizse ağ çağrısı yapmadan `INVALID_PARAMETER` ile `failed` döner.

Hangi Masterpass servisinin çağrılacağını SDK `source` değerinden kendisi seçer:

| Durum | `source` |
|---|---|
| Kayıtlı kart | `{ type: 'saved', alias: 'Maaş kartım' }` |
| Yeni kart, kaydetmeden | `{ type: 'new', card }` |
| Yeni kart, kaydederek | `{ type: 'new', card, save: { alias: 'Kart adı' } }` |

Kayıtlı kartla ödemede SDK kartın BIN'ini ve maskeli numarasını `getAccount()`'un okuduğu listeden alır. Sayfa listeyi okumadıysa SDK bir kez kendisi okur. Hesapta o adla kart yoksa `pay` `CARD_NOT_FOUND` ile `failed` döner. Paywall'a BIN olarak kartın ilk 8 hanesi gider; kayıtlı kartta Masterpass 8 haneden azını verirse verdiği kadarı gider.

Kart kaydetme yöntemlerinin farkı [Yeni kartı kaydederek ödeme](#yeni-kartı-kaydederek-ödeme) bölümündedir.

`card` nesnesi `pay` ve `addCard` için aynıdır:

```js
const card = {
  number: '5555 5555 5555 4444', // boşluk ve tire olabilir
  expMonth: 12,                  // 1-12, sayı ya da metin
  expYear: 2028,                 // 2 ya da 4 hane
  cvv: '123',
  holderName: 'Ada Lovelace',
};
```

SDK kartı Masterpass'e göndermeden önce kontrol eder (Luhn, son kullanma tarihi, CVV, isim). Geçersizse ağ çağrısı yapmadan `failed` döner.

### Adımlar

Akış başlatan her fonksiyon bir **adım** döner. Sayfanız Masterpass kodlarını bilmek zorunda kalmaz; yalnızca `step.success` ve `step.status` alanlarına bakar.

Her adımda `success` alanı vardır. Yalnızca `failed` adımında `false`'tur; kod istenmesi ya da 3D yönlendirmesi hata değildir, bu adımlarda `true`'dur. Hata olup olmadığını `success`, sırada ne yapılacağını `status` söyler.

> **`success: true` paranın çekildiği anlamına gelmez.** Para yalnızca sunucunuzun commit çağrısıyla çekilir; siparişi yalnızca commit cevabı `Result: true` ise onaylayın.

| `status` | `success` | Anlamı | Alanlar | Metotlar | Sayfa ne yapar |
|---|---|---|---|---|---|
| `otp_required` | `true` | Ödeyiciden bir kod bekleniyor | `kind`, `canResend`, `remainingResends`, `lastError` | `submit(code)`, `resend()` | Kodu ister; `submit` ya da `resend` çağırır, dönen yeni adıma bakar |
| `redirect_3d` | `true` | Ödeyici bankanın 3D sayfasına gidecek | `url`, `commit` | `redirect()` | `commit`'i sunucusuna kaydeder, sonra `redirect()` çağırır. Akışı dönüş adresinde sunucunuz sürdürür |
| `ready_to_commit` | `true` | Doğrulama bitti, Paywall işlem bilgisini aldı. **Para çekilmedi** | `commit` | — | `commit`'i sunucusuna gönderip "onayla" der |
| `completed` | `true` | Para hareketi olmayan işlem bitti (kart ekleme, kart silme, hesap bağlama) | `result` | — | Ekranı günceller |
| `failed` | `false` | İşlem ilerleyemedi | `code`, `message`, `origin`, `retryable` | — | Mesaj gösterir; `retryable` ve `code`'a göre davranır |

- `ready_to_commit`, `completed` ve `failed` son durumlardır.
- `commit` alanı `{ sessionId, masterpassPaymentId, paymentId, uniqueCode, merchantUniqueCode }` taşır. Sunucunuz commit'i `sessionId` ve `masterpassPaymentId` ile yapar. `paymentId` Paywall'daki ödemenin numarası, `uniqueCode` Paywall'daki ödemenin benzersiz kodu, `merchantUniqueCode` intent'teki sipariş kodunuzdur; bu üçü commit isteğine eklenmez. Bunlar yalnızca tarayıcıda vardır: ödeme kimlikleri ödeme başlatılırken üretilir, oturum da o sırada yenilenebilir.
- `pay` için "başarılı" anlamına gelen bir durum yoktur. Ödemenin son durumu `ready_to_commit`'tir; para commit ile çekilir.
- **Bir adım tek bir sonraki adıma götürür.** `submit` ve `resend` yeni bir adım döner; eskisini bırakın. Aynı adımda yalnızca ilk çağrı çalışır; sonraki çağrılar (örneğin çift tıklama) aynı sonraki adımı döner.
- Akış başlatan fonksiyonlar hata fırlatmaz; her durumda bir adım döner.

### Kod adımı (`otp_required`)

`kind`, ödeyiciden ne isteneceğini söyler:

| `kind` | Ödeyiciden istenen | Tekrar gönderilebilir mi |
|---|---|---|
| `BANK` | Bankasının telefonuna gönderdiği kod | Evet |
| `MASTERPASS` | Masterpass'in telefonuna gönderdiği kod (telefon doğrulaması) | Evet |
| `RTA` | RTA doğrulama kodu | Hayır |
| `CVV` | Kartın güvenlik kodu | Hayır |

- "Kodu tekrar gönder" seçeneğini `step.canResend` doğruysa gösterin. Bir doğrulamada en çok üç kez yeniden gönderilebilir; kalan hak `step.remainingResends` alanındadır.
- Bir doğrulamadan sonra bir başkası gelebilir (örneğin önce Masterpass kodu, sonra banka kodu; ya da koddan sonra 3D). `submit` her seferinde yeni bir adım döndüğü için yukarıdaki döngü bunu kendiliğinden karşılar.

Dönen adımda `lastError` doluysa, adım reddedilen bir `submit` ya da `resend` sonucunda gelmiştir. Boşsa (`null`) yeni bir doğrulama ya da yeni gönderilmiş bir koddur:

| `lastError` | Anlamı | Sayfa ne yapar |
|---|---|---|
| `INVALID_CODE` | Kod yanlış girildi | Kodu yeniden ister |
| `CODE_LOCKED` | Kod üç kez yanlış girildi ve kapandı; doğru kod da artık kabul edilmez | `resend()` ile yeni kod ister |
| `TOO_SOON` | Yeniden gönderme çok erken istendi | Mesaj gösterir; ödeyici elindeki kodu girebilir |
| `LIMIT_REACHED` | Yeniden gönderme hakkı doldu | Mesaj gösterir; ödeyici elindeki kodu girebilir |

Kod kapandıysa ve yeniden gönderme hakkı da bittiyse adım `failed` (`CODE_LOCKED`) olur; ödemeyi baştan başlatın.

### Başarısız adım (`failed`)

| Alan | Anlamı |
|---|---|
| `code` | Sayfanın dallanacağı sabit kod. Tam liste: [Hatalar](#hatalar) |
| `message` | Ödeyiciye gösterilebilecek açıklama |
| `origin` | Hatayı kimin ürettiği: `SDK`, `PAYWALL` ya da `MASTERPASS` |
| `retryable` | Ödemenin (yeni bir intent ile) yeniden denenip denenemeyeceği |
| `cause` | Hata ayıklama içindir. `UNEXPECTED_ERROR`'da altındaki asıl hatayı; Masterpass hatalarında Masterpass'in (`{ code, message, httpStatus }`), Paywall hatalarında Paywall'ın (`{ code, message }`) asıl cevabını taşır. `JSON.stringify` çıktısında görünmez; ödeyiciye göstermeyin. `PaywallSdkError` da aynı alanı taşır |

Bir intent ile yalnızca bir kez ödeme başlatılabilir. Bu yüzden her yeniden deneme, sunucunuzdan **yeni bir intent** alıp `pay`'i yeniden çağırmaktır. `retryable` bunun anlamlı olup olmadığını söyler; başarıyı garanti etmez.

- `true`: Ödeyiciye "tekrar dene" sunun. Tekrar denerken önce yeni intent açın; ödeyici başka bir kart da seçebilir.
- `false`: Yeniden denemek işe yaramaz. Ne yapacağınızı `code` söyler:

| `code` | Anlamı | Sayfa ne yapar |
|---|---|---|
| `INTENT_PAID` | Sipariş zaten ödenmiş ya da aynı gün o sipariş koduyla ödeme yapılmış | Ödemeyi yeniden başlatmaz; siparişin durumunu sunucusundan okur |
| `PAYMENT_IN_PROGRESS` | Bu sipariş için devam eden bir ödeme var | Siparişin durumunu sunucusundan okur |
| `INTENT_USER_MISMATCH` | Intent başka bir ödeyicinin telefonuyla açılmış | Intent'i temp token'daki telefonla açtığınızı kontrol eder |
| `INTENT_TYPE_MISMATCH` | Ödeme intent'i talimatta ya da talimat intent'i ödemede kullanılmış | Intent'i doğru servisle açar |
| `FRAUD_REJECTED` | Ödeme fraud kontrolünden geçmedi | Aynı ödemeyi tekrarlatmaz; mesaj gösterir |
| `RECURRING_ALREADY_EXISTS` | Aynı takip kodu ve kartla talimat var | Eski talimatı siler ([Talimatı silme](#talimatı-silme)) |
| `RECURRING_NOT_FOUND` | Talimat kaydı bulunamadı ya da artık güncellenemiyor | Yeni talimat intent'i ile baştan başlar |
| `INTEGRATION_ERROR` | Üye işyeri ya da Paywall tanımında sorun var | Genel bir mesaj gösterir, Paywall'a bildirir |
| `SESSION_EXPIRED` | Temp token'ın ya da Masterpass oturumunun süresi doldu | Yeni temp token alır, `PaywallSDK.create` ile SDK'yı yeniden başlatır |

```js
if (step.status === 'failed') {
  if (step.code === 'SESSION_EXPIRED') {
    // yeni temp token ile PaywallSDK.create
  } else if (step.retryable) {
    showError(step.message, true); // "tekrar dene": sunucudan yeni intent alıp pay'i yeniden çağırın
  } else {
    showError(step.message, false); // siparişin durumunu sunucudan okuyun
  }
}
```

`pay` sırasında zaman aşımı ya da bağlantı hatası olursa (`TIMEOUT`, `NETWORK_ERROR`) para çekilmemiştir; para yalnızca commit ile çekilir. Yeni intent ile yeniden denemek güvenlidir.

## Adım 5: Commit edin (sunucu)

Sayfa `ready_to_commit` aldığında adımın `commit` alanını (`sessionId`, `masterpassPaymentId`, `paymentId`, `uniqueCode`, `merchantUniqueCode`) sunucunuza gönderir. Sunucunuz `sessionId` ve `masterpassPaymentId` ile commit eder. `paymentId` (Paywall'daki ödemenin numarası), `uniqueCode` (Paywall'daki ödemenin benzersiz kodu) ve `merchantUniqueCode` (intent'teki sipariş kodunuz) commit isteğinde yoktur; ödemeyi Paywall tarafında bulabilmek için siparişinizle birlikte saklayın. Tutar ve taksit intent'ten gelir; commit isteğinde yoktur.

**İstek:** `POST /api/paywall/masterpass/payment/commit` — Private anahtar

```json
{
  "SessionId": "e90d151a-3174-453d-8c77-90429fbf5621",
  "MasterpassPaymentId": "5063bc94-9532-420f-bacd-d24ac8a1cd37"
}
```

**Cevap:** 1.x commit cevabıyla aynıdır. `Result: true` ise para çekilmiş (ön provizyonda bloke edilmiş), `Result: false` ise çekilmemiştir.

**Ödemenin bu siparişe ait olduğunu doğrulayın.** Commit değerleri tarayıcıdan gelir. Ödeyici, ucuz bir siparişte aldığı değerleri pahalı bir siparişin onay isteğine koyabilir; commit başarılı olur, ama çekilen para ucuz siparişindir. Bu yüzden siparişi commit cevabına bakarak hemen onaylamayın: `private/query/v2` ile siparişinizin `MerchantUniqueCode`'unu sorgulayın ve ödemenin bu kodla, beklediğiniz tutarla alındığını kontrol edin.

```js
// redirect_3d adımında sayfa, bankaya gitmeden önce commit değerlerini buraya kaydeder
app.post('/orders/:id/commit-params', async (req, res) => {
  const { sessionId, masterpassPaymentId, paymentId, uniqueCode, merchantUniqueCode } = req.body;
  await orders.update(req.params.id, { sessionId, masterpassPaymentId, paymentId, uniqueCode, merchantUniqueCode });
  res.json({ ok: true });
});

// ready_to_commit adımında sayfa buraya gelir
app.post('/orders/:id/confirm', async (req, res) => {
  const { sessionId, masterpassPaymentId, paymentId, uniqueCode, merchantUniqueCode } = req.body;
  await orders.update(req.params.id, { sessionId, masterpassPaymentId, paymentId, uniqueCode, merchantUniqueCode });
  res.json(await confirm(await orders.get(req.params.id)));
});

// Hem onay uç noktası hem 3D dönüş adresi bu fonksiyonu çağırır
async function confirm(order) {
  const r = await paywall.post('/api/paywall/masterpass/payment/commit',
    { SessionId: order.sessionId, MasterpassPaymentId: order.masterpassPaymentId }, PRIVATE_KEYS);
  if (!r.Result) return orders.markFailed(order.id, r.Message); // para çekilmedi

  // Değerler tarayıcıdan geldi: ödemenin bu siparişe ait olduğunu doğrulayın
  const payment = await queryPayment(order.code);              // private/query/v2, MerchantUniqueCode ile
  if (!payment || payment.amount !== order.total) return orders.markForReview(order.id);
  return orders.markPaid(order.id);
}
```

| Durum | `Result` | Para | Ne yaparsınız |
|---|---|---|---|
| Satış başarılı | `true` | Çekildi | Ödemeyi siparişe karşı doğrular, siparişi onaylarsınız |
| Ön provizyon başarılı | `true` | Bloke edildi | Doğrular, onaylarsınız; sonra provizyonu kapatır ya da iptal edersiniz |
| Doğrulanmış deneme yok ya da Masterpass reddetti (banka reddi, başarısız 3D) | `false` | Hareket yok | Onaylamazsınız. Ödeyici yeni intent ile yeniden deneyebilir |
| Cevap gelmedi (zaman aşımı) | — | Bilinmiyor | Tekrar commit etmeden önce `private/query/v2` ile durumu sorgularsınız |

- **Tek doğru kaynak:** Siparişi yalnızca commit `Result: true` döndükten ve ödeme siparişe karşı doğrulandıktan sonra onaylayın. Tarayıcıdan gelen "başarılı" bilgisine göre onaylamayın.
- **Gecikme:** Sayfa "onayla" der demez commit edin; bekletmeyin.
- **Aynı ödeme iki kez commit edilemez.** Zaman aşımında ya da şüphede önce durumu sorgulayın.

## 3D'li ödeme

Sayfa `redirect_3d` adımında önce `step.commit`'i sunucusuna kaydeder, sonra `step.redirect()` çağırır ve ödeyici bankasının sayfasına gider. Sayfa yeniden yüklendiği için SDK'nın durumu kaybolur; akışı sunucunuz, kaydettiği commit değerleriyle sürdürür. Paywall 3D sonucunu alınca para çekmez; ödeyiciyi `pay`'e verdiğiniz `successUrl` ya da `failUrl` adresine yönlendirir.

```js
// 3D dönüş adresi
app.all('/orders/:id/return', async (req, res) => {
  const order = await orders.get(req.params.id); // ya da dönüşteki MerchantUniqueCode ile bulun
  const result = await confirm(order);           // Adım 5'teki aynı fonksiyon; kaydedilen commit değerleriyle
  res.render('order-result', { result });
});
```

- 3D'li ve 3D'siz ödeme sunucuda aynı `confirm` ile sonuçlanır.
- Başarılı ve başarısız dönüş adresi aynı olabilir. Hangisine dönülürse dönülsün commit çağrılır; sonucu commit söyler. Dönüş adresindeki parametrelere bakarak siparişi onaylamayın.
- 3D başarısızsa commit `Result: false` döner.
- Ödeyici dönmezse commit çağrılmaz, para çekilmez.
- Kaydetmeden yeni kartla ödemede Masterpass 3D ister. Yeni kart kabul ediyorsanız intent'te her zaman dönüş adresi gönderin ve 3D dönüşünü karşılayın.

## Hesap ve kart işlemleri

Bu işlemler de `pay` gibi bir adım döner ve `completed` ile biter. Aynı döngüyle yönetilir:

```js
async function runAccountStep(first) {
  let step = await first;
  while (step.status === 'otp_required') {
    const input = await askCode(step);
    step = input.resend ? await step.resend() : await step.submit(input.code);
  }
  return step;
}
```

### Hesabı bağlama (`link`)

`NOT_LINKED` durumdaki ödeyicinin Masterpass hesabını üye işyerinize bağlar. Masterpass telefona kod gönderir (`kind: 'MASTERPASS'`).

Masterpass hesabın zaten bağlı olduğunu söylerse SDK hesabı bir kez okur:

- Hesap bu ödeyiciye bağlıysa `link` `completed` döner.
- Telefonun Masterpass hesabı sitenizde başka bir üyeliğe bağlıysa `link` `ACCOUNT_LINKED_TO_OTHER_USER` ile `failed` döner. Bu durum, aynı telefonla iki üyelik açmış bir ödeyicinin ikinci üyeliğinde görülür.
- Ödeyicinin kullanıcı kimliği başka bir Masterpass hesabına bağlıysa `link` `ACCOUNT_IN_USE` ile `failed` döner.

```js
const step = await runAccountStep(sdk.masterpass.link());
if (step.status === 'completed') {
  const account = await sdk.masterpass.getAccount(); // artık LINKED; kartlar geldi
}
```

### Kart ekleme (`addCard`)

```js
const step = await runAccountStep(sdk.masterpass.addCard({ card, alias: 'Maaş kartım' }));
if (step.status === 'completed') {
  console.log(step.result); // { alias: 'Maaş kartım', maskedNumber: '555555******4444' }
}
```

Masterpass kart eklemede banka kodu ister (`kind: 'BANK'`).

Hesapta aynı adla bir kart varsa `addCard` Masterpass'e gitmeden `CARD_ALIAS_IN_USE` ile `failed` döner. Büyük/küçük harf farkı aynı ad sayılır. Masterpass böyle bir kartı hata vermeden başka bir adla kaydettiği için bu kontrol SDK'dadır; aksi halde o adla yapılan ödeme diğer karttan çekilirdi. SDK kontrol için `getAccount()`'un okuduğu listeyi kullanır; liste okunmamışsa ya da son kart işleminden sonra okunmadıysa bir kez kendisi okur.

### Kart silme (`removeCard`)

```js
const step = await sdk.masterpass.removeCard({ alias: 'Maaş kartım' });
if (step.status === 'completed') {
  // kart listesini yenileyin
}
```

Kart silme doğrulama istemez.

## Yeni kartı kaydederek ödeme

Yeni kartla ödeyen ödeyici kartını Masterpass'e kaydedebilir. Bunu `pay` çağrısındaki `source.save` ile istersiniz; ayrı bir fonksiyon yoktur. SDK ödemeyi Masterpass'in "kaydet ve öde" (registerAndPurchase) akışıyla başlatır; kart yalnızca ödeme başarıyla tamamlanınca kaydedilir.

- **Doğrulama:** Ödeyici bankasının kodunu sayfada girer (`otp_required`). Force3D açık oturumda 3D istenir.
- **Ödeme başarısız olursa** kart kaydedilmez.
- **Kart hesapta zaten kayıtlıysa** ödeme alınır, kart yeniden eklenmez.
- **Hesap azami kart sayısındaysa** `pay` ilk adımda `failed` (`MAX_NUMBER_OF_CARDS_REACHED`) döner; para çekilmez.
- **Hesapta aynı adla bir kart varsa** `pay` ödemeyi başlatmadan `CARD_ALIAS_IN_USE` ile `failed` döner (`addCard`'daki kontrolün aynısı). Kart listesi okunamazsa ödeme kontrolsüz devam eder.
- SDK'nın son adımı yine `ready_to_commit`'tir; kayıt için ayrı bir çağrı yoktur.

```js
const step = await sdk.masterpass.pay({
  intentId, successUrl, failUrl, products,   // Adım 4'teki gibi sunucunuzdan
  source: { type: 'new', card, save: { alias: 'Yeni kartım' } },
});
```

## Ön provizyonlu ödeme

Tutar önce bloke edilir; sonradan kesinleşen tutarı çekersiniz ya da blokeyi kaldırırsınız. Tarayıcı kodu ve commit çağrısı aynıdır. İki fark vardır:

1. Intent'i `HalfPayment: true` ile açarsınız.
2. Commit `Result: true` döndükten sonra tutar blokededir, çekilmemiştir. Sonradan kapatır ya da iptal edersiniz:

```jsonc
// Kapat: POST /api/paywall/payment/provision/v2
{ "Date": "2026-11-06", "MerchantUniqueCode": "siparis-123", "ProvisionAmount": 800.0 }

// İptal: POST /api/paywall/payment/provision/cancel/v2
{ "Date": "2026-11-06", "MerchantUniqueCode": "siparis-123" }
```

- **Tutar:** `ProvisionAmount` bloke tutardan düşük ya da ona eşit olabilir; boş gönderilirse bloke tutarın tamamı çekilir. Bloke tutardan fazlası çekilemez.
- **Tek kapatma:** Provizyon bir kez kapatılır. Düşük tutarla kapatılırsa kalan tutar sonradan çekilemez.
- **Taksit yok:** Ön provizyonlu ödeme tek çekim alınır; `Installment > 1` ile intent açılamaz.
- **Unutmayın:** Açık provizyon ödeyicinin kartında blokedir. İş bitince kapatın, vazgeçilirse iptal edin.

## Talimatlı ödeme

Ödeyici kayıtlı kartı için bir kez talimat verir ve bankasının koduyla onaylar. Sonraki çekimleri sunucunuz, ödeyici sayfada olmadan yapar.

| # | Nerede | Ne olur |
|---|---|---|
| 1 | Sunucu | Paywall'da talimat intent'i açarsınız: üst sınır, para birimi, bitiş tarihi ve takip kodu buradan gelir |
| 2 | Tarayıcı | `sdk.masterpass.recurring.register({ intentId, alias })` talimatı Masterpass'e verir; ödeyici banka kodunu girer |
| 3 | Tarayıcı | Adım `completed` döner; `result.masterpassRecurringId` talimatın Paywall'daki kaydıdır. Sayfa bunu sunucunuza gönderir |
| 4 | Sunucu | Her çekimi `masterpassRecurringId` ile `recurring/payment` servisinden yaparsınız |

**Talimat intent'i:** `POST /api/paywall/masterpass/v2/recurring/intent` — Private anahtar

| Alan | Anlamı |
|---|---|
| `SessionId` | Zorunlu. Temp token cevabındaki `Body.Masterpass.SessionId` ([Adım 1](#adım-1-temp-token-alın-sunucu)) |
| `UserPhone` | Ödeyicinin Masterpass telefonu; oturumdaki telefonla aynı olmalıdır |
| `HalfPayment` | `true` ise çekimler ön provizyon olarak alınır |
| `PaymentDetail.MaxAmount` | Bir çekimin üst sınırı |
| `PaymentDetail.MerchantUniqueCode` | Talimatın kodu |
| `PaymentDetail.TrackingCode` | Zorunlu, en fazla 32 karakter, her talimatta farklı. Masterpass'e talimatın ürün kodu olarak gider; büyük/küçük harfe duyarlıdır |
| `PaymentDetail.CurrencyId` | Para birimi |
| `PaymentDetail.MasterpassExpireDateTime` | Talimatın bitişi; bugünden sonra olmalıdır |

Cevapta `MasterpassIntentId` döner. Intent 15 dakika geçerlidir ve tek bir `register` çağrısında kullanılır.

```ts
const step = await runAccountStep(sdk.masterpass.recurring.register({ intentId, alias: 'Maaş kartım' }));
if (step.status === 'completed') {
  await post('/subscriptions/recurring', { masterpassRecurringId: step.result.masterpassRecurringId });
}
```

- **Yalnız kayıtlı kart:** Talimat Masterpass'e kayıtlı bir kartla verilir. Hesapta o adla kart yoksa `register` Paywall'a gitmeden `CARD_NOT_FOUND` ile `failed` döner.
- **Doğrulama:** Masterpass banka kodu ister (`kind: 'BANK'`).
- **`completed`:** Paywall talimatı kaydettikten sonra döner. Bildirim Paywall'a ulaşmazsa adım `MARK_FAILED` ile `failed` olur.
- **Başarısız deneme:** Her yeni deneme yeni bir talimat intent'i ister.
- **Aynı talimat:** Aynı takip kodu, telefon ve kartla başarılı bir talimat varsa (süresi dolmuş olsa da) `register` `RECURRING_ALREADY_EXISTS` ile `failed` döner. Yeni talimattan önce eskisini silin.

### Talimatı silme

Talimat iki yerde silinir. Masterpass talimat silmeyi yalnız kendi SDK'sında sunduğu için, Paywall'ın silme servisi Masterpass'teki talimata dokunmaz:

1. **Tarayıcı:** `sdk.masterpass.recurring.remove({ alias, trackingCode })` talimatı Masterpass'ten siler. Talimat Masterpass'te zaten yoksa da `completed` döner.
2. **Sunucu:** `DELETE /api/paywall/masterpass/v2/recurring/delete` (`MasterpassRecurringId`) Paywall'daki kaydı iptal eder.

```ts
const step = await runAccountStep(sdk.masterpass.recurring.remove({ alias: 'Maaş kartım', trackingCode: '4200001' }));
if (step.status === 'completed') {
  await post('/subscriptions/recurring/delete');
}
```

Masterpass'ten silinmeyen bir talimat aynı takip kodu ve kartla yeniden verilemez: Paywall kaydı silinmiş olsa bile `register` `RECURRING_ALREADY_EXISTS` ile `failed` döner. `trackingCode`'u intent'teki yazılışıyla, büyük/küçük harfi değiştirmeden verin.

Çekim, listeleme, iptal, iade ve provizyon işlemleri sunucu servisleridir; SDK'da karşılıkları yoktur.

## API referansı

### `PaywallSDK.create(options)`

| Parametre | Tip | Açıklama |
|---|---|---|
| `environment` | `'prod' \| 'test' \| 'dev'` | [Ortamlar](#ortamlar) |
| `token` | `string` | Sunucunuzun aldığı temp token |
| `language` | `'tr' \| 'en'` | SDK mesajlarının ve Masterpass açıklamalarının dili. Varsayılan `'tr'` |

`Promise<sdk>` döner. Hata durumunda `PaywallSdkError` fırlatır.

### `sdk.masterpass`

| Fonksiyon | Parametre | Döndürdüğü | Ara durumlar | Başarılı son durum |
|---|---|---|---|---|
| `getAccount()` | — | `{ state, cards }` | — | — |
| `link()` | — | Adım | `otp_required` | `completed` |
| `addCard({ card, alias })` | Yeni kart, karta verilecek ad | Adım | `otp_required` | `completed`; `result` eklenen kartı taşır |
| `removeCard({ alias })` | Silinecek kart | Adım | — | `completed` |
| `pay({ intentId, source, successUrl, failUrl, products, customer? })` | Intent ID, ödeme kaynağı, sipariş bilgileri ([Adım 4](#adım-4-ödemeyi-başlatın-ve-adımları-yönetin)) | Adım | `otp_required`, `redirect_3d` | `ready_to_commit` |
| `recurring.register({ intentId, alias })` | Talimat intent'inin ID'si, kayıtlı kart ([Talimatlı ödeme](#talimatlı-ödeme)) | Adım | `otp_required` | `completed`; `result` `{ masterpassRecurringId }` taşır |
| `recurring.remove({ alias, trackingCode })` | Talimatın kartı ve takip kodu | Adım | `otp_required` | `completed` |

- Her adım fonksiyonu `failed` dönebilir ve hiçbir zaman hata fırlatmaz.
- `create` ve `getAccount` veri döner. Hata durumunda `code`, `message`, `origin` ve `retryable` alanlarını taşıyan bir `PaywallSdkError` fırlatırlar.
- Hiçbir fonksiyon tutar, taksit, sipariş kodu, telefon numarası, kullanıcı kimliği ya da oturum numarası almaz. Dönüş adreslerini ve ürünleri yalnızca `pay` alır.
- SDK'da commit fonksiyonu yoktur; commit sunucunuzdan yapılır.

```js
const { PaywallSdkError } = window.PaywallSDK;

try {
  const account = await sdk.masterpass.getAccount();
} catch (error) {
  if (error instanceof PaywallSdkError && error.code === 'SESSION_EXPIRED') {
    // yeni temp token ile PaywallSDK.create
  }
}
```

### TypeScript

UMD dosyası tip tanımı içermez. TypeScript kullanıyorsanız npm paketini (`@paywallone/js-sdk`) kurun; bütün tipler pakete dahildir ve `step.status` ile daralttığınızda adımın alanlarını doğru tanır.

## Hatalar

`code` değeri sabit bir listeden gelir; sayfanız Masterpass'in ya da Paywall'ın iç kodlarını bilmek zorunda kalmaz. `origin` hatayı kimin ürettiğini söyler.

### SDK kodları

SDK'nın kendi ürettiği kodlar:

| `code` | Ne zaman |
|---|---|
| `INVALID_OPTIONS` | `create` parametreleri geçersiz |
| `INVALID_PARAMETER` | Fonksiyon parametresi eksik ya da geçersiz (örneğin boş `intentId`, geçersiz dönüş adresi, boş ürün listesi) |
| `INVALID_CARD_NUMBER`, `INVALID_EXPIRY_DATE`, `INVALID_CVV`, `INVALID_CARD_HOLDER_NAME` | Kart bilgisi geçersiz; Masterpass'e gidilmez |
| `INVALID_CARD_ALIAS` | Kart adı boş ya da kart numarası içeriyor |
| `CARD_NOT_FOUND` | Kayıtlı kartla ödemede ya da talimatta hesapta o adla kart yok |
| `NETWORK_ERROR`, `TIMEOUT` | Paywall ya da Masterpass'e ulaşılamadı ya da cevap gelmedi |
| `INVALID_RESPONSE` | Sunucudan beklenmeyen cevap geldi |
| `SESSION_EXPIRED` | Temp token ya da Masterpass oturumu süresi doldu (`retryable: false`) |
| `MASTERPASS_SESSION_MISSING` | Temp token Masterpass oturumu taşımıyor |
| `BROWSER_REQUIRED` | Masterpass işlemi tarayıcı dışında çağrıldı |
| `MARK_FAILED` | Doğrulama bitti ama bildirim Paywall'a ulaştırılamadı. Yeni intent ile tekrar deneyin |
| `INVALID_3D_URL` | Masterpass'in döndüğü 3D adresi güvenli (https) değil |
| `UNSUPPORTED_VERIFICATION` | Hesap işleminde (kart ekleme, hesap bağlama) ya da talimatta Masterpass 3D istedi |
| `CODE_LOCKED` | Kod kapandı ve yeniden gönderme hakkı kalmadı |

### Paywall kodları (`origin: 'PAYWALL'`)

| `code` | Anlamı | Sayfa ne yapar |
|---|---|---|
| `INTENT_NOT_FOUND` (100) | Intent bulunamadı, kullanılmış ya da 15 dakikası dolmuş | Yeni intent ile yeniden dener |
| `INTENT_ALREADY_USED` (102, 104) | Bu intent ile ödeme ya da talimat zaten başlatılmış (örneğin başka bir sekmede) | Yeni intent ile yeniden dener |
| `INTENT_USER_MISMATCH` (107) | Intent başka bir telefonla açılmış | Intent'i temp token'daki telefonla açar |
| `INTENT_TYPE_MISMATCH` (108) | Ödeme intent'i talimatta ya da talimat intent'i ödemede kullanıldı | Doğru servisle intent açar |
| `INTENT_PAID` (init'te 4) | Aynı gün o sipariş koduyla ödeme yapılmış | Siparişin durumunu sunucusundan okur |
| `PAYMENT_IN_PROGRESS` (98, 99) | Bu sipariş için devam eden bir ödeme var | Siparişin durumunu sunucusundan okur |
| `FRAUD_REJECTED` (89) | Ödeme fraud kontrolünden geçmedi; Masterpass'e gidilmedi | Mesaj gösterir; aynı ödemeyi tekrarlatmaz |
| `FRAUD_TIMEOUT` (96) | Fraud kontrolü zaman aşımına uğradı ve ödemeyi engelledi | Yeni intent ile yeniden dener |
| `RECURRING_ALREADY_EXISTS` (117) | Aynı takip kodu, telefon ve kartla başarılı bir talimat var | Eski talimatı siler ([Talimatı silme](#talimatı-silme)) |
| `RECURRING_NOT_FOUND` (109) | Talimat kaydı bulunamadı ya da artık güncellenemiyor (oluşturulalı bir saatten fazla oldu) | Yeni talimat intent'i ile baştan başlar |
| `INTEGRATION_ERROR` (66) | Masterpass ödeme geçidi tanımlı değil | Geçit tanımını tamamlar |
| `SESSION_EXPIRED` | Temp token'ın süresi doldu | Yeni temp token ile SDK'yı yeniden başlatır |
| `PAYWALL_ERROR` | Paywall'ın diğer bütün hataları | Mesajı gösterir; `retryable` ise yeniden dener |

`message` her zaman SDK'nın Türkçe ya da İngilizce mesajıdır; Paywall'ın kendi mesajı ödeyiciye gösterilmez. Paywall'ın asıl kodu ve mesajı `cause` alanında, hata ayıklama için durur.

### Masterpass kodları (`origin: 'MASTERPASS'`)

Masterpass'in hata kodları aşağıdaki kodlara indirgenir. Her kodun Türkçe ve İngilizce mesajı SDK'dadır. Masterpass'in asıl kodu ve açıklaması `cause` alanında, hata ayıklama için durur.

| `code` | Anlamı | Sayfa ne yapar |
|---|---|---|
| `SESSION_EXPIRED` | Masterpass oturumunun süresi doldu ya da oturum token'ının istek hakkı bitti | Yeni temp token ile SDK'yı yeniden başlatır |
| `AUTHENTICATION_FAILED` | Ödeme denemesinin Masterpass token'ı kullanıldı (token başına en çok üç istek) | Yeni intent ile `pay`'i tekrarlar; yeni deneme yeni token alır |
| `PAYMENT_MISMATCH` | İstekteki tutar, taksit, işlem türü, sipariş numarası ya da para birimi intent'tekiyle tutmuyor | Ödemeyi baştan başlatır |
| `INTEGRATION_ERROR` | Üye işyeri ya da Paywall tanımında sorun var; ödeyicinin çözebileceği bir şey değil | Genel bir mesaj gösterir, Paywall'a bildirir |
| `ACCOUNT_NOT_FOUND` | Masterpass hesabı yok | Hesap açma akışını sunar |
| `ACCOUNT_NOT_LINKED` | Hesap üye işyerine bağlı değil | `link()` çağırır |
| `ACCOUNT_UNAVAILABLE` | Hesap bloke, silinmiş ya da güvenlik nedeniyle kapalı | Masterpass dışı bir ödeme yöntemi önerir |
| `ACCOUNT_IN_USE` | Kullanıcı kimliği başka bir hesaba bağlı | Mesaj gösterir |
| `ACCOUNT_LINKED_TO_OTHER_USER` | Telefonun Masterpass hesabı sitenizde başka bir üyeliğe bağlı | Mesaj gösterir; ödeyici Masterpass'i diğer üyeliğinde kullanır ya da kaydetmeden öder |
| `PHONE_NUMBER_CHANGED` | Hesaptaki telefon numarası güncel değil | Mesaj gösterir |
| `CARD_NOT_FOUND` | Kart bulunamadı | Kart listesini `getAccount()` ile yeniler |
| `CARD_ALREADY_EXISTS` | Kart hesapta zaten kayıtlı | Mesaj gösterir |
| `CARD_ALIAS_IN_USE` | Kart adı başka bir kartta kullanılıyor (`addCard` ve kaydederek ödemede SDK kendisi de kontrol eder) | Başka bir kart adı ister |
| `INVALID_CARD_ALIAS` | Kart adı kart numarası içeriyor | Başka bir kart adı ister |
| `MAX_NUMBER_OF_CARDS_REACHED` | Hesap en fazla kart sayısında | Bir kartı sildirir ya da kaydetmeden ödemeyi önerir |
| `INVALID_CARD_NUMBER`, `INVALID_CVV` | Kart numarası ya da CVV geçersiz | Kart bilgisini yeniden girdirir |
| `CARD_NOT_SUPPORTED` | Kart, kart türü ya da banka bu işlemi (talimat dahil) desteklemiyor | Başka bir kart ister |
| `RECURRING_ALREADY_EXISTS` | Masterpass'te aynı takip kodu ve kartla talimat duruyor | Talimatı `recurring.remove` ile Masterpass'ten siler |
| `RECURRING_NOT_FOUND` | Talimat Masterpass'te yok | Mesaj gösterir |
| `VERIFICATION_FAILED` | Doğrulama (kod, 3D, RTA) başarısız | Ödemeyi yeniden dener |
| `CODE_LOCKED` | Kod kapandı ve yeniden gönderme hakkı kalmadı | Ödemeyi baştan başlatır |
| `TOO_MANY_CODE_REQUESTS` | Kısa sürede çok fazla kod istendi | Ödeyiciye biraz beklemesini söyler |
| `BANK_UNAVAILABLE` | Bankaya ya da sanal POS'a ulaşılamadı | Yeniden dener |
| `MASTERPASS_ERROR` | Listede olmayan bir ret; banka retleri (örneğin yetersiz bakiye) dahil. `message` Masterpass'in açıklamasıdır | Mesajı gösterir |

`retryable` yalnızca `INTENT_PAID`, `PAYMENT_IN_PROGRESS`, `INTENT_USER_MISMATCH`, `INTENT_TYPE_MISMATCH`, `FRAUD_REJECTED`, `RECURRING_ALREADY_EXISTS`, `RECURRING_NOT_FOUND`, `INTEGRATION_ERROR` ve `SESSION_EXPIRED` kodlarında `false`'tur. Yeniden deneme her zaman yeni bir intent ile yapılır.

## Hata ve kenar durumları

| Durum | Ne olur | Ne yaparsınız |
|---|---|---|
| Ödeyici doğrulamayı yarıda bırakıp sayfayı kapattı | Commit çağrılmaz, para çekilmez | Bir şey yapmazsınız. Ödeyici dönerse yeni intent açılır |
| Kod yanlış girildi | Adım `lastError: 'INVALID_CODE'` ile yeniden `otp_required` döner | Kodu yeniden istersiniz |
| Kod üç kez yanlış girildi | Adım `lastError: 'CODE_LOCKED'` ile döner; yeniden gönderme hakkı da bittiyse `failed` | `step.resend()` ile yeni kod istersiniz; `failed` ise ödemeyi baştan başlatırsınız |
| Kod gelmedi ya da süresi doldu | Ödeyici yeni kod ister | `step.resend()` çağırır, dönen yeni adımı kullanırsınız |
| Yeniden gönderme reddedildi | Adım `lastError: 'TOO_SOON'` ya da `'LIMIT_REACHED'` ile `otp_required` kalır | Mesaj gösterirsiniz; ödeyici elindeki kodu girer ya da baştan başlar |
| Kısa sürede art arda kod istendi (ödeyici kod ekranını bırakıp yeniden başladı) | `pay` ya da `addCard` `failed` döner (`TOO_MANY_CODE_REQUESTS`, `retryable: true`) | Ödeyiciye biraz beklemesini söylersiniz; sonra `addCard`'ı tekrarlar, `pay`'i yeni intent ile çağırırsınız |
| Hesap azami kart sayısındayken kartı kaydederek ödeme | `pay` `failed` döner (`MAX_NUMBER_OF_CARDS_REACHED`); para çekilmez | Kartı kaydetmeden ödemeyi önerir ya da bir kartı sildirirsiniz |
| `pay` `failed` döndü, `retryable: true` | Deneme kapandı | Sunucudan yeni intent alıp `pay`'i yeniden çağırırsınız |
| Intent süresi doldu | `pay` `failed` döner: `INTENT_NOT_FOUND` | Yeni intent alıp yeniden denersiniz |
| Aynı intent ile ikinci kez ödeme başlatıldı (başka sekme, çift tıklama) | `pay` `failed` döner: `INTENT_ALREADY_USED` | Yeni intent alıp yeniden denersiniz |
| Sepet ya da taksit değişti | Eski intent'teki değerler geçersiz | Yeni intent açarsınız |
| Commit zaman aşımına uğradı | Para çekilmiş olabilir | Tekrar commit etmeden önce `private/query/v2` ile durumu sorgularsınız |
| Commit `Result: false` döndü | Para çekilmedi | Siparişi onaylamazsınız; ödeyici yeniden deneyebilir |
| Ödeyici art arda iki kez bastı, iki onay isteği geldi | Aynı ödeme ikinci kez commit edilemez; ikinci istek hata döner | Siparişin durumunu sorgulayıp ona göre davranırsınız |
| Ödeyici 3D'den dönmedi | Commit çağrılmaz, para çekilmez | Sipariş ödenmemiş kalır |
| Ödeyici tarayıcıda tutarı değiştirdi | Masterpass isteği reddeder, `pay` `failed` döner | Mesaj gösterirsiniz; para çekilmez |
| Sayfada 15 dakikadan uzun kalındı | Ödeme çalışır. Kart ekleme gibi hesap işlemleri `SESSION_EXPIRED` ile `failed` dönebilir | Yeni temp token alıp SDK'yı yeniden başlatırsınız |
| Masterpass ödeme geçidi tanımlı değil | Temp token isteği `Masterpass payment gateway not found` döner | Geçit tanımını tamamlarsınız |
| Ön provizyon unutuldu | Tutar blokede kalır | Kapatır ya da iptal edersiniz |

## 1.x sürümünden geçiş

1.x entegrasyonu çalışmaya devam eder; geçiş zorunlu değildir.

| Konu | 1.x | 2.0 |
|---|---|---|
| Başlatma | `InitPaywallSdk`, sonra `providers.masterpass.init` | `PaywallSDK.create` |
| Hesap ve kartlar | `getCardList` ve ayrı çağrılar | `getAccount()` |
| Ödeme başlatma | Altı ayrı fonksiyon; tutar tarayıcıdan | `pay({ intentId, source, successUrl, failUrl, products })`; tutar intent'te |
| Doğrulama | Masterpass kodlarına göre ayrı dallar, `verifyOtp` | `step.status`, `step.submit()` |
| Kodu yeniden gönderme | `providers.masterpass.resendOtp()` | `step.resend()` |
| Hesap bağlama, kart silme | `linkMerchant`, `deleteCard` | `link()`, `removeCard()` |
| Commit | `masterpass/payment/commit` (`SessionId`, `MasterpassPaymentId`) ya da AutoCommit | Aynı servis ve gövde; değerler `ready_to_commit` adımının `commit` alanından gelir. AutoCommit yok |
| Ön provizyon | Yok | Intent'te `HalfPayment` |
| Yeni kartı kaydetme | `registerAndPurchase` fonksiyonu | `pay` içinde `source.save` |
| Hata modeli | `SdkResponse` (`status`, `errorCode`) | Adım (`status: 'failed'`, `code`, `retryable`) ya da `PaywallSdkError` |

Sunucunuzda yeni iş: intent uç noktası, 3D öncesi commit değerlerini kaydeden uç nokta ve commit'ten sonra ödemenin siparişe karşı doğrulanması.

## Yayın öncesi kontrol listesi

- [ ] Tutar ve taksit sunucuda belirleniyor; tarayıcıdan gelen tutar kullanılmıyor.
- [ ] Private anahtar yalnızca sunucuda.
- [ ] Sipariş yalnızca commit cevabı `Result: true` ise onaylanıyor.
- [ ] Onay uç noktası ile 3D dönüş adresi aynı fonksiyonu çağırıyor.
- [ ] Commit'ten sonra ödeme `private/query/v2` ile siparişe karşı doğrulanıyor (sipariş kodu ve tutar).
- [ ] 3D'den önce `step.commit` sunucuya kaydediliyor; 3D dönüş adresi bu değerlerle commit ediyor.
- [ ] Commit zaman aşımında, tekrar commit etmeden önce durum sorgulanıyor.
- [ ] `failed` adımında `retryable` değerine göre yeniden deneme sunuluyor; her yeniden deneme yeni intent ile yapılıyor.
- [ ] Ön provizyon kullanılıyorsa her provizyon kapatılıyor ya da iptal ediliyor.
- [ ] Ödeme sayfasında SDK sabit bir sürümle yükleniyor; CDN kullanılıyorsa `integrity` ile.
- [ ] CSP varsa Paywall ve Masterpass adreslerine `connect-src` ile izin verildi.

## Lisans

Bu yazılım Paywall'a aittir. Kullanım koşulları için Paywall ile yaptığınız anlaşmaya bakın.
