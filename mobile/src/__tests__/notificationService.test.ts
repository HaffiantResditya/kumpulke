import { formatReminderTime } from '../services/notificationService';

describe('formatReminderTime', () => {
  it('memformat jam dan menit dengan 2 digit nol di depan', () => {
    expect(formatReminderTime(8, 5)).toBe('08:05');
    expect(formatReminderTime(0, 0)).toBe('00:00');
    expect(formatReminderTime(20, 30)).toBe('20:30');
    expect(formatReminderTime(23, 59)).toBe('23:59');
  });
});

