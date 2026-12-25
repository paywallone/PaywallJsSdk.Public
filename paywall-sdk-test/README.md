# Paywall JS SDK 2.0 Test Aracı

SDK 2.0'ın Masterpass akışlarını gerçek Paywall ve Masterpass test ortamlarında denemek için kullanılan Angular uygulaması. SDK'yı bir üye işyeri sayfası gibi kullanır: temp token ve intent ID'yi backend'den alıp yapıştırırsınız, ödeme ve kart işlemlerini sayfadan yaparsınız, commit'i yine backend'den çağırırsınız.

Her SDK çağrısında üç şeyi görürsünüz: sayfanın SDK'ya verdiği parametreler, SDK'nın döndüğü adım ve SDK'nın bu çağrı için Paywall'a ve Masterpass'e attığı HTTP istekleri (istek ve cevap gövdeleriyle).

SDK'nın kendisinin dokümanı: [`../public-sdk/README.md`](../public-sdk/README.md).

## İçindekiler

- [Gereksinimler](#gereksinimler)
- [Kurulum ve çalıştırma](#kurulum-ve-çalıştırma)
- [Test akışı](#test-akışı)
- [Ekran](#ekran)
- [Örnek adımlar](#örnek-adımlar)
- [Sık karşılaşılan hatalar](#sık-karşılaşılan-hatalar)
- [SDK dosyasını güncelleme](#sdk-dosyasını-güncelleme)
- [Proje yapısı](#proje-yapısı)

## Gereksinimler

- Node.js 18.19 ya da üstü (Angular 19), npm
- Paywall'a backend çağrıları yapabileceğiniz bir araç (Postman): temp token için Public, intent ve commit için Private anahtarlar
- Masterpass test ortamında kullanılabilecek bir telefon numarası ve test kartları

## Kurulum ve çalıştırma

```bash
cd paywall-sdk-test
npm install
npm start
```

Tarayıcıda `http://localhost:4200/sdk-test` adresini açın. Uygulama dosyalarda değişiklik oldukça kendini yeniden derler.

| Adres | Sayfa |
|---|---|
| `/sdk-test` | SDK 2.0 test sayfası |
| `/sdk-test/v1` | Eski 1.x test sayfası. 1.x'in son dosyası (`public/sdk/paywall-jssdk.1.0.11.umd.js`) klasörde durur, ama `src/index.html` yalnızca 2.0 dosyasını yükler; 2.0 dosyası `window.PaywallJsSdk` nesnesini tanımlamadığı için bu sayfanın SDK çağrıları çalışmaz |
| `/sdk-test/flow-diagram` | 1.x akış diyagramı |

## Test akışı

### 1. Temp token alın (backend)

`POST /api/paywall/temptoken/sdk` — Public anahtar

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

Cevaptaki `Body.Token`'ı sayfadaki **Temp token** alanına yapıştırın.

### 2. SDK'yı başlatın

**Yapılandırma** bölümünde ortamı (Dev, Test, Prod) ve dili seçin, **A) SDK'yı başlat** bölümünde `PaywallSDK.create`'e basın. SDK başladıktan sonra ortam değiştirilemez; değiştirmek için **Sıfırla**'ya basın.

### 3. Hesabı okuyun

**B) Hesap ve kartlar** bölümünde `getAccount`'a basın.

| `state` | Ne yaparsınız |
|---|---|
| `LINKED` | Kartlar tabloda görünür. "Ödemede kullan" ile kartı ödemeye seçin |
| `NOT_LINKED` | `link`'e basın. Masterpass telefona kod gönderir, kod penceresi açılır. Bittikten sonra kart listesi kendiliğinden yenilenir |
| `NO_ACCOUNT` | Yeni kartla ödeme yapın; kartı kaydederek öderseniz hesap o anda oluşur |

Bu bölümden kart ekleyebilir (`addCard`, banka kodu ister) ve tablodaki **Sil** ile kart silebilirsiniz (`removeCard`).

### 4. Intent açın (backend)

`POST /api/paywall/masterpass/v2/intent` — Private anahtar

```json
{
  "HalfPayment": false,
  "PaymentDetail": {
    "Amount": 10.00,
    "MerchantUniqueCode": "test-siparis-001",
    "CurrencyId": 1,
    "Installment": 1
  },
  "UserPhone": "905xxxxxxxxx"
}
```

- `UserPhone`, temp token'daki `MasterpassSession.UserPhone` ile aynı olmalı.
- Cevaptaki `Body.MasterpassIntentId`'yi **C) Ödeme** bölümündeki **Intent ID** alanına yapıştırın.
- Bir intent ile yalnızca bir kez ödeme başlatılabilir. Her yeni denemede yeni intent açın.

### 5. Ödemeyi başlatın

**C) Ödeme** bölümünde:

- **Kart:** Kayıtlı kart (listeden) ya da yeni kart. Yeni kartta "Kartı Masterpass'e kaydet" seçilirse ödeme kaydet ve öde akışıyla yapılır ve banka kodu ister.
- **Dönüş adresleri:** Varsayılan olarak bu sayfaya döner (`?threeD=success` / `?threeD=fail`).
- **Ürünler:** Tutarların toplamı intent tutarına eşit olmalı; toplam başlıkta görünür.
- **Müşteri:** İsteğe bağlı.

`pay`'e basın. Kod istenirse kod penceresi açılır; 3D istenirse sağdaki **Bekleyen adım** panelinde 3D adresi ve **3D sayfasına git** düğmesi çıkar.

### 6. Commit edin (backend)

Adım `ready_to_commit` olunca (3D'de `redirect_3d` geldiğinde) **Bekleyen adım** panelinde commit gövdesi görünür. **Commit gövdesini kopyala** ile alın ve backend'den gönderin:

`POST /api/paywall/masterpass/payment/commit` — Private anahtar

```json
{
  "SessionId": "153f54ee-08e5-42a4-b69c-3b695aeb9f25",
  "MasterpassPaymentId": "2f502dee-d301-4d7d-87cd-55367dc43457"
}
```

Gövdenin altında adımın `paymentId`, `uniqueCode` ve `merchantUniqueCode` değerleri de görünür. Bunlar Paywall'daki ödemenin numarası, ödemenin benzersiz kodu ve intent'teki sipariş kodudur; commit gövdesine eklenmez, ödemeyi Paywall tarafında bulmak için siparişle birlikte saklanır.

3D'de sayfa bankaya gidince kaybolur; commit gövdesini **yönlendirmeden önce** kopyalayın. Bankadan dönüşte sayfanın üstünde "3D'den dönüldü" bandı görünür; commit'i kopyaladığınız gövdeyle yapın.

### 7. Talimatlı ödeme (isteğe bağlı)

Backend'den talimat intent'i açın:

`POST /api/paywall/masterpass/v2/recurring/intent` — Private anahtar. `SessionId` temp token cevabındaki `Body.Masterpass.SessionId`'dir; `UserPhone` temp token'daki telefonla aynı olmalıdır. `PaymentDetail` içinde `MaxAmount`, `MerchantUniqueCode`, `TrackingCode` (en fazla 32 karakter, her talimatta farklı), `CurrencyId` ve `MasterpassExpireDateTime` gönderilir.

**D) Talimatlı ödeme** bölümünde:

- **recurring.register:** Cevaptaki `Body.MasterpassIntentId`'yi **Talimat intent ID** alanına yapıştırın, kayıtlı kartı seçip basın. Banka kodu istenir. Adım `completed` olunca **Bekleyen adım** panelinde `masterpassRecurringId` görünür; backend çekimi bununla `POST /api/paywall/masterpass/v2/recurring/payment` servisinden yapar.
- **recurring.remove:** Kartı seçin, talimatın `TrackingCode`'unu intent'teki yazılışıyla girin. Talimat yalnız Masterpass'ten silinir; Paywall'daki kaydı backend `DELETE /api/paywall/masterpass/v2/recurring/delete` ile siler. Masterpass'ten silinmeyen talimat aynı takip kodu ve kartla yeniden verilemez.

## Ekran

| Bölüm | Ne var |
|---|---|
| Yapılandırma | Ortam, dil, temp token |
| A) SDK'yı başlat | `PaywallSDK.create`, Sıfırla |
| B) Hesap ve kartlar | `getAccount`, kart tablosu, `link`, `addCard`, `removeCard` |
| C) Ödeme | Intent ID, kart seçimi, dönüş adresleri, ürünler, müşteri, `pay` |
| D) Talimatlı ödeme | Talimat intent ID, kart seçimi, `recurring.register`; kart ve takip kodu ile `recurring.remove` |
| Bekleyen adım (sağ) | Bekleyen kod ya da 3D, commit gövdesi, talimatın `masterpassRecurringId`'si |
| Log (sağ) | Bütün çağrılar sırayla; her biri açılınca istek, cevap ve HTTP istekleri |

Her metodun altında **İstek / cevap** alanı vardır. Bir akışın sonraki çağrıları (`step.submit`, `step.resend`) da başlatan metodun altına eklenir; en yenisi üstte durur. Her çağrıda:

- **SDK'ya verilen:** Sayfanın SDK fonksiyonuna verdiği parametreler. Kart numarası (ilk 6 ve son 4 hane), CVV, kod ve temp token maskelenir.
- **SDK'nın döndüğü:** Adımın tamamı. `failed` adımında, normalde JSON'a girmeyen `cause` alanı da gösterilir; Masterpass'in ya da Paywall'ın asıl hata kodu oradadır.
- **SDK'nın attığı HTTP istekleri:** O çağrı sırasında yapılan her istek: servis (Paywall ya da Masterpass), metot, yol, durum kodu ve süre. Açılınca istek başlıkları, istek gövdesi ve cevap gövdesi tam haliyle görünür. Beklenmeden gönderilen Paywall bildirimleri sonradan gelse de aynı çağrının altına eklenir.

Durum rozetleri: **Çalışıyor**, **Başarılı**, **Bekliyor** (kod ya da 3D bekleniyor), **Başarısız**.

## Örnek adımlar

Kod istendi (`pay`, `link`, `addCard`):

```json
{
  "status": "otp_required",
  "success": true,
  "kind": "BANK",
  "canResend": true,
  "remainingResends": 3,
  "lastError": null
}
```

3D istendi:

```json
{
  "status": "redirect_3d",
  "success": true,
  "url": "https://...",
  "commit": {
    "sessionId": "153f54ee-08e5-42a4-b69c-3b695aeb9f25",
    "masterpassPaymentId": "2f502dee-d301-4d7d-87cd-55367dc43457",
    "paymentId": 123456,
    "uniqueCode": "e766188a-9881-417e-ba1c-ba091dbbaeb5",
    "merchantUniqueCode": "order-001"
  }
}
```

Doğrulama bitti, commit bekleniyor:

```json
{
  "status": "ready_to_commit",
  "success": true,
  "commit": {
    "sessionId": "153f54ee-08e5-42a4-b69c-3b695aeb9f25",
    "masterpassPaymentId": "2f502dee-d301-4d7d-87cd-55367dc43457",
    "paymentId": 123456,
    "uniqueCode": "e766188a-9881-417e-ba1c-ba091dbbaeb5",
    "merchantUniqueCode": "order-001"
  }
}
```

Başarısız (banka reddi):

```json
{
  "status": "failed",
  "success": false,
  "code": "MASTERPASS_ERROR",
  "message": "Basarisiz işlem, Genel banka hatası oluştu",
  "origin": "MASTERPASS",
  "retryable": true,
  "cause": { "code": "GENERAL_BANK_ERROR", "message": "Basarisiz işlem, Genel banka hatası oluştu", "httpStatus": 400 }
}
```

## Sık karşılaşılan hatalar

| Görünen | Neden | Ne yapılır |
|---|---|---|
| Sürüm "UMD yüklenmedi" | `public/sdk` altındaki dosya yüklenmedi | Dosyanın adını ve `src/index.html`'deki `<script>` etiketini kontrol edin |
| `create` → `INVALID_OPTIONS` | Temp token boş | Token'ı yapıştırın |
| `create` → `PAYWALL_ERROR`, `cause.code: "1001"` | Token bulunamadı: süresi dolmuş ya da başka ortamın token'ı | Seçili ortamdan yeni token alın |
| `create` → `MASTERPASS_SESSION_MISSING` | Token Masterpass oturumu taşımıyor | Temp token'ı `IncludeMasterpassSession: true` ile alın |
| `pay` → `INVALID_PARAMETER` | Intent ID, ürün ya da dönüş adresi eksik veya geçersiz (ürün tutarı 0'dan büyük olmalı) | Alanları kontrol edin |
| `pay` → `CARD_NOT_FOUND` | Seçilen kart hesapta yok | `getAccount` ile listeyi yenileyin |
| `pay` → `INTENT_ALREADY_USED` | Intent ile daha önce ödeme başlatıldı | Yeni intent açın |
| `pay` → `INTENT_EXPIRED` | Intent'in 15 dakikası doldu | Yeni intent açın |
| `pay` → `INTENT_USER_MISMATCH` | Intent başka bir telefonla açıldı | Intent'i temp token'daki telefonla açın |
| `pay` → `PAYWALL_ERROR` | Ürün toplamı intent tutarına eşit değil ya da Paywall'ın başka bir reddi | `cause` alanındaki Paywall kodunu ve mesajını okuyun |
| `MASTERPASS_ERROR`, `cause.code: "GENERAL_BANK_ERROR"` | Banka reddetti | Test kartının son kullanma tarihini ve CVV'sini kontrol edin |
| Tarayıcı konsolunda CORS hatası | Paywall `localhost:4200`'den gelen isteğe izin vermiyor | Paywall'ın CORS ayarı kontrol edilmeli |

## SDK dosyasını güncelleme

Test aracı SDK'yı `public/sdk/paywall-jssdk.2.1.0.umd.js` dosyasından yükler (`src/index.html`); tipleri `src/paywall-sdk-v2/index.d.ts` dosyasından alır. SDK'yı yeniden derlediğinizde ikisini de yenileyin. `public-sdk` klasöründeki kopyayı da aynı anda güncelleyin.

```bash
# SDK reposunda
npm run build

# Bu reponun kökünde (SDK reposuyla yan yana klonlandıysa)
N=paywall-jssdk.2.1.0.umd.js
for d in public-sdk paywall-sdk-test/public/sdk; do
  sed "s|//# sourceMappingURL=index.umd.js.map|//# sourceMappingURL=$N.map|" ../PaywallJsSdk/dist/index.umd.js > $d/$N
  cp ../PaywallJsSdk/dist/index.umd.js.map $d/$N.map
done
cp ../PaywallJsSdk/dist/index.d.ts paywall-sdk-test/src/paywall-sdk-v2/index.d.ts
```

Sürüm değiştiyse dosya adını `src/index.html`'de de güncelleyin.

## Proje yapısı

```
paywall-sdk-test/
├── public/sdk/                         SDK 2.0 UMD dosyası ve source map; 1.x'in son dosyası (1.0.11)
├── src/index.html                      SDK'yı <script> ile yükler
├── src/paywall-sdk-v2/index.d.ts       SDK 2.0 tipleri
├── src/paywall-sdk.d.ts                window.PaywallSDK tanımı
└── src/app/sdk-test/
    ├── components/masterpass-v2-test-page/   SDK 2.0 test sayfası
    ├── components/masterpass-sdk-test-page/  1.x test sayfası
    └── sdk-test-routing.module.ts            Sayfa adresleri
```
