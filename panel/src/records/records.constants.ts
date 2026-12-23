export const RECORD_STATUS = {
  queued: 'QUEUED',
  completed: 'COMPLETED',
  failed: 'FAILED',
} as const;

export const STATUS_TEXT = {
  QUEUED: 'Sırada',
  COMPLETED: 'İncelendi',
  FAILED: 'İncelenemedi',
} as const;

export const STATUS_CLASS = {
  QUEUED: 'state-waiting',
  COMPLETED: 'state-done',
  FAILED: 'state-failed',
} as const;

export const RECORDS_PATH = '/api/verifications';
export const FILE_NAME_QUERY = 'fileName';
export const RECORDS_QUERY_KEY = ['records'];
export const POLL_INTERVAL_MS = 3000;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const PDF_CONTENT_TYPE = 'application/pdf';
export const UNAUTHORIZED_STATUS = 401;
export const BYTES_PER_KIBIBYTE = 1024;
export const LOCALE = 'tr-TR';
export const SIZE_UNITS = { kilo: 'KB', mega: 'MB' } as const;
export const SIZE_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 1 };
export const DATE_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };

export const RECORDS_TEXT = {
  heading: 'Kayıtlarım',
  fileLabel: 'PDF dosyası',
  fileHint: 'En fazla 10 MiB. Dosya saklanmaz; yalnızca özeti, boyutu ve sonucu tutulur.',
  upload: 'PDF yükle',
  newCheck: 'Belge incele',
  dropHere: 'PDF dosyasını buraya bırakın ya da',
  choose: 'Dosya seç',
  oneFile: 'Tek bir dosya bırakın.',
  uploading: 'Yükleniyor…',
  loading: 'Kayıtlar yükleniyor…',
  empty: 'Henüz kaydınız yok.',
  file: 'Dosya',
  size: 'Boyut',
  date: 'Tarih',
  state: 'Durum',
  chooseFile: 'Bir PDF dosyası seçin.',
  tooLarge: 'Dosya 10 MiB sınırından büyük.',
  listFailed: 'Kayıtlar alınamadı. Sunucunun çalıştığını kontrol edin.',
  uploadFailed: 'Dosya yüklenemedi. Sunucunun çalıştığını kontrol edip yeniden deneyin.',
} as const;

export const LIST_FAILURES: Readonly<Record<number, string>> = {
  429: 'Çok fazla istek gönderdiniz. Bir dakika sonra yeniden deneyin.',
};

export const UPLOAD_FAILURES: Readonly<Record<number, string>> = {
  400: 'Dosya kabul edilmedi. PDF olduğundan emin olun.',
  413: 'Dosya 10 MiB sınırından büyük.',
  415: 'Dosya kabul edilmedi. PDF olduğundan emin olun.',
  429: 'Çok fazla istek gönderdiniz. Bir dakika sonra yeniden deneyin.',
  503: 'Kuyruk şu anda kullanılamıyor. Daha sonra yeniden deneyin.',
};

export const HOME_ROUTE = '/';
export const DETAIL_ROUTE = '/records/:id';
export const DETAIL_PREFIX = '/records/';
export const ANY_ROUTE = '*';

export const CHECK_NAMES = [
  'algorithmsAccepted',
  'byteRangeCoversDocument',
  'messageDigestMatches',
  'signatureIsValid',
  'signingCertificateIsBound',
] as const;

export const CHECK_TEXT = {
  algorithmsAccepted: 'Algoritmalar kabul edilebilir',
  byteRangeCoversDocument: 'İmza belgenin tamamını kapsıyor',
  messageDigestMatches: 'Belge özeti eşleşiyor',
  signatureIsValid: 'İmza matematiksel olarak doğru',
  signingCertificateIsBound: 'Sertifika imzaya bağlı',
} as const;

export const TIMESTAMP_TEXT = {
  none: 'Yok',
  'present-not-checked': 'Var, kontrol edilmedi',
} as const;

export const DETAIL_TEXT = {
  back: 'Kayıtlarım',
  loading: 'Kayıt yükleniyor…',
  queued: 'Sırada: inceleme henüz bitmedi.',
  failed: 'İncelenemedi: dosyada okunabilir bir imza bulunamadı ya da inceleme tamamlanamadı.',
  valid: 'İmza geçerli: belge imzalandığından beri değişmemiş',
  invalid: 'İmza geçersiz: aşağıdaki denetimlerden biri geçmedi',
  selfSigned: 'Sertifika kendinden imzalı. İmzalayanın kimliği doğrulanmadı.',
  chainNotChecked: 'Sertifika zinciri kontrol edilmedi. İmzalayanın kimliği doğrulanmadı.',
  revocation: 'İptal durumu kontrol edilmedi.',
  checks: 'Denetimler',
  passed: 'Geçti',
  notPassed: 'Geçmedi',
  certificate: 'Sertifika ve imza',
  subject: 'Sertifikadaki ad (doğrulanmadı)',
  issuer: 'Veren',
  serialNumber: 'Seri no',
  validity: 'Geçerlilik',
  signingTime: 'İmza zamanı',
  claimed: 'İmzalayanın beyanı',
  timestamp: 'Zaman damgası',
  missing: 'Bu kayıtta yok',
  notFound: 'Böyle bir kaydınız yok.',
  loadFailed: 'Kayıt alınamadı. Sunucunun çalıştığını kontrol edin.',
} as const;

export const DETAIL_FAILURES: Readonly<Record<number, string>> = {
  400: DETAIL_TEXT.notFound,
  404: DETAIL_TEXT.notFound,
  429: 'Çok fazla istek gönderdiniz. Bir dakika sonra yeniden deneyin.',
};

export const NO_TIMESTAMP = 'none';
export const HASH_LABEL = 'SHA-256 ';
export const SEPARATORS = { item: ' · ', range: ' – ' } as const;
export const VERDICT_CLASS = {
  valid: 'verdict verdict-valid',
  invalid: 'verdict verdict-invalid',
} as const;
export const CHECK_CLASS = { passed: 'state-passed', failed: 'state-failed' } as const;
export const TIMESTAMP_CLASS = 'state-waiting';
export const NO_ID = '';
export const QUERY_ERROR = 'error';

export const PERIOD_TEXT = {
  within: 'Sertifika bugün süresi içinde.',
  expired: 'Sertifikanın süresi dolmuş. İmza atıldığında geçerli olup olmadığı kanıtlanmadı.',
  notYetValid: 'Sertifikanın geçerlilik süresi henüz başlamamış.',
} as const;
export const PERIOD_CLASS = {
  within: 'period',
  expired: 'period period-warning',
  notYetValid: 'period period-warning',
} as const;
export const PERIOD = { within: 'within', expired: 'expired', notYetValid: 'notYetValid' } as const;
export const PAGE_DRAG_EVENTS = ['dragover', 'drop'] as const;
export const DROP_CLASS = { idle: 'drop', over: 'drop drop-over' } as const;
