# Pusula Tarayıcı

## Çalıştırma
1. Node.js'in güncel LTS sürümünü kurun (nodejs.org).
2. Zip'i bir klasöre çıkarın.
3. Windows: `baslat.bat` dosyasına çift tıklayın.
   macOS / Linux: klasörde `npm install` ve ardından `npm start` çalıştırın.

İlk kurulumda internet gerekir (Electron indirilir).

## Kısayollar
Ctrl+T yeni sekme, Ctrl+W kapat, Ctrl+Shift+T geri aç, Ctrl+L / Ctrl+K adres ve arama,
Ctrl+D yer imi, Ctrl+F sayfada bul, Ctrl+B kenar çubuğu, Ctrl+Tab sekmeler arası,
Alt+Sol / Alt+Sağ geri-ileri, Ctrl+= / Ctrl+- / Ctrl+0 yakınlaştırma.
(macOS'ta Ctrl yerine çoğunlukla Cmd.)

## Sınırlar
Reklam engelleyici küçük bir alan adı listesi kullanır, her reklamı engellemez.
Gizli sekme geçmişi ve oturumu kaydetmez; indirilen dosyalar diskte kalır, IP adresinizi gizlemez.
Yeni: Ctrl+Shift+N gizli sekme, Ctrl+\ bölünmüş ekran, Ctrl+Shift+R okuma modu,
Ctrl+Shift+S ekran görüntüsü. Adres paletinde > yazınca tüm komutlar listelenir.
Uzantı desteği ve şifre yöneticisi yoktur.
Açılır pencereler yeni sekme olarak açılır; bu yüzden bazı "Google ile giriş" akışları çalışmayabilir.
Kamera, mikrofon ve konum izinleri güvenlik için kapalıdır.

## EXE yapma (Windows)
`exe-yap.bat` dosyasına çift tıklayın. `dist` klasöründe `Pusula-Kurulum.exe` (kurulumlu) ve
`Pusula-Tasinabilir.exe` (kurulumsuz) oluşur. İnternet gerekir.
"symbolic link" hatası alırsanız Windows Geliştirici Modu'nu açın ya da dosyayı yönetici olarak çalıştırın.
EXE imzasız olduğu için Windows SmartScreen uyarı gösterebilir.
Electron sürümünü ara ara güncelleyin; tarayıcının güvenlik yamaları oradan gelir.

## Profiller ve kısayollar
Sol üstteki profil düğmesi (Ctrl+Shift+M): her profil ayrı pencerede açılır; çerezleri, oturumları,
geçmişi ve kısayolları ayrıdır. Profiller arasında şifre koruması yoktur.
Yeni sekme ekranında "Kısayol ekle" ile site ekleyin, sağ tıkla silin.
