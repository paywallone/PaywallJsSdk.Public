# Paywall JavaScript SDK

Ödeme sayfanıza Masterpass ile ödeme, kart yönetimi ve ön provizyon eklemek için kullanılan tarayıcı SDK'sı. Bu repo SDK'nın sayfaya `<script>` ile eklenen dosyasını, dokümanını ve bir test aracını içerir.

**Sürüm:** `2.0.0-alpha.0`

| Klasör | İçerik |
|---|---|
| [`public-sdk/`](public-sdk/) | SDK dosyası (`paywall-jssdk.2.0.0-alpha.0.umd.js`) ve üye işyeri dokümanı. Entegrasyon için buradan başlayın |
| [`paywall-sdk-test/`](paywall-sdk-test/) | SDK'yı gerçek Paywall ve Masterpass test ortamlarında denemek için Angular test aracı |

## 2.0'da akış

| # | Nerede | Ne olur |
|---|---|---|
| 1 | Sunucu | Sayfa açılırken Paywall'dan temp token alırsınız |
| 2 | Tarayıcı | SDK temp token ile başlar, ödeyicinin Masterpass hesabını ve kartlarını okur |
| 3 | Sunucu | Ödeyici "Öde"ye basınca tutarı kendi kaydınızdan okuyup Paywall'da intent açarsınız |
| 4 | Tarayıcı | `pay()` ödemeyi başlatır; SDK gerekirse kod ister ya da 3D'ye yönlendirir. Doğrulama bitince adım `ready_to_commit` olur ve commit için gereken değerleri taşır |
| 5 | Sunucu | Bu değerlerle commit edersiniz; para bu çağrıyla çekilir |

Tutar, taksit ve sipariş kodu tarayıcıdan gelmez; intent'te sunucunuz belirler. Ayrıntılar: [`public-sdk/README.md`](public-sdk/README.md).

## Hızlı başlangıç

```html
<script src="/js/paywall-jssdk.2.0.0-alpha.0.umd.js"></script>
<script type="module">
  const sdk = await window.PaywallSDK.create({ environment: 'test', token: tempToken });
  const account = await sdk.masterpass.getAccount();
</script>
```

Test aracını çalıştırmak için:

```bash
cd paywall-sdk-test
npm install
npm start   # http://localhost:4200/sdk-test
```

## 1.x

1.x (`paywall-jssdk.1.0.11.umd.js`, `PaywallJsSdk.InitPaywallSdk`) entegrasyonları çalışmaya devam eder; geçiş zorunlu değildir. 1.x'ten 2.0'a geçiş tablosu [`public-sdk/README.md`](public-sdk/README.md) içindedir.

## Lisans

Bu yazılım Paywall'a aittir. Kullanım koşulları için Paywall ile yaptığınız anlaşmaya bakın.
