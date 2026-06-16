# 🐍 NeonSerpent — Hostinger Kurulum Kılavuzu

Bu kılavuz, NeonSerpent oyununu **Hostinger** üzerinde **Supabase** veritabanı ile
sıfırdan kurmanızı adım adım anlatır.

---

## 📋 Gereksinimler

- **Hostinger** hesabı — **Node.js destekli** bir plan gerekir:
  - ✅ **Business / Cloud / VPS** planları (Node.js uygulaması çalıştırabilir)
  - ❌ Sadece statik HTML sunan en ucuz "Single" plan **YETMEZ** (API çalışmaz)
- Ücretsiz bir **Supabase** hesabı (https://supabase.com)
- (Opsiyonel) Kripto ödeme için **CoinPayments** hesabı

---

## 1️⃣ ADIM — Supabase Veritabanını Kurun

1. https://supabase.com adresine girin, **ücretsiz** bir proje oluşturun.
2. Proje açıldıktan sonra sol menüden **SQL Editor**'e tıklayın.
3. Bu projedeki **`supabase-setup.sql`** dosyasının içeriğinin **tamamını** kopyalayın.
4. SQL Editor'e yapıştırın ve **"Run"** butonuna basın.
   → Tüm tablolar, ayarlar ve market kostümleri otomatik oluşur. ✅
5. Sol menüden **Project Settings → API** sayfasına gidin ve şu 3 değeri not alın:
   - **Project URL** (örn: `https://abcd1234.supabase.co`)
   - **anon public** anahtarı
   - **service_role** anahtarı (⚠️ GİZLİ — kimseyle paylaşmayın)

> 💡 **E-posta doğrulamasını kapatmak** isterseniz (test için):
> Authentication → Providers → Email → "Confirm email" seçeneğini kapatın.

---

## 2️⃣ ADIM — Ortam Değişkenlerini Ayarlayın

1. Proje klasöründeki **`.env.example`** dosyasını **`.env`** olarak kopyalayın.
2. İçindeki değerleri Supabase'den aldığınız bilgilerle doldurun:

```env
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...(anon public anahtarı)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...(service_role anahtarı)

VITE_SUPABASE_URL=https://abcd1234.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...(anon public anahtarı — yukarıdakiyle aynı)
```

> ⚠️ `VITE_` ile başlayanlar **build sırasında** frontend'e gömülür, bu yüzden
> doğru doldurulduğundan emin olun.

---

## 3️⃣ ADIM — Projeyi Hostinger'a Yükleyin

### A) Dosyaları yükleyin
Hostinger **hPanel → Dosya Yöneticisi** (veya FTP) ile şu klasör/dosyaları
sunucudaki uygulama klasörüne (örn: `domains/siteniz.com/`) yükleyin:

```
api/            (klasör — backend rotaları)
src/            (klasör — frontend kaynak)
public/         (klasör)
server.js
package.json
package-lock.json
vite.config.ts
tsconfig*.json
index.html
.env            (kendi doldurduğunuz dosya)
supabase-setup.sql
```

> 📦 Alternatif: Tüm projeyi **.zip** yapıp yükleyip, hPanel'den "Extract" deyin.

### B) Node.js uygulamasını tanımlayın
1. hPanel'de **Advanced → Node.js** (veya "Website → Node.js") bölümüne girin.
2. **Create Application** deyin:
   - **Node version:** 18 veya üzeri
   - **Application root:** dosyaları yüklediğiniz klasör
   - **Application startup file:** `server.js`
3. Uygulamayı oluşturun.

### C) Bağımlılıkları kurun ve derleyin
hPanel'deki Node.js uygulama ekranında **"Run NPM Install"** butonuna basın
(veya SSH ile):

```bash
npm install
npm run build      # frontend'i dist/ klasörüne derler
```

> ✅ `npm run build` mutlaka çalıştırılmalı — `dist/` klasörü oluşmazsa site açılmaz.

### D) Uygulamayı başlatın
Node.js panelinden **Start** / **Restart** deyin. Hostinger `server.js`'i
otomatik çalıştırır ve size bir alan adı/port atar.

---

## 4️⃣ ADIM — İlk Admin Kullanıcıyı Oluşturun

1. Sitenize girin, normal şekilde **kayıt olun** (kendi e-postanızla).
2. Supabase → **SQL Editor**'e gidip şunu çalıştırın (e-postanızı yazın):

```sql
update public.profiles set is_admin = true where email = 'sizin@email.com';
```

3. Siteye yeniden girin → artık üst menüde **Admin** paneli görünür. 🎉

---

## 5️⃣ ADIM — (Opsiyonel) CoinPayments Kripto Ödeme

1. Admin paneli → **CoinPayments** sekmesine girin.
2. CoinPayments hesabınızdan alacağınız bilgileri girin:
   - Public Key, Private Key, Merchant ID, IPN Secret, Merchant E-posta
3. CoinPayments panelinizde **IPN URL** olarak şunu tanımlayın:
   ```
   https://siteniz.com/api/coinpayments-ipn
   ```
4. Artık kullanıcılar kripto yatırınca bakiyeleri **otomatik** güncellenir.

---

## ⚙️ Admin Panelinden Ayarlanabilenler

- Oyun giriş ücreti, yem başına coin, kur oranları
- Min. çekim / dönüşüm limitleri
- Anti-cheat limitleri (max yem/sn, max yem/oyun)
- **Bot sayısı ve saldırganlık seviyesi**
- CoinPayments API bilgileri
- Kullanıcı yönetimi (bakiye düzenleme, ban, admin yetkisi)
- Çekim / yatırma onayları

---

## 🔧 Sorun Giderme

| Sorun | Çözüm |
|------|-------|
| Site açılıyor ama boş/beyaz | `npm run build` çalıştırılmamış — `dist/` yok |
| "Unauthorized" / veri gelmiyor | `.env` içindeki Supabase anahtarları yanlış |
| API 500 hatası | `SUPABASE_SERVICE_ROLE_KEY` eksik/yanlış |
| Kayıt çalışmıyor | Supabase'de e-posta doğrulaması açık olabilir |
| Admin paneli görünmüyor | 4. adımdaki SQL'i çalıştırın, çıkış-giriş yapın |

---

## 💻 Yerel Test (kendi bilgisayarınızda)

```bash
npm install
npm run build
npm start            # http://localhost:3000
```

veya tek komutta:

```bash
npm run serve        # build + start
```

---

Hazır! Sorularınız için admin panelindeki ayarları inceleyin. İyi oyunlar. 🐍✨
