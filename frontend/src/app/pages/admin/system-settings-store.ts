/** ค่าตั้งค่าระบบ (prototype) — เก็บ localStorage */

export type SystemSettings = {
  general: {
    appNameTh: string;
    appNameEn: string;
    timezone: string;
    locale: string;
    maintenance: boolean;
    supportEmail: string;
    supportPhone: string;
  };
  s3: {
    endpoint: string;
    region: string;
    bucket: string;
    accessKey: string;
    secretKey: string;
    publicBaseUrl: string;
    forcePathStyle: boolean;
  };
  smtp: {
    host: string;
    port: string;
    username: string;
    password: string;
    fromName: string;
    fromEmail: string;
    useTls: boolean;
  };
  integrations: {
    eOfficeBaseUrl: string;
    eOfficeApiKey: string;
    thaiTrBaseUrl: string;
    eTrBaseUrl: string;
    timeoutSec: string;
  };
  security: {
    sessionMinutes: string;
    maxLoginAttempts: string;
    lockMinutes: string;
    passwordMinLength: string;
    requireOtp: boolean;
    trustDeviceDays: string;
  };
  notify: {
    mailEnabled: boolean;
    smsEnabled: boolean;
    lineEnabled: boolean;
    alertOnLoginFail: boolean;
    alertOnIntegrateFail: boolean;
  };
  logging: {
    retainDays: string;
    integrateRetainDays: string;
    maskSecrets: boolean;
    captureBodies: boolean;
  };
};

const storageKey = 'dft-system-settings-v1';

export const defaultSystemSettings: SystemSettings = {
  general: {
    appNameTh: 'ระบบมาตรการปกป้องและตอบโต้ทางการค้า (DTF)',
    appNameEn: 'DFT Trade Remedy System',
    timezone: 'Asia/Bangkok',
    locale: 'th-TH',
    maintenance: false,
    supportEmail: 'support@dft.go.th',
    supportPhone: '02-547-5000',
  },
  s3: {
    endpoint: 'https://s3.ap-southeast-1.amazonaws.com',
    region: 'ap-southeast-1',
    bucket: 'dft-prototype',
    accessKey: '',
    secretKey: '',
    publicBaseUrl: '',
    forcePathStyle: false,
  },
  smtp: {
    host: 'smtp.dft.go.th',
    port: '587',
    username: '',
    password: '',
    fromName: 'DTF System',
    fromEmail: 'noreply@dft.go.th',
    useTls: true,
  },
  integrations: {
    eOfficeBaseUrl: 'https://eoffice.dft.go.th/api/v1',
    eOfficeApiKey: '',
    thaiTrBaseUrl: 'https://thaitr.dft.go.th/api/v1',
    eTrBaseUrl: 'https://etr.dft.go.th/api/v1',
    timeoutSec: '30',
  },
  security: {
    sessionMinutes: '60',
    maxLoginAttempts: '5',
    lockMinutes: '15',
    passwordMinLength: '8',
    requireOtp: true,
    trustDeviceDays: '30',
  },
  notify: {
    mailEnabled: true,
    smsEnabled: false,
    lineEnabled: false,
    alertOnLoginFail: true,
    alertOnIntegrateFail: true,
  },
  logging: {
    retainDays: '90',
    integrateRetainDays: '30',
    maskSecrets: true,
    captureBodies: true,
  },
};

export function readSystemSettings(): SystemSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || 'null') as Partial<SystemSettings> | null;
    if (!raw) return structuredClone(defaultSystemSettings);
    return {
      general: { ...defaultSystemSettings.general, ...raw.general },
      s3: { ...defaultSystemSettings.s3, ...raw.s3 },
      smtp: { ...defaultSystemSettings.smtp, ...raw.smtp },
      integrations: { ...defaultSystemSettings.integrations, ...raw.integrations },
      security: { ...defaultSystemSettings.security, ...raw.security },
      notify: { ...defaultSystemSettings.notify, ...raw.notify },
      logging: { ...defaultSystemSettings.logging, ...raw.logging },
    };
  } catch {
    return structuredClone(defaultSystemSettings);
  }
}

export function writeSystemSettings(value: SystemSettings): void {
  localStorage.setItem(storageKey, JSON.stringify(value));
}

export function resetSystemSettings(): SystemSettings {
  const next = structuredClone(defaultSystemSettings);
  writeSystemSettings(next);
  return next;
}
