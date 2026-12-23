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
