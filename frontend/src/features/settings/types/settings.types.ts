export interface ICenterSettings {
  _id?: string;
  centerName: string;
  slogan: string;
  phone: string;
  email: string;
  address: string;
  academicPolicy: {
    minimumPassingScore: number;
    maxMemorizationMistakesAllowed: number;
    maxTajweedMistakesAllowed: number;
    consecutiveFailsAlertThreshold: number;
    absenceAlertThreshold: number;
  };
  aiSettings: {
    modelName: string;
    enableAdaptivePlans: boolean;
    enableMonthlyReports: boolean;
  };
  studentPinSettings: {
    pinLength: number;
    maxAttempts: number;
  };
  updatedAt?: string;
}

export interface AiTestResult {
  status: 'CONNECTED' | 'DISCONNECTED';
  model: string;
  latencyMs: number;
  reply: string;
}
