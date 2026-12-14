import { Linking, Alert, Platform } from 'react-native';
import { Goal } from '../types/goal';
import { formatRupiah } from './formatRupiah';

/**
 * Menormalisasi nomor HP Indonesia ke format internasional WhatsApp (tanpa tanda +)
 * Contoh: "0812-3456-7890" -> "6281234567890"
 */
export function normalizeIndonesianPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 9) return null;

  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Membuka WhatsApp dengan pesan terisi otomatis.
 * Jika phoneNumber diisi & valid, langsung mengarah ke chat nomor tersebut (mis. WA sendiri).
 * Jika kosong, membuka pemilih kontak WhatsApp (cocok untuk share pencapaian ke teman).
 */
export async function openWhatsAppMessage(
  message: string,
  phoneNumber?: string | null
): Promise<boolean> {
  const normalized = normalizeIndonesianPhone(phoneNumber);
  const encodedText = encodeURIComponent(message);
  const url = normalized
    ? `https://wa.me/${normalized}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;

  try {
    if (Platform.OS === 'web') {
      await Linking.openURL(url);
      return true;
    }

    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    }

    Alert.alert(
      'WhatsApp Tidak Tersedia',
      'Pastikan aplikasi WhatsApp sudah terpasang di perangkat Anda.'
    );
    return false;
  } catch {
    Alert.alert('Gagal Membuka WhatsApp', 'Terjadi kesalahan saat membuka tautan WhatsApp.');
    return false;
  }
}

export function buildGoalRecapMessage(
  goal: Goal,
  estimate: {
    percentage: number;
    remainingAmount: number;
    daysRemaining: number | null;
    dailyRecommendation: number | null;
  },
  userName?: string
): string {
  const owner = userName || 'Pengguna';

  if (goal.status === 'completed') {
    return [
      `🎉 *TARGET TABUNGAN TERCAPAI!*`,
      ``,
      `Halo! Saya (${owner}) baru saja berhasil mewujudkan target impian di *Kumpulke*:`,
      `🎯 *Target:* ${goal.title}`,
      `📂 *Kategori:* ${goal.category}`,
      `💰 *Terkumpul:* ${formatRupiah(goal.currentAmount)} (100% Tercapai!)`,
      ``,
      `Sedikit demi sedikit, lama-lama menjadi bukit! 🚀`,
    ].join('\n');
  }

  const lines = [
    `📊 *Rekap Progres Tabungan — Kumpulke*`,
    `👤 *Pemilik:* ${owner}`,
    ``,
    `🎯 *Target:* ${goal.title}`,
    `📂 *Kategori:* ${goal.category}`,
    `💰 *Terkumpul:* ${formatRupiah(goal.currentAmount)} / ${formatRupiah(goal.targetAmount)} (${estimate.percentage}%)`,
    `📉 *Sisa Kekurangan:* ${formatRupiah(estimate.remainingAmount)}`,
  ];

  if (estimate.daysRemaining !== null && estimate.daysRemaining > 0) {
    lines.push(`⏳ *Sisa Waktu:* ${estimate.daysRemaining} hari lagi`);
  }
  if (estimate.dailyRecommendation && estimate.dailyRecommendation > 0) {
    lines.push(`💡 *Saran Nabung:* ${formatRupiah(estimate.dailyRecommendation)}/hari`);
  }

  lines.push(``, `Tetap konsisten wujudkan impianmu bersama Kumpulke! 💪`);
  return lines.join('\n');
}

export function buildAnalyticsRecapMessage(params: {
  userName?: string;
  period: string;
  totalDeposit: number;
  totalWithdraw: number;
  totalSaved: number;
  totalTarget: number;
  activeCount: number;
  completedCount: number;
}): string {
  const overallPct =
    params.totalTarget > 0
      ? ((params.totalSaved / params.totalTarget) * 100).toFixed(1)
      : '0';

  return [
    `📈 *Laporan Analisis Tabungan — Kumpulke*`,
    `👤 *Akun:* ${params.userName || 'Pengguna'}`,
    `🗓️ *Periode:* ${params.period}`,
    ``,
    `💵 *Total Setoran (${params.period}):* ${formatRupiah(params.totalDeposit)}`,
    `💸 *Total Penarikan (${params.period}):* ${formatRupiah(params.totalWithdraw)}`,
    `🏦 *Total Dana Terkumpul:* ${formatRupiah(params.totalSaved)} / ${formatRupiah(params.totalTarget)} (${overallPct}%)`,
    `🎯 *Status Target:* ${params.activeCount} Aktif • ${params.completedCount} Tercapai`,
    ``,
    `Terus pertahankan konsistensi menabungmu! ✨`,
  ].join('\n');
}

export function buildReminderMessage(userName: string | undefined, activeGoals: Goal[]): string {
  const lines = [
    `🔔 *Pengingat Menabung Rutin — Kumpulke*`,
    ``,
    `Halo ${userName || 'Kawan'}! Jangan lupa sisihkan dana hari ini untuk target impianmu:`,
  ];

  if (activeGoals.length === 0) {
    lines.push(`Belum ada target aktif saat ini. Yuk buat target baru di aplikasi Kumpulke!`);
  } else {
    activeGoals.slice(0, 5).forEach((g, idx) => {
      const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
      lines.push(
        `${idx + 1}. *${g.title}* — ${formatRupiah(g.currentAmount)} / ${formatRupiah(g.targetAmount)} (${pct}%)`
      );
    });
  }

  lines.push(``, `Konsistensi kecil setiap hari membawa hasil besar! 💚`);
  return lines.join('\n');
}

