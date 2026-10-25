/**
 * Quran Data Constants for Backend Validation and Progress Computation.
 */

export const QURAN_TOTAL_JUZ = 30;
export const QURAN_TOTAL_SURAHS = 114;

export interface QuranSurahMeta {
  number: number;
  name: string;
  englishName: string;
  totalAyahs: number;
  juzStart: number;
}

export const QURAN_SURAHS: QuranSurahMeta[] = [
  { number: 1, name: 'الفاتحة', englishName: 'Al-Faatiha', totalAyahs: 7, juzStart: 1 },
  { number: 2, name: 'البقرة', englishName: 'Al-Baqara', totalAyahs: 286, juzStart: 1 },
  { number: 3, name: 'آل عمران', englishName: 'Aal-i-Imraan', totalAyahs: 200, juzStart: 3 },
  { number: 4, name: 'النساء', englishName: 'An-Nisaa', totalAyahs: 176, juzStart: 4 },
  { number: 5, name: 'المائدة', englishName: 'Al-Maaida', totalAyahs: 120, juzStart: 6 },
  { number: 6, name: 'الأنعام', englishName: 'Al-An\'aam', totalAyahs: 165, juzStart: 7 },
  { number: 7, name: 'الأعراف', englishName: 'Al-A\'raaf', totalAyahs: 206, juzStart: 8 },
  { number: 8, name: 'الأنفال', englishName: 'Al-Anfaal', totalAyahs: 75, juzStart: 9 },
  { number: 9, name: 'التوبة', englishName: 'At-Tawba', totalAyahs: 129, juzStart: 10 },
  { number: 10, name: 'يونس', englishName: 'Yunus', totalAyahs: 109, juzStart: 11 },
  { number: 11, name: 'هود', englishName: 'Hud', totalAyahs: 123, juzStart: 11 },
  { number: 12, name: 'يوسف', englishName: 'Yusuf', totalAyahs: 111, juzStart: 12 },
  { number: 13, name: 'الرعد', englishName: 'Ar-Ra\'d', totalAyahs: 43, juzStart: 13 },
  { number: 14, name: 'إبراهيم', englishName: 'Ibrahim', totalAyahs: 52, juzStart: 13 },
  { number: 15, name: 'الحجر', englishName: 'Al-Hijr', totalAyahs: 99, juzStart: 14 },
  { number: 16, name: 'النحل', englishName: 'An-Nahl', totalAyahs: 128, juzStart: 14 },
  { number: 17, name: 'الإسراء', englishName: 'Al-Israa', totalAyahs: 111, juzStart: 15 },
  { number: 18, name: 'الكهف', englishName: 'Al-Kahf', totalAyahs: 110, juzStart: 15 },
  { number: 19, name: 'مريم', englishName: 'Maryam', totalAyahs: 98, juzStart: 16 },
  { number: 20, name: 'طه', englishName: 'Taa-Haa', totalAyahs: 135, juzStart: 16 },
  { number: 21, name: 'الأنبياء', englishName: 'Al-Anbiyaa', totalAyahs: 112, juzStart: 17 },
  { number: 22, name: 'الحج', englishName: 'Al-Hajj', totalAyahs: 78, juzStart: 17 },
  { number: 23, name: 'المؤمنون', englishName: 'Al-Muminoon', totalAyahs: 118, juzStart: 18 },
  { number: 24, name: 'النور', englishName: 'An-Noor', totalAyahs: 64, juzStart: 18 },
  { number: 25, name: 'الفرقان', englishName: 'Al-Furqaan', totalAyahs: 77, juzStart: 18 },
  { number: 26, name: 'الشعراء', englishName: 'Ash-Shu\'araa', totalAyahs: 227, juzStart: 19 },
  { number: 27, name: 'النمل', englishName: 'An-Naml', totalAyahs: 93, juzStart: 19 },
  { number: 28, name: 'القصص', englishName: 'Al-Qasas', totalAyahs: 88, juzStart: 20 },
  { number: 29, name: 'العنكبوت', englishName: 'Al-Ankaboot', totalAyahs: 69, juzStart: 20 },
  { number: 30, name: 'الروم', englishName: 'Ar-Room', totalAyahs: 60, juzStart: 21 },
  { number: 31, name: 'لقمان', englishName: 'Luqman', totalAyahs: 34, juzStart: 21 },
  { number: 32, name: 'السجدة', englishName: 'As-Sajda', totalAyahs: 30, juzStart: 21 },
  { number: 33, name: 'الأحزاب', englishName: 'Al-Ahzaab', totalAyahs: 73, juzStart: 21 },
  { number: 34, name: 'سبأ', englishName: 'Saba', totalAyahs: 54, juzStart: 22 },
  { number: 35, name: 'فاطر', englishName: 'Faatir', totalAyahs: 45, juzStart: 22 },
  { number: 36, name: 'يس', englishName: 'Yaseen', totalAyahs: 83, juzStart: 22 },
  { number: 37, name: 'الصافات', englishName: 'As-Saaffaat', totalAyahs: 182, juzStart: 23 },
  { number: 38, name: 'ص', englishName: 'Saad', totalAyahs: 88, juzStart: 23 },
  { number: 39, name: 'الزمر', englishName: 'Az-Zumar', totalAyahs: 75, juzStart: 23 },
  { number: 40, name: 'غافر', englishName: 'Ghafir', totalAyahs: 85, juzStart: 24 },
  { number: 41, name: 'فصلت', englishName: 'Fussilat', totalAyahs: 54, juzStart: 24 },
  { number: 42, name: 'الشورى', englishName: 'Ash-Shura', totalAyahs: 53, juzStart: 25 },
  { number: 43, name: 'الزخرف', englishName: 'Az-Zukhruf', totalAyahs: 89, juzStart: 25 },
  { number: 44, name: 'الدخان', englishName: 'Ad-Dukhaan', totalAyahs: 59, juzStart: 25 },
  { number: 45, name: 'الجاثية', englishName: 'Al-Jaathiya', totalAyahs: 37, juzStart: 25 },
  { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaaf', totalAyahs: 35, juzStart: 26 },
  { number: 47, name: 'محمد', englishName: 'Muhammad', totalAyahs: 38, juzStart: 26 },
  { number: 48, name: 'الفتح', englishName: 'Al-Fath', totalAyahs: 29, juzStart: 26 },
  { number: 49, name: 'الحجرات', englishName: 'Al-Hujuraat', totalAyahs: 18, juzStart: 26 },
  { number: 50, name: 'ق', englishName: 'Qaaf', totalAyahs: 45, juzStart: 26 },
  { number: 51, name: 'الذاريات', englishName: 'Adh-Dhaariyat', totalAyahs: 60, juzStart: 26 },
  { number: 52, name: 'الطور', englishName: 'At-Toor', totalAyahs: 49, juzStart: 27 },
  { number: 53, name: 'النجم', englishName: 'An-Najm', totalAyahs: 62, juzStart: 27 },
  { number: 54, name: 'القمر', englishName: 'Al-Qamar', totalAyahs: 55, juzStart: 27 },
  { number: 55, name: 'الرحمن', englishName: 'Ar-Rahmaan', totalAyahs: 78, juzStart: 27 },
  { number: 56, name: 'الواقعة', englishName: 'Al-Waaqia', totalAyahs: 96, juzStart: 27 },
  { number: 57, name: 'الحديد', englishName: 'Al-Hadid', totalAyahs: 29, juzStart: 27 },
  { number: 58, name: 'المجادلة', englishName: 'Al-Mujaadila', totalAyahs: 22, juzStart: 28 },
  { number: 59, name: 'الحشر', englishName: 'Al-Hashr', totalAyahs: 24, juzStart: 28 },
  { number: 60, name: 'الممتحنة', englishName: 'Al-Mumtahana', totalAyahs: 13, juzStart: 28 },
  { number: 61, name: 'الصف', englishName: 'As-Saff', totalAyahs: 14, juzStart: 28 },
  { number: 62, name: 'الجمعة', englishName: 'Al-Jumu\'a', totalAyahs: 11, juzStart: 28 },
  { number: 63, name: 'المنافقون', englishName: 'Al-Munaafiqoon', totalAyahs: 11, juzStart: 28 },
  { number: 64, name: 'التغابن', englishName: 'At-Taghaabun', totalAyahs: 18, juzStart: 28 },
  { number: 65, name: 'الطلاق', englishName: 'At-Talaaq', totalAyahs: 12, juzStart: 28 },
  { number: 66, name: 'التحريم', englishName: 'At-Tahrim', totalAyahs: 12, juzStart: 28 },
  { number: 67, name: 'الملك', englishName: 'Al-Mulk', totalAyahs: 30, juzStart: 29 },
  { number: 68, name: 'القلم', englishName: 'Al-Qalam', totalAyahs: 52, juzStart: 29 },
  { number: 69, name: 'الحاقة', englishName: 'Al-Haaqqa', totalAyahs: 52, juzStart: 29 },
  { number: 70, name: 'المعارج', englishName: 'Al-Ma\'aarij', totalAyahs: 44, juzStart: 29 },
  { number: 71, name: 'نوح', englishName: 'Nooh', totalAyahs: 28, juzStart: 29 },
  { number: 72, name: 'الجن', englishName: 'Al-Jinn', totalAyahs: 28, juzStart: 29 },
  { number: 73, name: 'المزمل', englishName: 'Al-Muzzammil', totalAyahs: 20, juzStart: 29 },
  { number: 74, name: 'المدثر', englishName: 'Al-Muddathir', totalAyahs: 56, juzStart: 29 },
  { number: 75, name: 'القيامة', englishName: 'Al-Qiyaama', totalAyahs: 40, juzStart: 29 },
  { number: 76, name: 'الإنسان', englishName: 'Al-Insaan', totalAyahs: 31, juzStart: 29 },
  { number: 77, name: 'المرسلات', englishName: 'Al-Mursalaat', totalAyahs: 50, juzStart: 29 },
  { number: 78, name: 'النبأ', englishName: 'An-Naba', totalAyahs: 40, juzStart: 30 },
  { number: 79, name: 'النازعات', englishName: 'An-Naazi\'aat', totalAyahs: 46, juzStart: 30 },
  { number: 80, name: 'عبس', englishName: 'Abasa', totalAyahs: 42, juzStart: 30 },
  { number: 81, name: 'التكوير', englishName: 'At-Takwir', totalAyahs: 29, juzStart: 30 },
  { number: 82, name: 'الانفطار', englishName: 'Al-Infitaar', totalAyahs: 19, juzStart: 30 },
  { number: 83, name: 'المطففين', englishName: 'Al-Mutaffifin', totalAyahs: 36, juzStart: 30 },
  { number: 84, name: 'الانشقاق', englishName: 'Al-Inshiqaaq', totalAyahs: 25, juzStart: 30 },
  { number: 85, name: 'البروج', englishName: 'Al-Burooj', totalAyahs: 22, juzStart: 30 },
  { number: 86, name: 'الطارق', englishName: 'At-Taariq', totalAyahs: 17, juzStart: 30 },
  { number: 87, name: 'الأعلى', englishName: 'Al-A\'laa', totalAyahs: 19, juzStart: 30 },
  { number: 88, name: 'الغاشية', englishName: 'Al-Ghaashiya', totalAyahs: 26, juzStart: 30 },
  { number: 89, name: 'الفجر', englishName: 'Al-Fajr', totalAyahs: 30, juzStart: 30 },
  { number: 90, name: 'البلد', englishName: 'Al-Balad', totalAyahs: 20, juzStart: 30 },
  { number: 91, name: 'الشمس', englishName: 'Ash-Shams', totalAyahs: 15, juzStart: 30 },
  { number: 92, name: 'الليل', englishName: 'Al-Lail', totalAyahs: 21, juzStart: 30 },
  { number: 93, name: 'الضحى', englishName: 'Ad-Dhuhaa', totalAyahs: 11, juzStart: 30 },
  { number: 94, name: 'الشرح', englishName: 'Ash-Sharh', totalAyahs: 8, juzStart: 30 },
  { number: 95, name: 'التين', englishName: 'At-Teen', totalAyahs: 8, juzStart: 30 },
  { number: 96, name: 'العلق', englishName: 'Al-Alaq', totalAyahs: 19, juzStart: 30 },
  { number: 97, name: 'القدر', englishName: 'Al-Qadr', totalAyahs: 5, juzStart: 30 },
  { number: 98, name: 'البينة', englishName: 'Al-Bayyina', totalAyahs: 8, juzStart: 30 },
  { number: 99, name: 'الزلزلة', englishName: 'Az-Zalzala', totalAyahs: 8, juzStart: 30 },
  { number: 100, name: 'العاديات', englishName: 'Al-Aadiyaat', totalAyahs: 11, juzStart: 30 },
  { number: 101, name: 'القارعة', englishName: 'Al-Qaari\'a', totalAyahs: 11, juzStart: 30 },
  { number: 102, name: 'التكاثر', englishName: 'At-Takaathur', totalAyahs: 8, juzStart: 30 },
  { number: 103, name: 'العصر', englishName: 'Al-Asr', totalAyahs: 3, juzStart: 30 },
  { number: 104, name: 'الهمزة', englishName: 'Al-Humaza', totalAyahs: 9, juzStart: 30 },
  { number: 105, name: 'الفيل', englishName: 'Al-Feel', totalAyahs: 5, juzStart: 30 },
  { number: 106, name: 'قريش', englishName: 'Quraish', totalAyahs: 4, juzStart: 30 },
  { number: 107, name: 'الماعون', englishName: 'Al-Maa\'oon', totalAyahs: 7, juzStart: 30 },
  { number: 108, name: 'الكوثر', englishName: 'Al-Kawthar', totalAyahs: 3, juzStart: 30 },
  { number: 109, name: 'الكافرون', englishName: 'Al-Kaafiroon', totalAyahs: 6, juzStart: 30 },
  { number: 110, name: 'النصر', englishName: 'An-Nasr', totalAyahs: 3, juzStart: 30 },
  { number: 111, name: 'المسد', englishName: 'Al-Masad', totalAyahs: 5, juzStart: 30 },
  { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlaas', totalAyahs: 4, juzStart: 30 },
  { number: 113, name: 'الفلق', englishName: 'Al-Falaq', totalAyahs: 5, juzStart: 30 },
  { number: 114, name: 'الناس', englishName: 'An-Naas', totalAyahs: 6, juzStart: 30 },
];

export const getSurahByNameOrNumber = (identifier: string | number): QuranSurahMeta | undefined => {
  if (typeof identifier === 'number') {
    return QURAN_SURAHS.find((s) => s.number === identifier);
  }
  const clean = identifier.replace(/^(سورة\s*)/, '').trim();
  return QURAN_SURAHS.find((s) => s.name === clean || s.name === identifier || s.number.toString() === identifier);
};

export const ARABIC_JUZ_NAMES: Record<number, string> = {
  1: 'الجزء الأول (الم)',
  2: 'الجزء الثاني (سيقول)',
  3: 'الجزء الثالث (تلك الرسل)',
  4: 'الجزء الرابع (لن تنالوا)',
  5: 'الجزء الخامس (والمحصنات)',
  6: 'الجزء السادس (لا يحب الله)',
  7: 'الجزء السابع (وإذا سمعوا)',
  8: 'الجزء الثامن (ولو أننا)',
  9: 'الجزء التاسع (قال الملأ)',
  10: 'الجزء العاشر (واعلموا)',
  11: 'الجزء الحادي عشر (يعتذرون)',
  12: 'الجزء الثاني عشر (وما من دابة)',
  13: 'الجزء الثالث عشر (وما أبرئ)',
  14: 'الجزء الرابع عشر (ربما)',
  15: 'الجزء الخامس عشر (سبحان)',
  16: 'الجزء السادس عشر (قال ألم)',
  17: 'الجزء السابع عشر (اقترب)',
  18: 'الجزء الثامن عشر (قد أفلح)',
  19: 'الجزء التاسع عشر (وقال الذين)',
  20: 'الجزء العشرون (أمن خلق)',
  21: 'الجزء الحادي والعشرون (اتل ما أوحي)',
  22: 'الجزء الثاني والعشرون (ومن يقنت)',
  23: 'الجزء الثالث والعشرون (وما لي)',
  24: 'الجزء الرابع والعشرون (فمن أظلم)',
  25: 'الجزء الخامس والعشرون (إليه يرد)',
  26: 'الجزء السادس والعشرون (حم)',
  27: 'الجزء السابع والعشرون (قال فما خطبكم)',
  28: 'الجزء الثامن والعشرون (قد سمع)',
  29: 'جزء تبارك (التاسع والعشرون)',
  30: 'جزء عم (الثلاثون)',
};

export const getJuzDisplayName = (juzNumber: number): string => {
  if (juzNumber === 30) return 'جزء عم';
  if (juzNumber === 29) return 'جزء تبارك';
  if (juzNumber === 28) return 'جزء قد سمع';
  return ARABIC_JUZ_NAMES[juzNumber] || `الجزء ${juzNumber}`;
};

export const formatStudentQuranLevel = (level?: string | null): string => {
  if (!level) return 'جزء عم';
  const clean = String(level).trim().toUpperCase();
  if (
    clean === 'TALQEEN_BEGINNER' ||
    clean.includes('AMMA') ||
    clean.includes('AMM') ||
    clean === 'JUSA_AMM' ||
    clean === 'JUZ_30'
  ) {
    return 'جزء عم';
  }
  if (clean === 'JUZ_AMMA_TABARAK' || clean.includes('TABARAK')) {
    return 'جزء تبارك وعم';
  }
  if (clean === 'FIVE_AJZAA' || clean === '5_AJZAA' || clean === '5') {
    return '5 أجزاء';
  }
  if (clean === 'TEN_AJZAA' || clean === '10_AJZAA' || clean === '10') {
    return '10 أجزاء';
  }
  if (clean === 'FIFTEEN_AJZAA' || clean === '15_AJZAA' || clean === '15') {
    return '15 جزءاً';
  }
  if (clean === 'TWENTY_AJZAA' || clean === '20_AJZAA' || clean === '20') {
    return '20 جزءاً';
  }
  if (clean === 'KHATMAH' || clean === '30_AJZAA' || clean === '30') {
    return 'خاتم للقرآن الكريم (30 جزءاً)';
  }
  if (clean === 'IJAZAH_SEEKER') {
    return 'تأهيل وإجازة بالسند';
  }
  return level;
};

