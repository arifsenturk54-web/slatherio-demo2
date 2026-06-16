import { createContext, useContext, useState, useCallback, useEffect } from 'react';

export const LANGS = {
  tr: { label: 'Türkçe', flag: '🇹🇷' },
  en: { label: 'English', flag: '🇬🇧' },
  de: { label: 'Deutsch', flag: '🇩🇪' },
  ru: { label: 'Русский', flag: '🇷🇺' },
};

const STRINGS = {
  tr: {
    // nav
    'nav.panel': 'Panel', 'nav.play': 'Oyna', 'nav.market': 'Market', 'nav.wallet': 'Cüzdan', 'nav.profile': 'Profil', 'nav.admin': 'Admin', 'nav.logout': 'Çıkış',
    // game
    'game.arena': 'Arena', 'game.online': 'çevrimiçi', 'game.length': 'Uzunluk', 'game.netFood': 'Net Yem', 'game.boostCost': 'Hız Maliyeti',
    'game.cashout': 'Çık & Kazanç Al', 'game.ranking': 'Sıralama', 'game.fullscreen': 'Tam Ekran', 'game.exitFullscreen': 'Tam Ekrandan Çık',
    'game.hintDesktop': 'Fareyle yönlendir • Basılı tut = hızlan (kazançtan düşer)',
    'game.hintMobile': 'Parmağınla yönlendir • Sağdaki tuş = hızlan', 'game.boostBtn': 'HIZLAN',
    'game.enterArena': 'Arenaya Gir', 'game.entryFee': 'Giriş ücreti',
    'game.coins': 'coin', 'game.starting': 'Başlatılıyor...', 'game.playFor': 'Oyna',
    'game.idleDesc1': 'Yediğin her yem', 'game.idleDesc2': 'dersen kazancın hesabına eklenir.', 'game.idleDesc3': 'Başka yılana veya kırmızı duvara çarpıp ölürsen tüm kazancın sıfırlanır! Hızlanmak kazancından yer.',
    'game.died': 'Öldün!', 'game.diedWall': 'Duvara çarptın!', 'game.diedSnake': 'Bir yılana çarptın!',
    'game.diedZeroed': 'Bu turdaki tüm kazancın sıfırlandı.', 'game.eaten': 'Yenen yem', 'game.earned': 'Kazanç',
    'game.cashedOut': 'Kazancını Aldın!', 'game.cheatDetected': 'Şüpheli aktivite tespit edildi, kazanç düzeltildi.',
    'game.menu': 'Menü', 'game.replay': 'Yeniden Oyna',
    'common.balance': 'Bakiye',
    // dashboard
    'dash.welcome': 'Hoş geldin', 'dash.subtitle': 'Arena seni bekliyor. Bugün ne kadar büyüyeceksin?',
    'dash.gameCoin': 'Oyun Parası', 'dash.realBalance': 'Gerçek Bakiye', 'dash.entryFee': 'Giriş Ücreti', 'dash.perFood': 'Yem Başı',
    'dash.play': 'Oyna', 'dash.playDesc': 'Arenaya gir, rakiplerini ye, coin kazan.',
    'dash.market': 'Market', 'dash.marketDesc': 'Coinlerinle yeni skinler ve kostümler al.',
    'dash.wallet': 'Cüzdan', 'dash.walletDesc': 'Yatır, çek, coinini gerçek bakiyeye çevir.',
    'dash.leaderboard': 'Liderlik Tablosu', 'dash.recentTx': 'Son İşlemler', 'dash.noData': 'Henüz veri yok. İlk sen ol!', 'dash.noTx': 'Henüz işlem yok.',
    // login
    'login.createAccount': 'Hesap Oluştur', 'login.signin': 'Giriş Yap', 'login.signupSub': 'Arenaya katıl ve kazanmaya başla.', 'login.signinSub': 'Tekrar hoş geldin, oyuncu.',
    'login.username': 'Kullanıcı Adı (oyun içi)', 'login.email': 'E-posta', 'login.password': 'Şifre', 'login.fullName': 'Ad Soyad', 'login.phone': 'Telefon',
    'login.country': 'Ülke', 'login.city': 'Şehir', 'login.dob': 'Doğum Tarihi',
    'login.terms': '18 yaşından büyük olduğumu, kurallar ve gizlilik politikasını kabul ettiğimi onaylıyorum.',
    'login.signupBtn': 'Kayıt Ol', 'login.signinBtn': 'Giriş Yap', 'login.wait': 'Lütfen bekleyin...',
    'login.haveAccount': 'Zaten hesabın var mı?', 'login.noAccount': 'Hesabın yok mu?', 'login.goSignin': 'Giriş yap', 'login.goSignup': 'Kayıt ol',
    'login.success': 'Kayıt başarılı! Bilgileriniz kaydediliyor...', 'login.successEmail': 'Kayıt başarılı! E-postanızı doğrulayıp giriş yapabilirsiniz.', 'login.genericErr': 'Bir hata oluştu.',
    'login.errUsername': 'Kullanıcı adı en az 3 karakter olmalı.', 'login.errFullName': 'Ad Soyad gerekli.', 'login.errPhone': 'Geçerli bir telefon numarası girin.',
    'login.errCity': 'Şehir gerekli.', 'login.errDob': 'Doğum tarihi gerekli.', 'login.errDobValid': 'Geçerli bir doğum tarihi girin.', 'login.errAge': 'Kayıt için en az 18 yaşında olmalısınız.', 'login.errTerms': 'Devam etmek için kuralları kabul etmelisiniz.',
    // market
    'market.title': 'Kostüm Marketi', 'market.subtitle': 'Coinlerinle benzersiz yılan görünümleri satın al.', 'market.defaultSkin': 'Standart Görünüm', 'market.default': 'Varsayılan', 'market.free': 'Ücretsiz',
    'market.equipped': 'Kuşanıldı', 'market.equip': 'Kuşan', 'market.buy': 'Satın Al', 'market.bought': 'satın alındı!', 'market.equippedMsg': 'kuşanıldı!', 'market.defaultEquipped': 'Standart görünüm kuşanıldı.',
    'market.rarityCommon': 'Sıradan', 'market.rarityRare': 'Nadir', 'market.rarityEpic': 'Epik', 'market.rarityLegendary': 'Efsanevi',
    // wallet
    'wallet.title': 'Cüzdan', 'wallet.gameCoin': 'Oyun Parası', 'wallet.realBalance': 'Gerçek Bakiye',
    'wallet.tabConvert': 'Coin Çevir', 'wallet.tabDeposit': 'Para Yatır', 'wallet.tabWithdraw': 'Para Çek',
    'wallet.coinToReal': 'Coin → Gerçek $', 'wallet.realToCoin': 'Gerçek $ → Coin', 'wallet.rate': 'Kur', 'wallet.min': 'Min',
    'wallet.coinToConvert': 'Dönüştürülecek Coin', 'wallet.amountToConvert': 'Dönüştürülecek Tutar (USD)', 'wallet.youGet': 'Alacaksın', 'wallet.convert': 'Dönüştür',
    'wallet.depositInfo': 'CoinPayments ile kripto yatır. Ödeme onaylanınca bakiyen otomatik güncellenir.', 'wallet.amountUsd': 'Tutar (USD)', 'wallet.currency': 'Para Birimi', 'wallet.createPayment': 'Ödeme Oluştur',
    'wallet.sendExactly': 'Bu adrese tam olarak', 'wallet.send': 'gönder:', 'wallet.openCheckout': 'CoinPayments ödeme sayfasını aç →',
    'wallet.withdrawInfo': 'Gerçek bakiyeni kripto olarak çek. Talepler yönetici tarafından onaylanır.', 'wallet.walletAddress': 'Cüzdan Adresi', 'wallet.pasteAddress': 'Adresi yapıştır', 'wallet.requestWithdraw': 'Çekim Talebi Oluştur',
    'wallet.withdrawRequests': 'Çekim Talepleri', 'wallet.txHistory': 'İşlem Geçmişi', 'wallet.noTx': 'Henüz işlem yok.',
    'wallet.convertedMsg': 'dönüştürüldü!', 'wallet.depositCreated': 'Ödeme adresi oluşturuldu. Ödeme onaylanınca bakiyeniz otomatik güncellenir.', 'wallet.withdrawCreated': 'Çekim talebiniz alındı, yönetici onayı bekleniyor.',
    'wallet.stPending': 'Beklemede', 'wallet.stCompleted': 'Tamamlandı', 'wallet.stRejected': 'Reddedildi', 'wallet.stProcessing': 'İşleniyor', 'wallet.stCreated': 'Oluşturuldu', 'wallet.stCancelled': 'İptal', 'wallet.stUnconfigured': 'Yapılandırılmamış', 'wallet.stError': 'Hata',
    // profile
    'profile.title': 'Profilim', 'profile.coin': 'Coin', 'profile.balance': 'Bakiye', 'profile.games': 'Oyun', 'profile.personalInfo': 'Kişisel Bilgiler',
    'profile.username': 'Kullanıcı Adı', 'profile.fullName': 'Ad Soyad', 'profile.phone': 'Telefon', 'profile.dob': 'Doğum Tarihi', 'profile.country': 'Ülke', 'profile.city': 'Şehir',
    'profile.save': 'Kaydet', 'profile.saving': 'Kaydediliyor...', 'profile.saved': 'Bilgileriniz güncellendi.', 'profile.loading': 'Yükleniyor...',
    // landing
    'landing.cta': 'Şimdi Oyna', 'landing.ctaMarket': 'Markete Göz At', 'landing.signin': 'Giriş Yap', 'landing.goPanel': 'Panele Git',
  },
  en: {
    'nav.panel': 'Dashboard', 'nav.play': 'Play', 'nav.market': 'Market', 'nav.wallet': 'Wallet', 'nav.profile': 'Profile', 'nav.admin': 'Admin', 'nav.logout': 'Logout',
    'game.arena': 'Arena', 'game.online': 'online', 'game.length': 'Length', 'game.netFood': 'Net Food', 'game.boostCost': 'Boost Cost',
    'game.cashout': 'Cash Out', 'game.ranking': 'Ranking', 'game.fullscreen': 'Fullscreen', 'game.exitFullscreen': 'Exit Fullscreen',
    'game.hintDesktop': 'Steer with mouse • Hold = boost (costs earnings)',
    'game.hintMobile': 'Steer with finger • Right button = boost', 'game.boostBtn': 'BOOST',
    'game.enterArena': 'Enter Arena', 'game.entryFee': 'Entry fee',
    'game.coins': 'coins', 'game.starting': 'Starting...', 'game.playFor': 'Play',
    'game.idleDesc1': 'Every food you eat', 'game.idleDesc2': 'adds your earnings to your account.', 'game.idleDesc3': 'If you crash into another snake or the red wall, all your earnings are lost! Boosting costs earnings.',
    'game.died': 'You Died!', 'game.diedWall': 'You hit the wall!', 'game.diedSnake': 'You hit a snake!',
    'game.diedZeroed': 'All your earnings this round were reset.', 'game.eaten': 'Food eaten', 'game.earned': 'Earned',
    'game.cashedOut': 'You Cashed Out!', 'game.cheatDetected': 'Suspicious activity detected, earnings adjusted.',
    'game.menu': 'Menu', 'game.replay': 'Play Again',
    'common.balance': 'Balance',
    'dash.welcome': 'Welcome', 'dash.subtitle': 'The arena awaits. How big will you grow today?',
    'dash.gameCoin': 'Game Coins', 'dash.realBalance': 'Real Balance', 'dash.entryFee': 'Entry Fee', 'dash.perFood': 'Per Food',
    'dash.play': 'Play', 'dash.playDesc': 'Enter the arena, eat your rivals, earn coins.',
    'dash.market': 'Market', 'dash.marketDesc': 'Buy new skins and costumes with your coins.',
    'dash.wallet': 'Wallet', 'dash.walletDesc': 'Deposit, withdraw, convert coins to real balance.',
    'dash.leaderboard': 'Leaderboard', 'dash.recentTx': 'Recent Transactions', 'dash.noData': 'No data yet. Be the first!', 'dash.noTx': 'No transactions yet.',
    'login.createAccount': 'Create Account', 'login.signin': 'Sign In', 'login.signupSub': 'Join the arena and start earning.', 'login.signinSub': 'Welcome back, player.',
    'login.username': 'Username (in-game)', 'login.email': 'Email', 'login.password': 'Password', 'login.fullName': 'Full Name', 'login.phone': 'Phone',
    'login.country': 'Country', 'login.city': 'City', 'login.dob': 'Date of Birth',
    'login.terms': 'I confirm I am over 18 and accept the rules and privacy policy.',
    'login.signupBtn': 'Sign Up', 'login.signinBtn': 'Sign In', 'login.wait': 'Please wait...',
    'login.haveAccount': 'Already have an account?', 'login.noAccount': "Don't have an account?", 'login.goSignin': 'Sign in', 'login.goSignup': 'Sign up',
    'login.success': 'Sign up successful! Saving your details...', 'login.successEmail': 'Sign up successful! Verify your email then sign in.', 'login.genericErr': 'An error occurred.',
    'login.errUsername': 'Username must be at least 3 characters.', 'login.errFullName': 'Full name is required.', 'login.errPhone': 'Enter a valid phone number.',
    'login.errCity': 'City is required.', 'login.errDob': 'Date of birth is required.', 'login.errDobValid': 'Enter a valid date of birth.', 'login.errAge': 'You must be at least 18 to register.', 'login.errTerms': 'You must accept the rules to continue.',
    'market.title': 'Skin Market', 'market.subtitle': 'Buy unique snake looks with your coins.', 'market.defaultSkin': 'Default Look', 'market.default': 'Default', 'market.free': 'Free',
    'market.equipped': 'Equipped', 'market.equip': 'Equip', 'market.buy': 'Buy', 'market.bought': 'purchased!', 'market.equippedMsg': 'equipped!', 'market.defaultEquipped': 'Default look equipped.',
    'market.rarityCommon': 'Common', 'market.rarityRare': 'Rare', 'market.rarityEpic': 'Epic', 'market.rarityLegendary': 'Legendary',
    'wallet.title': 'Wallet', 'wallet.gameCoin': 'Game Coins', 'wallet.realBalance': 'Real Balance',
    'wallet.tabConvert': 'Convert Coins', 'wallet.tabDeposit': 'Deposit', 'wallet.tabWithdraw': 'Withdraw',
    'wallet.coinToReal': 'Coins → Real $', 'wallet.realToCoin': 'Real $ → Coins', 'wallet.rate': 'Rate', 'wallet.min': 'Min',
    'wallet.coinToConvert': 'Coins to Convert', 'wallet.amountToConvert': 'Amount to Convert (USD)', 'wallet.youGet': "You'll get", 'wallet.convert': 'Convert',
    'wallet.depositInfo': 'Deposit crypto via CoinPayments. Your balance updates automatically once confirmed.', 'wallet.amountUsd': 'Amount (USD)', 'wallet.currency': 'Currency', 'wallet.createPayment': 'Create Payment',
    'wallet.sendExactly': 'Send exactly this amount to this address:', 'wallet.send': '', 'wallet.openCheckout': 'Open CoinPayments checkout →',
    'wallet.withdrawInfo': 'Withdraw your real balance as crypto. Requests are approved by an admin.', 'wallet.walletAddress': 'Wallet Address', 'wallet.pasteAddress': 'Paste address', 'wallet.requestWithdraw': 'Create Withdrawal Request',
    'wallet.withdrawRequests': 'Withdrawal Requests', 'wallet.txHistory': 'Transaction History', 'wallet.noTx': 'No transactions yet.',
    'wallet.convertedMsg': 'converted!', 'wallet.depositCreated': 'Payment address created. Your balance updates automatically once confirmed.', 'wallet.withdrawCreated': 'Your withdrawal request was received, awaiting admin approval.',
    'wallet.stPending': 'Pending', 'wallet.stCompleted': 'Completed', 'wallet.stRejected': 'Rejected', 'wallet.stProcessing': 'Processing', 'wallet.stCreated': 'Created', 'wallet.stCancelled': 'Cancelled', 'wallet.stUnconfigured': 'Unconfigured', 'wallet.stError': 'Error',
    'profile.title': 'My Profile', 'profile.coin': 'Coins', 'profile.balance': 'Balance', 'profile.games': 'Games', 'profile.personalInfo': 'Personal Info',
    'profile.username': 'Username', 'profile.fullName': 'Full Name', 'profile.phone': 'Phone', 'profile.dob': 'Date of Birth', 'profile.country': 'Country', 'profile.city': 'City',
    'profile.save': 'Save', 'profile.saving': 'Saving...', 'profile.saved': 'Your details have been updated.', 'profile.loading': 'Loading...',
    'landing.cta': 'Play Now', 'landing.ctaMarket': 'Browse Market', 'landing.signin': 'Sign In', 'landing.goPanel': 'Go to Dashboard',
  },
  de: {
    'nav.panel': 'Dashboard', 'nav.play': 'Spielen', 'nav.market': 'Markt', 'nav.wallet': 'Wallet', 'nav.profile': 'Profil', 'nav.admin': 'Admin', 'nav.logout': 'Abmelden',
    'game.arena': 'Arena', 'game.online': 'online', 'game.length': 'Länge', 'game.netFood': 'Netto-Futter', 'game.boostCost': 'Boost-Kosten',
    'game.cashout': 'Auszahlen', 'game.ranking': 'Rangliste', 'game.fullscreen': 'Vollbild', 'game.exitFullscreen': 'Vollbild beenden',
    'game.hintDesktop': 'Mit Maus steuern • Halten = Boost (kostet Gewinn)',
    'game.hintMobile': 'Mit Finger steuern • Rechte Taste = Boost', 'game.boostBtn': 'BOOST',
    'game.enterArena': 'Arena betreten', 'game.entryFee': 'Eintrittsgebühr',
    'game.coins': 'Coins', 'game.starting': 'Wird gestartet...', 'game.playFor': 'Spielen',
    'game.idleDesc1': 'Jedes Futter, das du isst', 'game.idleDesc2': 'fügt deinen Gewinn deinem Konto hinzu.', 'game.idleDesc3': 'Wenn du gegen eine andere Schlange oder die rote Wand stößt, sind alle Gewinne weg! Boosten kostet Gewinn.',
    'game.died': 'Du bist gestorben!', 'game.diedWall': 'Du hast die Wand getroffen!', 'game.diedSnake': 'Du hast eine Schlange getroffen!',
    'game.diedZeroed': 'Alle Gewinne dieser Runde wurden zurückgesetzt.', 'game.eaten': 'Futter gegessen', 'game.earned': 'Verdient',
    'game.cashedOut': 'Ausgezahlt!', 'game.cheatDetected': 'Verdächtige Aktivität erkannt, Gewinn angepasst.',
    'game.menu': 'Menü', 'game.replay': 'Nochmal spielen',
    'common.balance': 'Guthaben',
    'dash.welcome': 'Willkommen', 'dash.subtitle': 'Die Arena wartet. Wie groß wirst du heute?',
    'dash.gameCoin': 'Spielmünzen', 'dash.realBalance': 'Echtes Guthaben', 'dash.entryFee': 'Eintrittsgebühr', 'dash.perFood': 'Pro Futter',
    'dash.play': 'Spielen', 'dash.playDesc': 'Betritt die Arena, friss deine Gegner, verdiene Münzen.',
    'dash.market': 'Markt', 'dash.marketDesc': 'Kaufe neue Skins und Kostüme mit deinen Münzen.',
    'dash.wallet': 'Wallet', 'dash.walletDesc': 'Einzahlen, abheben, Münzen in echtes Guthaben umwandeln.',
    'dash.leaderboard': 'Rangliste', 'dash.recentTx': 'Letzte Transaktionen', 'dash.noData': 'Noch keine Daten. Sei der Erste!', 'dash.noTx': 'Noch keine Transaktionen.',
    'login.createAccount': 'Konto erstellen', 'login.signin': 'Anmelden', 'login.signupSub': 'Tritt der Arena bei und verdiene.', 'login.signinSub': 'Willkommen zurück, Spieler.',
    'login.username': 'Benutzername (im Spiel)', 'login.email': 'E-Mail', 'login.password': 'Passwort', 'login.fullName': 'Vollständiger Name', 'login.phone': 'Telefon',
    'login.country': 'Land', 'login.city': 'Stadt', 'login.dob': 'Geburtsdatum',
    'login.terms': 'Ich bestätige, dass ich über 18 bin und die Regeln und Datenschutzrichtlinie akzeptiere.',
    'login.signupBtn': 'Registrieren', 'login.signinBtn': 'Anmelden', 'login.wait': 'Bitte warten...',
    'login.haveAccount': 'Schon ein Konto?', 'login.noAccount': 'Noch kein Konto?', 'login.goSignin': 'Anmelden', 'login.goSignup': 'Registrieren',
    'login.success': 'Registrierung erfolgreich! Daten werden gespeichert...', 'login.successEmail': 'Registrierung erfolgreich! Bestätige deine E-Mail und melde dich an.', 'login.genericErr': 'Ein Fehler ist aufgetreten.',
    'login.errUsername': 'Benutzername muss mind. 3 Zeichen haben.', 'login.errFullName': 'Vollständiger Name erforderlich.', 'login.errPhone': 'Gültige Telefonnummer eingeben.',
    'login.errCity': 'Stadt erforderlich.', 'login.errDob': 'Geburtsdatum erforderlich.', 'login.errDobValid': 'Gültiges Geburtsdatum eingeben.', 'login.errAge': 'Du musst mind. 18 Jahre alt sein.', 'login.errTerms': 'Du musst die Regeln akzeptieren.',
    'market.title': 'Skin-Markt', 'market.subtitle': 'Kaufe einzigartige Schlangen-Looks mit deinen Münzen.', 'market.defaultSkin': 'Standard-Look', 'market.default': 'Standard', 'market.free': 'Kostenlos',
    'market.equipped': 'Ausgerüstet', 'market.equip': 'Ausrüsten', 'market.buy': 'Kaufen', 'market.bought': 'gekauft!', 'market.equippedMsg': 'ausgerüstet!', 'market.defaultEquipped': 'Standard-Look ausgerüstet.',
    'market.rarityCommon': 'Gewöhnlich', 'market.rarityRare': 'Selten', 'market.rarityEpic': 'Episch', 'market.rarityLegendary': 'Legendär',
    'wallet.title': 'Wallet', 'wallet.gameCoin': 'Spielmünzen', 'wallet.realBalance': 'Echtes Guthaben',
    'wallet.tabConvert': 'Münzen umwandeln', 'wallet.tabDeposit': 'Einzahlen', 'wallet.tabWithdraw': 'Abheben',
    'wallet.coinToReal': 'Münzen → Echt $', 'wallet.realToCoin': 'Echt $ → Münzen', 'wallet.rate': 'Kurs', 'wallet.min': 'Min',
    'wallet.coinToConvert': 'Umzuwandelnde Münzen', 'wallet.amountToConvert': 'Umzuwandelnder Betrag (USD)', 'wallet.youGet': 'Du erhältst', 'wallet.convert': 'Umwandeln',
    'wallet.depositInfo': 'Krypto über CoinPayments einzahlen. Dein Guthaben wird nach Bestätigung automatisch aktualisiert.', 'wallet.amountUsd': 'Betrag (USD)', 'wallet.currency': 'Währung', 'wallet.createPayment': 'Zahlung erstellen',
    'wallet.sendExactly': 'Sende genau diesen Betrag an diese Adresse:', 'wallet.send': '', 'wallet.openCheckout': 'CoinPayments-Checkout öffnen →',
    'wallet.withdrawInfo': 'Hebe dein echtes Guthaben als Krypto ab. Anfragen werden von einem Admin genehmigt.', 'wallet.walletAddress': 'Wallet-Adresse', 'wallet.pasteAddress': 'Adresse einfügen', 'wallet.requestWithdraw': 'Auszahlungsantrag erstellen',
    'wallet.withdrawRequests': 'Auszahlungsanträge', 'wallet.txHistory': 'Transaktionsverlauf', 'wallet.noTx': 'Noch keine Transaktionen.',
    'wallet.convertedMsg': 'umgewandelt!', 'wallet.depositCreated': 'Zahlungsadresse erstellt. Dein Guthaben wird nach Bestätigung automatisch aktualisiert.', 'wallet.withdrawCreated': 'Dein Auszahlungsantrag wurde empfangen, wartet auf Admin-Genehmigung.',
    'wallet.stPending': 'Ausstehend', 'wallet.stCompleted': 'Abgeschlossen', 'wallet.stRejected': 'Abgelehnt', 'wallet.stProcessing': 'In Bearbeitung', 'wallet.stCreated': 'Erstellt', 'wallet.stCancelled': 'Storniert', 'wallet.stUnconfigured': 'Nicht konfiguriert', 'wallet.stError': 'Fehler',
    'profile.title': 'Mein Profil', 'profile.coin': 'Münzen', 'profile.balance': 'Guthaben', 'profile.games': 'Spiele', 'profile.personalInfo': 'Persönliche Daten',
    'profile.username': 'Benutzername', 'profile.fullName': 'Vollständiger Name', 'profile.phone': 'Telefon', 'profile.dob': 'Geburtsdatum', 'profile.country': 'Land', 'profile.city': 'Stadt',
    'profile.save': 'Speichern', 'profile.saving': 'Wird gespeichert...', 'profile.saved': 'Deine Daten wurden aktualisiert.', 'profile.loading': 'Wird geladen...',
    'landing.cta': 'Jetzt spielen', 'landing.ctaMarket': 'Markt ansehen', 'landing.signin': 'Anmelden', 'landing.goPanel': 'Zum Dashboard',
  },
  ru: {
    'nav.panel': 'Панель', 'nav.play': 'Играть', 'nav.market': 'Магазин', 'nav.wallet': 'Кошелёк', 'nav.profile': 'Профиль', 'nav.admin': 'Админ', 'nav.logout': 'Выход',
    'game.arena': 'Арена', 'game.online': 'онлайн', 'game.length': 'Длина', 'game.netFood': 'Чистая еда', 'game.boostCost': 'Цена ускорения',
    'game.cashout': 'Забрать выигрыш', 'game.ranking': 'Рейтинг', 'game.fullscreen': 'Полный экран', 'game.exitFullscreen': 'Выйти из полного экрана',
    'game.hintDesktop': 'Управление мышью • Удержание = ускорение (тратит выигрыш)',
    'game.hintMobile': 'Управление пальцем • Правая кнопка = ускорение', 'game.boostBtn': 'УСКОРЕНИЕ',
    'game.enterArena': 'Войти на арену', 'game.entryFee': 'Плата за вход',
    'game.coins': 'монет', 'game.starting': 'Запуск...', 'game.playFor': 'Играть',
    'game.idleDesc1': 'Каждая съеденная еда', 'game.idleDesc2': 'добавит ваш выигрыш на счёт.', 'game.idleDesc3': 'Если врежетесь в другую змею или красную стену — весь выигрыш сгорит! Ускорение тратит выигрыш.',
    'game.died': 'Вы погибли!', 'game.diedWall': 'Вы врезались в стену!', 'game.diedSnake': 'Вы врезались в змею!',
    'game.diedZeroed': 'Весь выигрыш за этот раунд обнулён.', 'game.eaten': 'Съедено еды', 'game.earned': 'Заработано',
    'game.cashedOut': 'Выигрыш получен!', 'game.cheatDetected': 'Обнаружена подозрительная активность, выигрыш скорректирован.',
    'game.menu': 'Меню', 'game.replay': 'Играть снова',
    'common.balance': 'Баланс',
    'dash.welcome': 'Добро пожаловать', 'dash.subtitle': 'Арена ждёт. Насколько ты вырастешь сегодня?',
    'dash.gameCoin': 'Игровые монеты', 'dash.realBalance': 'Реальный баланс', 'dash.entryFee': 'Плата за вход', 'dash.perFood': 'За еду',
    'dash.play': 'Играть', 'dash.playDesc': 'Войди на арену, ешь соперников, зарабатывай монеты.',
    'dash.market': 'Магазин', 'dash.marketDesc': 'Покупай новые скины и костюмы за монеты.',
    'dash.wallet': 'Кошелёк', 'dash.walletDesc': 'Пополняй, выводи, конвертируй монеты в реальный баланс.',
    'dash.leaderboard': 'Таблица лидеров', 'dash.recentTx': 'Последние операции', 'dash.noData': 'Пока нет данных. Будь первым!', 'dash.noTx': 'Пока нет операций.',
    'login.createAccount': 'Создать аккаунт', 'login.signin': 'Войти', 'login.signupSub': 'Присоединяйся к арене и зарабатывай.', 'login.signinSub': 'С возвращением, игрок.',
    'login.username': 'Имя пользователя (в игре)', 'login.email': 'Эл. почта', 'login.password': 'Пароль', 'login.fullName': 'Полное имя', 'login.phone': 'Телефон',
    'login.country': 'Страна', 'login.city': 'Город', 'login.dob': 'Дата рождения',
    'login.terms': 'Подтверждаю, что мне есть 18 лет, и принимаю правила и политику конфиденциальности.',
    'login.signupBtn': 'Регистрация', 'login.signinBtn': 'Войти', 'login.wait': 'Подождите...',
    'login.haveAccount': 'Уже есть аккаунт?', 'login.noAccount': 'Нет аккаунта?', 'login.goSignin': 'Войти', 'login.goSignup': 'Регистрация',
    'login.success': 'Регистрация успешна! Сохраняем данные...', 'login.successEmail': 'Регистрация успешна! Подтвердите почту и войдите.', 'login.genericErr': 'Произошла ошибка.',
    'login.errUsername': 'Имя должно быть не короче 3 символов.', 'login.errFullName': 'Укажите полное имя.', 'login.errPhone': 'Введите корректный телефон.',
    'login.errCity': 'Укажите город.', 'login.errDob': 'Укажите дату рождения.', 'login.errDobValid': 'Введите корректную дату рождения.', 'login.errAge': 'Регистрация только с 18 лет.', 'login.errTerms': 'Примите правила для продолжения.',
    'market.title': 'Магазин скинов', 'market.subtitle': 'Покупай уникальные образы змеи за монеты.', 'market.defaultSkin': 'Стандартный вид', 'market.default': 'По умолчанию', 'market.free': 'Бесплатно',
    'market.equipped': 'Надето', 'market.equip': 'Надеть', 'market.buy': 'Купить', 'market.bought': 'куплено!', 'market.equippedMsg': 'надето!', 'market.defaultEquipped': 'Стандартный вид надет.',
    'market.rarityCommon': 'Обычный', 'market.rarityRare': 'Редкий', 'market.rarityEpic': 'Эпический', 'market.rarityLegendary': 'Легендарный',
    'wallet.title': 'Кошелёк', 'wallet.gameCoin': 'Игровые монеты', 'wallet.realBalance': 'Реальный баланс',
    'wallet.tabConvert': 'Конвертация', 'wallet.tabDeposit': 'Пополнить', 'wallet.tabWithdraw': 'Вывести',
    'wallet.coinToReal': 'Монеты → Реал $', 'wallet.realToCoin': 'Реал $ → Монеты', 'wallet.rate': 'Курс', 'wallet.min': 'Мин',
    'wallet.coinToConvert': 'Монеты для конвертации', 'wallet.amountToConvert': 'Сумма для конвертации (USD)', 'wallet.youGet': 'Вы получите', 'wallet.convert': 'Конвертировать',
    'wallet.depositInfo': 'Пополняйте крипто через CoinPayments. Баланс обновится автоматически после подтверждения.', 'wallet.amountUsd': 'Сумма (USD)', 'wallet.currency': 'Валюта', 'wallet.createPayment': 'Создать платёж',
    'wallet.sendExactly': 'Отправьте ровно эту сумму на адрес:', 'wallet.send': '', 'wallet.openCheckout': 'Открыть оплату CoinPayments →',
    'wallet.withdrawInfo': 'Выводите реальный баланс в крипто. Заявки одобряет администратор.', 'wallet.walletAddress': 'Адрес кошелька', 'wallet.pasteAddress': 'Вставьте адрес', 'wallet.requestWithdraw': 'Создать заявку на вывод',
    'wallet.withdrawRequests': 'Заявки на вывод', 'wallet.txHistory': 'История операций', 'wallet.noTx': 'Пока нет операций.',
    'wallet.convertedMsg': 'сконвертировано!', 'wallet.depositCreated': 'Адрес для оплаты создан. Баланс обновится автоматически после подтверждения.', 'wallet.withdrawCreated': 'Заявка на вывод принята, ожидает одобрения администратора.',
    'wallet.stPending': 'В ожидании', 'wallet.stCompleted': 'Завершено', 'wallet.stRejected': 'Отклонено', 'wallet.stProcessing': 'Обработка', 'wallet.stCreated': 'Создано', 'wallet.stCancelled': 'Отменено', 'wallet.stUnconfigured': 'Не настроено', 'wallet.stError': 'Ошибка',
    'profile.title': 'Мой профиль', 'profile.coin': 'Монеты', 'profile.balance': 'Баланс', 'profile.games': 'Игры', 'profile.personalInfo': 'Личные данные',
    'profile.username': 'Имя пользователя', 'profile.fullName': 'Полное имя', 'profile.phone': 'Телефон', 'profile.dob': 'Дата рождения', 'profile.country': 'Страна', 'profile.city': 'Город',
    'profile.save': 'Сохранить', 'profile.saving': 'Сохранение...', 'profile.saved': 'Ваши данные обновлены.', 'profile.loading': 'Загрузка...',
    'landing.cta': 'Играть', 'landing.ctaMarket': 'В магазин', 'landing.signin': 'Войти', 'landing.goPanel': 'В панель',
  },
};

const I18nContext = createContext({ lang: 'tr', setLang: () => {}, t: (k) => k });

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null;
    if (saved && LANGS[saved]) return saved;
    const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : 'tr';
    return LANGS[nav] ? nav : 'tr';
  });

  const setLang = useCallback((l) => {
    if (!LANGS[l]) return;
    setLangState(l);
    try { localStorage.setItem('lang', l); } catch {}
  }, []);

  useEffect(() => { if (typeof document !== 'undefined') document.documentElement.lang = lang; }, [lang]);

  const t = useCallback((key) => {
    return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.tr[key] || key;
  }, [lang]);

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
