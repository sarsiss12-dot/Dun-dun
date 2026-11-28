# Yerel kayıt ve sahiplik

## Alpha.4 uygulananlar

Yerel `abyss-rpg` IndexedDB arşivi tercihlerden ayrıdır. Karakter ve dünya ayrı ID ve şemaya sahiptir, aynı atomik arşivde saklanır. Bir karakter birden fazla dünyaya girebilir. Başarılı dünya derinliği bir sonraki seed’i türetir. Run ID ödül işleminin yeniden uygulanmasını engeller. Kazanılmış yeni altının başarıda tamamı, başarısızlıkta yarısı eski altına eklenir. XP/SP ve alınmış eşyalar korunur.

Arşiv boyutu 192 kB, üç karakter ve 80 dünya üst sınırı ile doğrulanır. Önceki arşiv aynı transaction’da yedeklenir. Bozuk ana arşivde geçerli yedek kullanılır. V0 için eksik alan varsayılanları ve V1 okuması var. JSON içe/dışa aktarma yerel işlem. İçe aktarma cihazdaki mevcut arşivi değiştirir.

## Alpha.4 tarihsel sınırlar

Sefer içi kayıt granülasyonu oda çıkışıdır. Sayfa kapanırsa devam eden simülasyon durumu RAM ile sona erer. Arşiv backup etkin seferi geri yüklemez. Eski jeneratör dünyasını birebir oynatma planlandı. Çevrimiçi kalıcı depo, hesap doğrulama ve korumalı ekonomi bekliyor. Render Free yerel dosyası oyuncu veritabanı olarak kullanılmaz.

## Alpha.5 şema 2

**Uygulandı.** Yerel aktif sefer, atomik checkpoint ve önceki kopya doğrulaması uygulanır. Online karakter/dünya yazımı isteğe bağlı SQLite worker’da tutulur.

**Kısmen uygulandı veya planlandı.** Çevrimiçi sefer restart kurtarması ve eşya ekonomisi açık. [Kayıt ve kimlik](PERSISTENCE.md).
