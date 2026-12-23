export const APP_TEXT = {
  title: 'İmza doğrulama',
  points: [
    'Belge imzadan sonra değişmiş mi',
    'İmza matematiksel olarak doğru mu',
    'Sertifikada ne yazıyor',
  ],
  intro: 'İmzalı bir PDF yükleyin; imzadan sonra değişip değişmediğini görün.',
  notice:
    'Test hizmetidir. Nitelikli elektronik imza doğrulaması değildir ve hukuki görüş yerine geçmez.',
  sessionExpired: 'Oturumunuz sona erdi. Yeniden giriş yapın.',
} as const;

export const ROOT_ELEMENT_ID = 'root';
export const MISSING_ROOT_MESSAGE = 'The page has no root element.';
